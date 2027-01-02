import {pursuit,first,pilots,spec,flightCard,rehearseFlight,setups} from './trial.mjs'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const out=process.argv[2],rows=[]
const {play}=flightCard().pursuit
const example=rehearseFlight(play)
assert.equal(example.saved,false)
for(const t of [{blue:'bad'},{reach:90},{spacing:0},{offset:NaN},{wings:'wrong'},null,{red:'flint'},{floor:2},{run:1},[]])
 assert.throws(()=>rehearseFlight({...play,trials:[t]}))
for(const flight of [{...play.flight,landing:true},{...play.flight,formation:true},{...play.flight,realm:'earth'}])
 assert.throws(()=>rehearseFlight({...play,flight}))
for(const trials of [[],null,Array(9).fill({})])assert.throws(()=>rehearseFlight({...play,trials}))
for(const [entry,extra] of setups.entries())for(const red of ['split','nearest','focus'])for(const spacing of [86,150]){
 for(const [stage,plans] of [['first',first],['final',pilots]])for(const wings of stage==='first'?['team']:['team','free','assist','solo']){
  for(const blue of Object.keys(plans)){
   const s={...spec(blue,red,spacing),...extra,wings}
   const r=pursuit.run(s,plans),g=r.grade
   assert.deepEqual(g,pursuit.run(s,plans,r.tape,true).grade)
   assert.ok(g.hits<=g.shots&&g.hull<=28&&g.blue<=(wings==='solo'?1:3))
   assert.ok(r.final.every(e=>e.p.every(Number.isFinite)&&e.hp>=0&&e.energy>=0&&e.shield.every(x=>x>=0&&x<=e.cap)))
   if(wings==='solo')assert.equal(g.wingKills+g.assists+g.shared,0)
   if(entry===0&&spacing===86){
    const rev=pursuit.run(s,plans,null,true)
    assert.deepEqual(rev,r)
    if(stage==='final'){
     const {craft,...trial}=s
     assert.deepEqual(rehearseFlight({...play,trials:[trial]}).trials[0],g)
    }
   }
   rows.push({entry,opponent:red,spacing,stage,wings,agent:blue,...g})
  }
 }
 console.log(rows.length,'checked',entry,red,spacing)
}
const csv=[Object.keys(rows[0]).join(','),...rows.map(r=>Object.values(r).join(','))].join('\n')+'\n'
for(const [file,start,end] of [['results.csv',0,4],['controls.csv',4,6]]){
 const result=csv.trimEnd().split('\n').filter((line,i)=>!i||(+line[0]>=start&&+line[0]<end)).join('\n')+'\n'
 const saved=new URL(file,import.meta.url)
 if(existsSync(saved))assert.equal(result,readFileSync(saved,'utf8'))
 writeFileSync(out+'/'+file,result)
}
