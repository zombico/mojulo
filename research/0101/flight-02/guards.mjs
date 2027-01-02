import {lib} from '../fighter-02/setup.mjs'
import {approach,approachField} from './trial.mjs'
import assert from 'node:assert/strict'
const {rehearseFlight,flightCard}=await lib('skyscape/flight-study')
const {play}=flightCard().landing
const saved=structuredClone(play)
const result=rehearseFlight(play)
assert.deepEqual(saved,play)
assert.deepEqual(result,rehearseFlight(play))
assert.deepEqual(result.trials.map(r=>r.outcome),['Precision','Off runway','Precision','Precision','On runway','Precision'])
for(const p of [null,[],{replay:0},{replay:-1},{wind:null},{wind:{from:361}},{wind:{speed:20,gust:15}},
 {wind:{from:-1}},{wind:{start:Infinity}},{wind:{gust:7}},{technique:'wing-low',alignment:0},{cruise:NaN},
 {technique:'magic'},{alignment:-1},{craft:'shuttle'},{lockRudder:1},{wind:{speed:'0'}}]){
 assert.throws(()=>rehearseFlight({...play,trials:[p]}))
}
for(const flight of [{realm:'space',landing:true},{...play.flight,targets:[]},{...play.flight,speed:42}]){
 assert.throws(()=>rehearseFlight({...play,flight}))
}
for(const trials of [[],[{}, {replay:0,cruise:35}],[{},{replay:0,lockRudder:1}],Array(9).fill({})]){
 assert.throws(()=>rehearseFlight({...play,trials}))
}
for(const [tag,technique] of [['final','late'],['contrast','wing-low']]){
 const {play:fly}=(await import('./ember-'+tag+'.mjs')).default
 for(const wind of [{speed:0},{from:0},{from:180},{from:20,speed:5,gust:4,start:6}]){
  const r=approach.run(approachField(wind),fly)
  const trial=rehearseFlight({...play,trials:[{wind,technique}]}).trials[0]
  for(const [a,b] of [['along','x'],['offset','y'],['sideways','vy'],['nose','nose'],['bank','roll'],['seconds','seconds']])
   assert.equal(trial[a],+r[b].toFixed(3))
  assert.equal(trial.outcome,r.outcome)
 }
}
console.log('landing guards, source pilot parity and repeat checks passed')
