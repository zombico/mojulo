import {lib} from '../fighter-02/setup.mjs'
import {yard,marks,run} from './street.mjs'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const out=process.argv[2]||'/tmp/b01'
const {withStreetContacts,contactButtons,runOpening}=await lib('brawl/brawl-contact')
const plans=await Promise.all(['oak','elm','ash'].map(async name=>({name,...(await import('./'+name+'.mjs')).default,revision:{fighter:0,...(await import('./'+name+'-revision.mjs')).default}})))
const {contacts}=withStreetContacts(yard,{marks,plans})
for(const [k,study] of contacts.studies.entries()){
 for(const [i,row] of study.rows.entries()){
  for(const [mode,r] of Object.entries(row)){
   const replay=run(i,({t})=>contactButtons(r.inputs[t]))
   assert.equal(replay.hash,r.hash)
   assert.deepEqual(replay.hp.map(h=>Math.max(h,0)),r.hp)
   const impacts=replay.trace.flatMap(({events},t)=>events.filter(e=>['hit','counter','throw'].includes(e.t)).map(e=>[t+1,e.p,e.d,e.dmg??null]))
   assert.deepEqual(impacts,r.contacts.map(c=>[c.frame,c.from,c.to,c.damage]))
   if(mode==='fixed')assert.deepEqual(r.inputs,study.rows[study.fighter].play.inputs)
   if(mode!=='fixed')assert.equal(run(i,mode==='revision'?plans[k].revision.play:plans[k][mode]).hash,r.hash)
   const doubles=r.contacts.filter((c,j,C)=>c.from===0&&C[j-1]?.frame===c.frame&&C[j-1].from===0)
   console.log(study.name,i,mode,r.clear,r.hp,r.hash,doubles.map(d=>d.frame))
  }
 }
}
assert.throws(()=>runOpening(yard,marks.slice(1),0,()=>({})))
assert.throws(()=>runOpening(yard,marks,0,()=>({x:2})))
// Preserve the original claims when the move library or cast changes.
const originals=contacts.studies.map(s=>s.rows[s.fighter].play)
assert.deepEqual(originals.map(r=>[r.clear,r.loss[0]]),[[534,0],[677,54],[623,54]])
assert.deepEqual(contacts.studies.map(s=>s.rows[0].revision.hp),[[950,0,0,0],[842,0,79,0],[950,0,0,0]])
for(const study of contacts.studies){
 for(const row of study.rows){
  if(row.fixed){assert.equal(row.fixed.clear,null);assert.equal(row.play.clear,null)}
 }
}
assert.deepEqual(originals[1].contacts.filter(c=>c.frame===459).map(c=>[c.to,c.damage]),[[1,135],[2,113]])
writeFileSync(out+'/contacts.json',JSON.stringify(contacts))
