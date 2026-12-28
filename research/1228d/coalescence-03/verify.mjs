import assert from 'node:assert/strict'
import {garden} from '../coalescence-02/pond.mjs'
import {options} from '../moonseed/garden.mjs'
import {sampler,waterPass,cap} from './water.mjs'

const choose=garden(options.sites.length), take=choose(options), field=sampler()
const image={data:new Uint8ClampedArray(1440*540*4)}
assert.equal(cap,241*91)
function check(sol){
  let calls=0
  const pass=waterPass({...sol,rise(x,y){calls++;return sol.rise(x,y)}},true,field)
  for(let j=0;j<=90;j++)for(let i=0;i<=240;i++){
    const ref=Math.fround(sol.rise(i*6/90,j*6/45))
    assert.equal(pass.grid[j*241+i],ref,`time ${sol.o.t} grid ${i},${j}`)
  }
  image.data.fill(0)
  pass.shade(image)
  const {base,mirror,crest}=pass.meter
  assert.equal(calls,mirror+crest)
  assert(base+calls<=cap)
  return pass.meter
}

const totals={before:0,base:0,mirror:0,crest:0}
for(let i=0;i<=80;i++){
  const sol=take.expose(i/20)
  const {base,mirror,crest}=check(sol)
  const before=i/20>=options.stones[0].at?cap:0
  assert(base+mirror+crest<=before)
  totals.before+=before
  totals.base+=base
  totals.mirror+=mirror
  totals.crest+=crest
  if(i===77)assert.deepEqual([sol.count,base,mirror,crest],[12,9018,3328,1536])
}
console.log('PASS 81 Moonseed exposures',totals)
const built=field.stats().created
for(const t of [3.85,.36,.359999,2.45,0,4])check(take.expose(t))
assert.equal(field.stats().created,built)
check(choose(options,-1).expose(2))
check(choose({...options,speed:4}).expose(2))
const moved=structuredClone(options)
moved.sites[2].x+=.12
check(choose(moved,2).expose(3))
check(choose({...options,reach:3.25}).expose(3.6))
assert(field.stats().created>built)
assert(field.stats().stencils<=20)
// Overlapping sources can consume the entire grid. In that case light must yield.
const stones=Array.from({length:63},(_,i)=>({x:2*(i%9),y:2*Math.floor(i/9),at:0}))
const busy=check(choose({...options,stones},-1).expose(.6))
assert.deepEqual([busy.base,busy.mirror,busy.crest],[cap,0,0])
assert.deepEqual(check(take.expose(3.85)),{base:9018,mirror:3328,crest:1536,limit:cap})
console.log('PASS selective water, changed inputs, saturation, eviction and rewind')
