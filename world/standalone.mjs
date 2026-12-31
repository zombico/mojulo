import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {checkpoint} from './host.mjs'
import {standalone} from './browser/portable.mjs'
import {writeTargets} from './handoff.mjs'
import {prepareStages} from './stage-node.mjs'

import {goldenDefaults} from './golden.mjs'
import {addMotion} from './motion/bake.mjs'

function build(directory,{stageMoves=[],stageMatter,stageMotion,goldenDefaults:settings}={}){
  const policy=goldenDefaults(settings)
  const share=stageMatter??(policy?.shareLights&&stageMoves.length>0)
  const data=checkpoint(directory)
  const root=mkdtempSync(join(tmpdir(),'mojulo-html-'))
  try{
    const dest=join(root,'static')
    execFileSync(process.execPath,[fileURLToPath(new URL('./browser/build.mjs',import.meta.url)),dest,...(data.bell?[]:['--no-bell'])])
    const bundle=JSON.parse(readFileSync(join(dest,'player.json'),'utf8'))
    const stages=prepareStages(data.definition,stageMoves,share)
    if(stageMotion)addMotion(stages,data.definition,stageMotion,policy)
    if(stages)bundle.stages=stages
    return {player:standalone(bundle,data),data,licenses:bundle.notices}
  }finally{rmSync(root,{recursive:true,force:true})}
}

export function exportHTML(directory,options){
  return build(directory,options).player
}

export function exportTargets(directory,dest,target='handoff'){
  return writeTargets(dest,{...build(directory),target})
}
