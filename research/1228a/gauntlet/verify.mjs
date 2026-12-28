import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {compose,compare} from './resonance.mjs'
import {crossingBrief,streetTrial,candidates} from './study.mjs'
import {liftBrief,loads,lift} from './tandem.mjs'
assert.throws(()=>compare([],[]),/two outcomes/)
assert.equal(compare(['a','b'],[{outcome:'a'}]),'unavailable')
const report={base:'318e041',villages:[]}
const same=assert.deepEqual
for(const village of ['Slate','Cedar']){
 const {watch,run,measure,sweep,c,fixture}=streetTrial(village)
 const pair=compose(crossingBrief,candidates(),measure)
 const seed=pair.seed
 assert.equal(seed.body,'Walker')
 same(pair.decisions.map(x=>x.observations.runs.map(r=>r.outcome)),[['safe','safe'],['exposed','safe'],['exposed','exposed']])
 const ordinary=watch(seed)
 const slow={...seed,inspection:1.2}
 const revised=watch(slow)
 const short=candidates()[0],long=candidates()[2]
 const trial=(s,t,revise)=>run(s,t,revise).outcome
 const edge=(s,t,revise)=>[trial(s,t-1,revise),trial(s,t,revise)]
 same(edge(seed,258),['exposed','safe'])
 same(edge(short,258),['safe','safe'])
 same(edge(long,258),['exposed','exposed'])
 same(edge(seed,258,{at:221,delay:1.2}),['exposed','exposed'])
 same(edge(seed,294,{at:221,delay:1.2}),['exposed','safe'])
 same(edge(seed,258,{at:222,delay:1.2}),['exposed','safe'])
 same(trial({...seed,cord:false},ordinary.cue+18),'exposed')
 const impassable={...seed,lane:{...seed.lane,z:-3.37}}
 same(trial(impassable,ordinary.cue+18),'blocked')
 const noRoute=compose(crossingBrief,[impassable],measure)
 same(noRoute.decisions[0].finding,'unavailable')
 same(noRoute.seed,null)
 same(pair.decisions.map(d=>d.finding),['contradicted','supported','contradicted'])
 same(compose(crossingBrief,candidates().map(p=>({...p,cord:false})),measure).status,'unmet')
 same(compose(crossingBrief,candidates(),measure,2).status,'unfinished')
 same(compose(crossingBrief,[seed,slow],measure).status,'ambiguous')
 const simple=compose({...crossingBrief,ask:'Let the courier cross even if they mistime the turn.',want:['safe','safe']},candidates(),measure)
 assert.equal(simple.seed.body,'Runner')
 const first=sweep(seed,222,600),second=sweep(slow,222,600)
 for(const [windows,turn] of [[first,258],[second,294]]){
  const span=windows.find(w=>w.outcome==='safe')
  same([span.first,span.last],[turn,turn+124])
  same(windows.filter(w=>w.outcome==='safe').slice(1),[{first:turn+274,last:turn+303,outcome:'safe'}])
 }
 // The route cannot feed the answer back into the keeper. Compare the full underlying world.
 c.start(seed);c.advance(240);c.revise(1.2);c.advance(44)
 const entry=c.save()
 c.cross();c.advance(73)
 const mid=c.save();assert.equal(mid.state.crossing.run.phase,'crossing')
 c.advance(107)
 const end=c.save()
 assert.equal(c.inspect().phase,'safe')
 c.load(JSON.parse(JSON.stringify(mid)));c.advance(107);same(c.save(),end)
 const base=structuredClone(end);delete base.state.crossing
 fixture.game.restore(entry);fixture.game.act(0,false);fixture.game.advance(180)
 same(fixture.game.capture(),base)
 const forged=structuredClone(mid);forged.state.crossing.run.steps++
 assert.throws(()=>c.load(forged),/Broken crossing/)
 const bounds={short:edge(short,258),walk:edge(seed,258),laden:edge(long,258),earlyEdit:edge(seed,258,{at:221,delay:1.2}),lateEdit:edge(seed,258,{at:222,delay:1.2})}
 const row={village,pair,ordinary,revised,first,second,bounds,alternative:simple.seed.body,restored:mid.clock}
 console.log(village,JSON.stringify({ordinary,revised,first,second}))
 report.villages.push(row)
}
const comparison=compose(liftBrief,loads,lift)
same(comparison.seed.kg,80)
same(comparison.decisions.map(x=>x.observations.runs.map(r=>r.outcome)),[['solo','solo'],['unfinished','joint'],['unfinished','unfinished']])
const duty=lift(comparison.seed,{watch:true})
same(duty.runs.map(r=>r.outcome),['unfinished','unfinished'])
report.tandem={comparison,duty}
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n')
console.log('PASS shared patrol in two villages, 1,516 individual departures, six native loads/trust cases plus duty pair')
