// Game-owned rules and art. Shared tools own local revision history and packaging.
import {planarRate,twoLinks,composeView,resourceMargin} from '../../world/level/motion.mjs'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {revisionProject,projectCLI} from '../../world/level/project.mjs'
import {portableLevel} from '../../world/level/portable.mjs'
import {heightField} from '../../world/height-field.mjs'
import {staticSun} from '../../world/render/static-sun.mjs'
import {actors} from './src/prepare.mjs'
import {createStance} from './src/footing.mjs'
import {createInputClock} from './src/input.mjs'
import {createMission} from './src/mission.mjs'
import {surfaceBudget} from '../../world/render/surface-budget.mjs'

const read=(name,enc='utf8')=>readFileSync(new URL(name,import.meta.url),enc)
const original=JSON.parse(read('survey.json'))
const format='mojulo.survey/1'
const numbers={coreSeconds:[.5,12],boostSpeed:[16,60],droneHull:[1,48],rhinoArmour:[10,160],mortarDamage:[1,100],pages:[0,72]}
const text={title:16,brief:140,closingLine:52}
const keys=Object.keys(original)
const ensure=(ok,message)=>{if(!ok)throw Error(message)}
export function recipeFor(patch={},base=original) {
  ensure(patch && Object.getPrototypeOf(patch)===Object.prototype,'Expected a JSON object')
  for(const key of Object.keys(patch))ensure(keys.includes(key),'Unknown field '+key)
  const result={...base,...patch}
  for(const [key,max] of Object.entries(text)){
    const s=result[key]
    ensure(typeof s==='string' && s.trim() && s.length<=max && !/[\x00-\x1f]/.test(s),key+' must be 1–'+max+' printable characters')
  }
  for(const [key,[a,b]] of Object.entries(numbers)){
    const n=result[key]
    ensure((key==='coreSeconds'?Number.isFinite(n):Number.isSafeInteger(n))&&n>=a&&n<=b,key+' outside '+a+'–'+b)
  }
  return Object.fromEntries(keys.map(k=>[k,result[k]]))
}
export function build(recipe=original) {
  const rules=recipeFor(recipe)
  const assets={}
  for(const f of ['height.bin','relief.bin','land.jpg','ore.jpg','slope.jpg','field.jpg','stone.jpg','mars.jpg','score.mp3','effects.mp3'])
    assets[f]=read('data/'+f,'base64')
  assets['actors.gz']=actors().toString('base64')
  const layout=read('src/page.htm').replace('<!--LEVEL-->',()=>read('src/interface.txt')+'<!--LEVEL-->')
  return portableLevel({layout,recipe:rules,assets,scripts:[
    planarRate,twoLinks,composeView,resourceMargin,heightField,staticSun,createInputClock,createMission,surfaceBudget,createStance,
    read('src/webgpu.js'),'const nativeMaterials='+JSON.stringify({world:read('src/orbit.wgsl'),resolve:read('src/resolve.wgsl')}),
    ...['hardware' ,'hydra','daylight','light','render','prints','terrain-view','action','flight','play','cockpit','observer','hud','audio','start','inspection','main'].map(id=>read('src/'+id+'.js'))
  ]})
}
export const project=revisionProject({format,page:'The-Survey.html',recipeFor,build})
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)projectCLI(project)
