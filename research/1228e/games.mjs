// The checkout supplies the trusted builders. Players need only the HTML.
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {build} from '../1228d/kurotani/build.mjs'
import {inspectGame,publishGame} from '../../world/level/entrance.mjs'

export async function release(name,dir){
  if(name==='survey'&&dir){
    const {project}=await import('../1228b/studio.mjs')
    const current=project('inspect',dir)
    return publishGame(readFileSync(current.html,'utf8'),'mojulo-survey',current)
  }
  if(!dir&&(name==='ward'||name==='bell'))
    return publishGame(build(name),name==='ward'?'kurotani-village':'kurotani-last-bell')
  throw Error('Choose bell, ward or survey with a project directory')
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{
    const [name,dest,dir,...more]=process.argv.slice(2)
    if(!dest||more.length)throw Error('Use games.mjs bell|ward NEW.html or games.mjs survey NEW.html PROJECT')
    const html=await release(name,dir)
    writeFileSync(dest,html,{flag:'wx'})
    console.log(JSON.stringify(inspectGame(html)))
  }catch(e){console.error(e.message);process.exitCode=1}
}
