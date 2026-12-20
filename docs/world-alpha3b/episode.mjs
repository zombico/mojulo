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
export function run(name,weather,mode,{recall,register,tie=0}={}) {
  const owner=live.rain.market(goals,name+'-'+mode)
  const clock=createClocks({owner,initial,step:(s,t,r)=>step(s,t,r,weather),spacing:mode==='fixed4'?4:1})
  // One router per episode. Geometry, alternatives, objective and solver are
  // fixed. A switch between these two validated layouts preserves this scope.
  const router=createContactRouter({clock,capacity:mode==='local'?0:16,routes:[{
    name:'layout',fields:['weather','moisture'],revisionIndependent:true,
    local:input=>input.weather.includes('1')?recall?.(input):tie
  }]})
  const history=[]
  let incumbent, state=initial
  function review() {
    const volumes=rows.map(row=>{
      const handle=clock.branch(proposal(owner,row))
      clock.think(1)
      return clock.forecast(handle,Math.min(2,duration-clock.status().world)).state.volume
    })
    return [volumes[1]===volumes[0]?tie:Number(volumes[1]<volumes[0])]
  }
  for(let t=0;t<duration;t++) {
    let facts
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
      facts={weather:window,moisture:moisture(state.held)}
      const result=router.poll(facts,review)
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
    if (facts && source==='review') register?.(facts,selected,t)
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

export {rain,different,duration}
