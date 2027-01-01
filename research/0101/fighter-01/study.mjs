import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {load} from '../board-strategy/load.mjs'
const {solveSeat,playExchange,sparringPartner}=await load('../versus/exchange')
const {runVersus}=await load('../versus/versus-match')
const {moveList}=await load('../versus/versus-movelist')
const {emitVersusPage,readVersusManifest}=await load('../versus/versus-page')
const {lawsFor}=await load('../versus/versus-laws')
const {houseQuick}=await load('../gameworld/warriors-road')
import assert from 'node:assert/strict'

const source=process.argv[2]||new URL('.',import.meta.url).pathname
const out=process.argv[3]||'/tmp/road-report'
mkdirSync(out,{recursive:true})
const read=file=>JSON.parse(readFileSync(source+'/'+file+'.json'))
const save=(file,v)=>writeFileSync(out+'/'+file+'.json',JSON.stringify(v,null,2)+'\n')
const ids=['a','b','c']
const j=houseQuick({house:'warriors-road'}).roster[0]
const june={id:j.id,name:j.name,archetype:j.style,tradition:j.tradition,tune:j.tune}
const coach=solveSeat(sparringPartner).fighter
const base=ids.map(id=>read(id+'/first'))
const baseF=base.map(d=>solveSeat(d.intent).fighter)
const juneTrial={gap:800,a:'M',b:'5*7 4 5*27 L'}
const juneProbe=[{},june.tune,june.tune].map((tune,i)=>playExchange([solveSeat({...june,tune}).fighter,coach],
  i===2?{...juneTrial,b:'5*7 4 5*26 6 L'}:juneTrial))
assert.deepEqual(juneProbe.map(x=>x.damage[1]),[30,0,30])
save('June',juneProbe)
function matched(fighters){
 const results=[]
 for(let i=0;i<3;i++)for(let k=i+1;k<3;k++){
   const row={pair:[i,k],wins:[0,0],draws:0,games:[]}
   for(let seed=1;seed<=8;seed++)for(const left of [0,1]){
     const seats=left?[k,i]:[i,k]
     const pair=seats.map(n=>fighters[n])
     const rules={rounds:1,timer:60}
     const game=runVersus({fighters:pair,log:true,seed,rules})
     assert.equal(game.state.phase,'matchEnd')
     const repeat=runVersus({fighters:pair,players:[0,1].map(n=>({pads:game.pads.map(p=>p[n])})),rules})
     assert.deepEqual(repeat.state,game.state)
     const win=seats[game.winner]
     if(win===undefined)row.draws++
     else row.wins[Number(win===k)]++
     row.games.push({seed,seats,win:win??null,frames:game.frames,hash:game.hash,hp:game.state.p.map(p=>p.hp),stats:game.stats})
   }
   results.push(row)
 }
 return results
}
function compare(fighter,doc,others){
 const pair=others.map(enemy=>[fighter,enemy])
 return pair.map(p=>Object.fromEntries(['test','control'].map(k=>[k,playExchange(p,doc[k])])))
}
const edition=process.argv[4]||'first'
assert.ok(['first','revised'].includes(edition))
const docs=ids.map(id=>read(id+'/'+edition))
const solved=docs.map(d=>solveSeat(d.intent))
const fighters=solved.map(s=>s.fighter)
const details=docs.map((d,i)=>{
 const opp=[0,1,2].filter(k=>k!==i)
 const rivals=[coach,...opp.map(k=>baseF[k])]
 const fixed=compare(fighters[i],base[i],rivals)
 const simultaneous=compare(fighters[i],base[i],[coach,...opp.map(k=>fighters[k])])
 return {name:d.intent.name,opponents:['coach',...opp.map(k=>base[k].intent.id)],laws:lawsFor(fighters[i]),moves:moveList(fighters[i]),fixed,simultaneous,
  authored:compare(fighters[i],d,rivals),priorWithNew:compare(baseF[i],d,rivals),currentWithNew:compare(fighters[i],d,[coach,...opp.map(k=>fighters[k])])}
})
const rounds=matched(fighters)
const manifest={kind:'game',title:'Warrior’s Road II',engine:'versus',house:'warriors-road',
 roster:[...docs.map(d=>d.intent),june],rules:{rounds:1,timer:60}}
const gate=readVersusManifest(manifest)
assert.ok(gate.ok,JSON.stringify(gate.errors))
save(edition,{details,rounds})
save('roster-'+edition,manifest)
writeFileSync(out+'/'+edition+'.html',emitVersusPage(manifest))
console.log(edition,rounds.map(r=>r.wins),details.map(d=>[d.name,d.laws.filter(l=>!l.ok).map(l=>l.id),d.fixed.map(x=>[x.test.damage,x.control.damage])]))
if(edition==='first'){
 for(let i=0;i<3;i++){
   const opp=ids.filter((_,k)=>k!==i)
   save(ids[i]+'-opponents',Object.fromEntries(opp.map(id=>[id,base[ids.indexOf(id)].intent])))
   save(ids[i]+'-feedback',{opponents:['coach',...opp],tests:details[i].fixed,advice:solved[i].card.advice,
     cpu:rounds.filter(r=>r.pair.includes(i)).map(r=>({opponent:ids[r.pair.find(k=>k!==i)],wonOf16:r.wins[r.pair.indexOf(i)]}))})
 }
}
