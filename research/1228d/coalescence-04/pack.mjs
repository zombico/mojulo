import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
const source=p=>read(new URL(p,import.meta.url),'utf8')
export const arms={K:false,M:true,R:false,S:true,T:false,V:true}
export function pack(dir,full){
  mkdirSync(dir,{recursive:true})
  const put=(p,s)=>write(join(dir,p),s)
  put('wish.md',source('wish.md'))
  put('meter.mjs','export const meter={solves:0,reads:0}\n')
  const meter="import {meter} from './meter.mjs'\n"
  const base='../moonseed/inherited/after/'
  put('wave.mjs',meter+source(base+'world.mjs').replace('function rise(x, y) {','function rise(x, y) {meter.reads++;'))
  put('relay.mjs',meter+source(base+'answer.mjs').replace('./world.mjs','./wave.mjs').replace('const sources =','meter.solves++;const sources ='))
  put('plant.mjs',source('../moonseed/bloom1/answer.mjs').replace('./world.mjs','./relay.mjs'))
  let api=`export {meter} from './meter.mjs'
export {pond as wave} from './wave.mjs'
export {pond as relay} from './relay.mjs'
export {pond as pond} from './plant.mjs'
`
  if(full){
    put('engine.mjs',source('../../../docs/pcb-04/engine.mjs'))
    put('garden.mjs',source('../coalescence-02/pond.mjs').replace('../../../docs/pcb-04/engine.mjs','./engine.mjs')
      .replace(base+'answer.mjs','./relay.mjs').replace(base+'world.mjs','./wave.mjs'))
    put('surface.mjs',source('../../../world/render/surface-budget.mjs'))
    put('water.mjs',source('../coalescence-03/water.mjs').replace('../../../world/render/surface-budget.mjs','./surface.mjs'))
    api+="export {garden} from './garden.mjs'\nexport {sampler,waterPass} from './water.mjs'\n"
  }
  put('world.mjs',api)
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url)
  for(const [id,full] of Object.entries(arms))pack(join(process.argv[2],id),full)
