import fs from 'node:fs'
import {version} from './version.mjs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
const here=path.dirname(fileURLToPath(import.meta.url))
const target=path.join(here,'studio')
const registry=process.argv[2]==='--registry'
if(process.argv.length!==(registry?3:2)) throw Error('Usage: node install.mjs [--registry]')
if(process.versions.node.split('.')[0]!=='24') throw Error('Use Node.js 24 for this candidate.')
if(fs.existsSync(target)) throw Error('The studio folder already exists. Use another fresh extraction.')
if(!registry && (process.platform!=='linux'||process.arch!=='x64'||!process.report.getReport().header.glibcVersionRuntime))
  throw Error('The offline kit is for Linux x64 with glibc. Use --registry to resolve the locked dependencies for another platform.')
const stage=fs.mkdtempSync(path.join(here,'.rc-install-'))
try{
 fs.copyFileSync(path.join(here,'project.json'),path.join(stage,'package.json'))
 fs.copyFileSync(path.join(here,registry?'registry-lock.json':'offline-lock.json'),path.join(stage,'package-lock.json'))
 // Some npm versions run an update check even with --offline. Keep all
 // registry traffic disabled, including optional package resolution.
 const env={...process.env,npm_config_update_notifier:'false',npm_config_audit:'false',
   ...(registry?{}:{npm_config_offline:'true',npm_config_registry:'http://127.0.0.1:9/'})}
 execFileSync('npm',['ci','--no-update-notifier','--ignore-scripts','--include=optional','--no-fund','--no-audit','--cache',path.join(stage,'.install-cache'),...(registry?[]:['--offline'])],{cwd:stage,stdio:'inherit',env})
 for(const name of ['mojulo','mojulo-ui','@mojulo/world-runtime']){
  const p=JSON.parse(fs.readFileSync(path.join(stage,'node_modules',name,'package.json'),'utf8'))
  if(p.version!==version||p.name!==name) throw Error('Package mismatch: '+name)
 }
 execFileSync(process.execPath,['--input-type=module','-e',"import Database from 'better-sqlite3'; import {version} from '@mojulo/world-runtime'; const db=new Database(':memory:'); db.close(); console.log('Mojulo '+version+' database and runtime ready')"],{cwd:stage,stdio:'inherit',env})
 // Exercise the installed bridge before making the candidate available.
 // This child receives an empty root and cannot open an operator's saves.
 const agent=path.join(stage,'node_modules/mojulo/lib/prime-world/agent.mjs')
 const probe=JSON.parse(execFileSync(process.execPath,[agent,path.join(stage,'.world-check')],{
   cwd:stage,env:{PATH:process.env.PATH,HOME:stage},input:'{"op":"list"}',encoding:'utf8',timeout:30000
 }))
 if(!probe.runtime?.available || probe.runtime.source!=='package' || probe.runtime.version!==version ||
    !Array.isArray(probe.refs) || probe.refs.length)
   throw Error(probe.runtime?.error || 'Installed Prime World worker failed discovery.')
 fs.rmSync(path.join(stage,'.install-cache'),{recursive:true,force:true})
 fs.renameSync(stage,target)
 console.log('Installed. Follow README.md to choose a home and restore or create worlds.')
}finally{fs.rmSync(stage,{recursive:true,force:true})}
