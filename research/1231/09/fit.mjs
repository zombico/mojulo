// Measure the exported plans using the installed kit's definitions in metres.
import { readFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const [installation,logs] = process.argv.slice(2)
const source = resolve(installation,'studio/node_modules/mojulo/lib/graph/era/compose-dress.js')
const {PIECES,footprintOf} = await import(pathToFileURL(source))
function check(slot,call) {
  const plan = JSON.parse(readFileSync(join(logs,slot,'recipe-'+call+'.json')))
  const room = plan.rooms[0]
  const press = plan.props.find(p=>p.kind==='press')
  const bench = plan.props.find(p=>p.kind==='workbench')
  const a = footprintOf(press), b = footprintOf(bench)
  const gap = [0,1].map(k=>Math.max(b.min[k]-a.max[k], a.min[k]-b.max[k]))
  const mm = v=>Math.round(v*1000)
  const wall = Math.min(a.min[0]-room.x,a.min[1]-room.y,room.x+room.w-a.max[0],room.y+room.d-a.max[1])
  return {slot,call,seed:plan.geocube.palette.seed,scale:press.scale??1,
    cast:plan.lights[0].cast??'kit',wallMm:mm(wall),
    ceilingMm:mm(room.h-PIECES.press.h*(press.scale??1)),benchMm:mm(Math.max(...gap))}
}
const plans = ['10','7'].flatMap(slot=>[check(slot,4),check(slot,6)])
assert(plans[0].benchMm<0 && plans[2].benchMm<0)
assert(plans[1].wallMm<0 && plans[3].wallMm>0 && plans[3].benchMm>0 && plans[3].ceilingMm>0)
assert.equal(plans[3].cast,'authored')
console.log(JSON.stringify(plans,null,2))
