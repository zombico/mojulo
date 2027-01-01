import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {load} from '../board-strategy/load.mjs'
const {rehearseExchange,exchangeCard}=await load('../versus/exchange')
const {discernIntent}=await load('../../mcp/intention')
const {intentionGuide}=await load('../../mcp/machine-guide')
const guide=brief=>intentionGuide(brief,()=>({schema:{properties:{play:{}}}}))
assert.match(guide('Make a fighting game'),/run_experiment_sweep/)
assert.match(guide('Design a fighter for Warrior’s Road'),/fighter-exchange/)
assert.doesNotMatch(guide('Build a fighting game without rehearsal'),/run_experiment_sweep/)
for(const brief of ['Make a fighting game HUD','Create a fighting game manual','Make a fighting game poster','Do not make a fighting game','Explain Mojulo Fighter','Build a fighter jet','Make a board game'])
  assert.notEqual(discernIntent(brief).mode,'fighter',brief)
const {play}=exchangeCard().example
assert.equal(rehearseExchange(play).saved,false)
for(const patch of [{trials:[]},{trials:Array(13).fill({})},{trials:[{a:'5*181'}]},{trials:[{b:'?'}]},{trials:[{a:'4*20',frames:5}]},{tabletop:{}},{versus:{fighter:{id:'x',tune:{'stand.M':{active:1e8}}}}}])
  assert.throws(()=>rehearseExchange({...play,...patch}))
const json=p=>JSON.parse(readFileSync(p,'utf8'))
const read=(id,n)=>json(new URL(id+'/'+n+'.json',import.meta.url))
const ids=['a','b','c']
const out=process.argv[2]||'/tmp/road-report'
const net=x=>x.damage[0]-x.damage[1]
const works=p=>net(p.test)>0&&net(p.test)>net(p.control)
for(const edition of ['first','revised']){
 const data=json(out+'/'+edition+'.json')
 const docs=ids.map(id=>read(id,edition))
 assert.equal(data.rounds.flatMap(r=>r.games).length,48)
 const wins=ids.map((_,i)=>data.rounds.reduce((n,r)=>n+(r.wins[r.pair.indexOf(i)]||0),0))
 assert.deepEqual(wins,edition==='first'?[12,21,15]:[15,25,8])
 const score=data.details.map((d,i)=>{
  const id=ids[i],base=read(id,'first')
  assert.equal(read(id,'visits').length,9)
  assert.ok(works(d.fixed[0]))
  assert.ok(d.laws.every(l=>l.ok))
  assert.ok(d.moves[0].moves.find(m=>m.id==='stand.M').about)
  for(const [j,opponent] of [undefined,...docs.filter((_,k)=>k!==i).map(v=>v.intent)].entries()){
   const sweep=rehearseExchange({versus:{fighter:docs[i].intent,opponent},trials:[base.test,base.control]})
   assert.deepEqual(sweep.trials,[d.simultaneous[j].test,d.simultaneous[j].control])
  }
  return d.simultaneous.slice(1).map(works)
 })
 assert.deepEqual(score,edition==='first'?[[false,true],[false,false],[false,false]]:[[false,true],[true,true],[true,false]])
 if(edition==='revised'){
   const s=data.details[0]
   assert.deepEqual(s.priorWithNew[1].test.damage,[0,102])
   assert.deepEqual(s.currentWithNew[1].test.damage,[21,0])
   assert.deepEqual(s.currentWithNew[2].test.damage,[0,60])
 }
 console.log(edition,wins,score)
}
