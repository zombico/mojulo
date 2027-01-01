import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {mkdtempSync,readFileSync,rmSync,writeFileSync,linkSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {checkpoint} from './host.mjs'
import {standalone} from './browser/portable.mjs'
import {writeTargets} from './handoff.mjs'
import {separateOutput} from './destinations.mjs'
import {prepareStages} from './stage-node.mjs'

import {goldenDefaults} from './golden.mjs'
import {addMotion} from './motion/bake.mjs'

// Two trusted static distributions per process. World data, saves, generated
// motion and recipe choices are always applied to a fresh object.
const templates=new Map()
function template(bell){
  if(templates.has(bell))return JSON.parse(templates.get(bell))
  const root=mkdtempSync(join(tmpdir(),'mojulo-html-'))
  try{
    const dest=join(root,'static')
    execFileSync(process.execPath,[fileURLToPath(new URL('./browser/build.mjs',import.meta.url)),dest,...(bell?[]:['--no-bell'])])
    const text=readFileSync(join(dest,'player.json'),'utf8')
    const bundle=JSON.parse(text)
    templates.set(bell,text)
    return bundle
  }finally{rmSync(root,{recursive:true,force:true})}
}

function build(directory,{stageMoves=[],stageMatter,stageMotion,goldenDefaults:settings}={}){
  const policy=goldenDefaults(settings)
  const share=stageMatter??(policy?.shareLights&&stageMoves.length>0)
  const data=checkpoint(directory)
  const bundle=template(!!data.bell)
  const stages=prepareStages(data.definition,stageMoves,share,policy)
  for(const [region,pin] of Object.entries(data.definition.recipes??{}))
    if(pin.performer&&stageMotion?.region!==region)throw Error('Reattach the saved stage performer before export')
  if(stageMotion)addMotion(stages,data.definition,stageMotion,policy)
  if(stages)bundle.stages=stages
  return {player:standalone(bundle,data),data,licenses:bundle.notices}
}

export function exportHTML(directory,options){
  return build(directory,options).player
}

export function exportTargets(directory,dest,target='handoff'){
  return writeTargets(dest,{...build(directory),target})
}

// Match the CLI's create-only contract. A concurrent writer wins the name
// atomically. A killed writer can leave a private temp but no partial player.
export function exportHTMLFile(directory,file,options){
  separateOutput(file)
  const player=exportHTML(directory,options)
  const root=mkdtempSync(join(dirname(file),'.mojulo-player-'))
  try{
    const path=join(root,'player')
    writeFileSync(path,player,{flag:'wx',mode:0o600,flush:true})
    linkSync(path,file)
    return {file,format:'html'}
  }finally{rmSync(root,{recursive:true,force:true})}
}
