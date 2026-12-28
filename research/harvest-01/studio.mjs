import {planarRate,twoLinks,composeView,resourceMargin} from '../../world/level/motion.mjs'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {heightField} from '../../world/height-field.mjs'
import {staticSun} from '../../world/render/static-sun.mjs'
import {surfaceBudget} from '../../world/render/surface-budget.mjs'
import {portableLevel} from '../../world/level/portable.mjs'
import {revisionProject,projectCLI} from '../../world/level/project.mjs'
import {makeSound,passage} from './tide.mjs'

const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
export function recipeFor(change={},base={draft:.4,tide:.16,speed:5.5}){
 const limits={draft:[.18,.8],tide:[0,2],speed:[2,9]}
 if(!change||Object.getPrototypeOf(change)!==Object.prototype)throw Error('Expected an object')
 for(const [k,v] of Object.entries(change)){
  if(!Object.hasOwn(limits,k)||!Number.isFinite(v)||v<limits[k][0]||v>limits[k][1])throw Error('Invalid rule '+k)
 }
 return {...base,...change}
}
export function build(recipe=recipeFor()){
 return portableLevel({layout:read('coast.htm'),recipe:recipeFor(recipe),
   scripts:[planarRate,twoLinks,composeView,resourceMargin,heightField,staticSun,surfaceBudget,makeSound,passage,read('chart.js'),read('helm.js')]})
}
export const project=revisionProject({format:'mojulo.low-water/1',page:'Low-Water.html',recipeFor,build})
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)projectCLI(project)
