import assert from 'node:assert/strict'
import {createClocks} from '../../control/lib/world/clocks.js'
import {createContactRouter} from '../../control/lib/world/contact.js'
import {live, goals, rows, proposal, initial, layout, step, masks, rain} from '../world-alpha3a/market.mjs'

// Identically exposed cells have the same future under both actions. Only
// cells where the layouts disagree can change their ordering. Group identical
// exposure pairs and current depths, preserving exact values and counts.
const different=[]
for(let i=0;i<masks[0].length;i++) if(masks[0][i]!==masks[1][i]) different.push(i)
assert(different.length>0)
function moisture(held) {
  const groups=[new Map(),new Map()]
  for(const i of different) {
    const group=groups[masks[0][i]]
    group.set(held[i],(group.get(held[i])??0)+1)
  }
  return JSON.stringify(groups.map(g=>[...g].sort(([a],[b])=>a-b)))
}

const duration=48
function run(name,weather,mode) {
  const owner=live.rain.market(goals,name+'-'+mode)
  const clock=createClocks({owner,initial,step:(s,t,r)=>step(s,t,r,weather),spacing:mode==='fixed4'?4:1})
  // One router per episode. Geometry, alternatives, objective and solver are
  // fixed. A switch between these two validated layouts preserves this scope.
  const router=createContactRouter({clock,capacity:mode==='local'?0:16,routes:[{
    name:'layout',fields:['weather','moisture'],revisionIndependent:true,
    local:input=>input.weather.includes('1')?undefined:0
  }]})
  const history=[]
  let incumbent, state=initial
  function review() {
    const volumes=rows.map(row=>{
      const handle=clock.branch(proposal(owner,row))
      clock.think(1)
      return clock.forecast(handle,Math.min(2,duration-clock.status().world)).state.volume
    })
    return [Number(volumes[1]<volumes[0])]
  }
  for(let t=0;t<duration;t++) {
    let selected=incumbent, source='hold'
    const base=owner.snapshot()
    if(mode==='every' || mode==='fixed4') {
      if(clock.status().eligible) {
        clock.open()
        selected=review()[0]
        clock.close()
        source='review'
      }
    } else {
      const window=Array.from({length:Math.min(2,duration-t)},(_,i)=>Number(weather(t+i))).join('')
      const result=router.poll({weather:window,moisture:moisture(state.held)},review)
      assert.equal(result.status,'ready')
      assert.equal(result.world,t)
      assert.equal(result.revision,base.revision)
      selected=result.answers.layout
      source=result.sources.layout
    }
    if(selected!==incumbent) {
      const candidate=proposal(owner,rows[selected])
      assert(owner.publish(candidate).ok)
      incumbent=selected
    }
    assert.equal(layout(owner.snapshot().resources),selected)
    clock.advance(1)
    state=clock.read().state
    history.push({t,selected,source,litres:state.volume*1000})
  }
  const {moments,cognitive,speculative,revision,world,paused}=clock.status()
  assert.equal(world,duration)
  assert.equal(paused,0)
  const total=source=>history.filter(h=>h.source===source).length
  assert.equal(total('review'),moments)
  return {name,mode,moments,cognitive,speculative,changes:revision,local:total('local'),
    reuse:total('reuse'),hold:total('hold'),history}
}

// Precompute a reproducible irregular tape. All policies see the same horizon.
let seed=503
const tape=Array.from({length:duration},()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed<0x80000000
})
const results=[]
for(const [name,weather] of Object.entries({original:rain,rapid:t=>[1,2,5,7].includes(t%9),irregular:t=>tape[t]})) {
  const reference=run(name,weather,'every')
  for(const mode of ['every','fixed4','local','adaptive']) {
    const row=mode==='every'?reference:run(name,weather,mode)
    row.different=row.history.filter(({t,selected})=>reference.history[t].selected!==selected).length
    if(mode==='adaptive'||mode==='local') {
      for(const h of row.history) {
        const expected=reference.history[h.t]
        assert.equal(h.selected,expected.selected)
        assert.equal(h.litres,expected.litres)
      }
    }
    row.reusedPublications=row.history.filter((h,i)=>h.source==='reuse' &&
      h.selected!==row.history[i-1]?.selected).length
    const {history,...summary}=row
    results.push(process.argv.includes('--history')?row:summary)
  }
}
console.log(JSON.stringify({affectedCells:different.length,results},null,2))
