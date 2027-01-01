import {lib,control} from '../fighter-02/setup.mjs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const {rehearseFlight,flightCard}=await lib('skyscape/flight-study')
const {discernIntent}=await import(resolve(control,'lib/mcp/intention.js'))
const {example,orbital}=flightCard()
const game='Make a flight simulator'
for(const a of [game,'Design a space combat sim','Make an X-wing-like game.'])assert.equal(discernIntent(a).mode,'flight')
assert.equal(discernIntent(game+' without rehearsal').rehearse,false)
assert.equal(discernIntent('Make a game manual for a flight simulator.').mode,'publication')
assert.equal(discernIntent('Make a HUD for a flight game.').mode,'interface')
assert.equal(discernIntent('Make a fighting game.').mode,'fighter')
assert.notEqual(discernIntent('Make a poster for a flight simulator.').mode,'flight')
for(const card of [example,orbital]){
 const input=structuredClone(card.play)
 const v=rehearseFlight(input)
 assert.deepEqual(v,rehearseFlight(card.play))
 assert.deepEqual(input,card.play)
 for(const bad of [{seconds:1e6},{targets:[]},{targets:[[1,2,3,-10]]},{pos:['x',0,0]},{realm:'unknown'},{pilot:'code'}])
  assert.throws(()=>rehearseFlight({...input,flight:{...input.flight,...bad}}),/play.flight/)
 for(const bad of [{replay:0},{craft:'other'},{cruise:-1},{speeds:[1]},{replay:null},{engines:15}]){
  assert.throws(()=>rehearseFlight({...input,trials:[{craft:input.trials[0].craft,...bad}]}),/play.flight/)
 }
}
console.log('intent, input, repeat and bounds checks passed')
