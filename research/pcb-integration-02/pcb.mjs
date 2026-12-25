// Local research adapter. One trusted operator in a project directory.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
const path=p=>fileURLToPath(new URL(p,import.meta.url))
const core=path('../../pcb.mjs'),worker=path('./worker.mjs')
const hash=x=>createHash('sha256').update(x).digest('hex')
const [cmd,name,rev]=process.argv.slice(2)
const directory='.capabilities'
const valid=n=>typeof n==='string'&&/^[a-z][a-z0-9-]{0,39}$/.test(n)
const file=n=>directory+'/'+n+'.json'
function check(ok,msg){if(!ok)throw Error(msg)}
function base(args){
  const r=spawnSync(process.execPath,[core,...args],{encoding:'utf8',maxBuffer:8e6})
  check(r.status===0,r.stderr||'Editor failed')
  return JSON.parse(r.stdout)
}
function get(n){
  check(valid(n),'Use a lowercase slug')
  const {data,digest}=JSON.parse(fs.readFileSync(file(n)))
  check(hash(JSON.stringify(data))===digest&&data.name===n&&data.api===1,'Invalid installation')
  return {...data,digest}
}
function invoke(payload){
  const allow=[worker,path('../cascade/violet.mjs'),path('../pcb-integration-01/site.mjs'),path('../../docs/pcb-04/engine.mjs')]
  const r=spawnSync(process.execPath,['--permission',...allow.map(p=>'--allow-fs-read='+p),'--max-old-space-size=96',worker],
    {input:JSON.stringify(payload),encoding:'utf8',timeout:5000,maxBuffer:1e6,killSignal:'SIGKILL',env:{}})
  check(r.status===0,r.error?.message||r.stderr?.split('\n').map(x=>x.slice(0,180)).join('\n').slice(0,1000)||'Worker failed')
  return JSON.parse(r.stdout)
}
const contract={
  usage:'node pcb.mjs install NAME < source.mjs  | new project-local command. Trusted code only. No overwrite.',
  api:'Single JavaScript module. Export const help (string with usage and JSON schema), export function run({site,revision,input,observe}) returning JSON. input is user JSON. Site shape from show. observe(tide) returns {dry: object of id to boolean, open: boolean array in site.paths order} using the existing path rules. Up to 64 distinct levels in [-10,100].',
  limits:'5 seconds per call. No imports, file access, logging or persistent effects. Each run starts fresh. Use the installed project directory to transfer commands. Local trusted use only.',
  lifecycle:'node pcb.mjs run NAME REV < request.json | node pcb.mjs remove NAME DIGEST'}
function main(){
  if(!cmd||cmd==='help'){
    const installed=[]
    if(fs.existsSync(directory))for(const f of fs.readdirSync(directory).sort()){
      if(!f.endsWith('.json'))continue
      const n=f.slice(0,-5)
      try{const {name,help,digest}=get(n);installed.push({name,help,digest})}
      catch{installed.push({name:n,error:'Unreadable installation'})}
    }
    return {...base([]),installed,run:contract.lifecycle,extend:'node pcb.mjs api  | add a local command when built-ins are insufficient'}
  }
  if(cmd==='api')return contract
  if(cmd==='install'){
    check(valid(name),'Use a lowercase slug')
    const source=fs.readFileSync(0,'utf8')
    check(Buffer.byteLength(source)<=65536,'Maximum 64 KiB')
    const {help}=invoke({source,describe:true})
    const data={api:1,name,source,help},digest=hash(JSON.stringify(data))
    fs.mkdirSync(directory,{recursive:true})
    fs.writeFileSync(file(name),JSON.stringify({data,digest})+'\n',{flag:'wx'})
    return {installed:name,digest,help}
  }
  if(cmd==='remove'){
    check(get(name).digest===rev,'Expected current installation digest')
    fs.unlinkSync(file(name))
    return {removed:name}
  }
  if(cmd==='run'){
    const {source,digest}=get(name),project=base(['show'])
    check(String(project.revision)===rev,'Stale revision')
    const input=JSON.parse(fs.readFileSync(0,'utf8'))
    const output=invoke({source,project,input})
    check(hash(JSON.stringify(base(['show'])))===hash(JSON.stringify(project))&&get(name).digest===digest,'Inputs changed during evaluation')
    return {name,digest,revision:project.revision,...output}
  }
  const r=spawnSync(process.execPath,[core,...process.argv.slice(2)],{stdio:'inherit'})
  process.exitCode=r.status??1
}
try{const out=main();if(out)console.log(JSON.stringify(out,null,2))}
catch(e){console.error(JSON.stringify({error:e.message}));process.exitCode=1}
