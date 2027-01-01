// Hold the defender, move slot, distance and timing constant between the two simulations.
import {lib} from '../fighter-02/setup.mjs'
import {yard,marks} from './street.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {compileFighter}=await lib('versus/versus-compile')
const {newVersus,stepVersus}=await lib('versus/versus-core')
const {BTN}=await lib('versus/versus-input')
const {newBrawl,stepBrawl,BRAWL_RULES}=await lib('brawl/brawl-core')
const {contactButtons,runOpening}=await lib('brawl/brawl-contact')
const {brawlPageSource}=await lib('brawl/brawl-page')
for(const study of [false,true])new Function('{'+brawlPageSource(study)+'\n}')
const list=yard.roster.map(r=>compileFighter(r.recipe))
const idle={x:0,y:0,b:0}
let pairs=0
for(const a of list)for(const b of list)if(a!==b){
 const ctx={fighters:[a,b]}
 for(const key of ['L','M','H']){
  let duel=stepVersus(newVersus(ctx,{rules:{intro:1}}),[idle,idle],ctx)
  duel.p[0].x=-350;duel.p[1].x=350
  const make=z=>newBrawl(ctx,{bodies:[{fighter:0,side:'player',x:-350,z:0},{fighter:1,side:'crowd',x:350,z,face:-1}]})
  let street=make(0),edge=make(BRAWL_RULES.line),miss=make(BRAWL_RULES.line+1)
  const read=(p,s)=>[p.st,p.hp,...s.events.filter(e=>e.t==='hit').map(e=>e.dmg)]
  let hits=0
  for(let i=0;i<120;i++){
   duel=stepVersus(duel,[{...idle,b:i===2?BTN[key]:0},idle],ctx)
   const pads=[i===2?{mv:'stand.'+key}:{},{}]
   street=stepBrawl(street,pads,ctx);edge=stepBrawl(edge,pads,ctx);miss=stepBrawl(miss,pads,ctx)
   const row=read(duel.p[1],duel)
   if(row.length>2)hits++
   assert.deepEqual(read(street.bodies[1],street),row,a.name+' v '+b.name+' '+key+' on '+i)
   assert.deepEqual(read(edge.bodies[1],edge),row)
   assert.equal(miss.bodies[1].hp,b.hp)
  }
  assert.ok(hits>0)
  pairs++
 }
}
console.log(pairs,'120-frame comparisons passed, including both sides of the depth boundary')
const data=JSON.parse(readFileSync((process.argv[2]||'/tmp/b01')+'/contacts.json'))
for(const s of data.studies){
 const r=s.rows[s.fighter].play
 // Change only the attacker's measurements. Keep their complete input stream and moves.
 for(const i of [0,1]){
  const roster=yard.roster.map((p,k)=>k===s.fighter?{...p,recipe:{...p.recipe,body:yard.roster[i].recipe.body}}:p)
  const q=runOpening({...yard,roster},marks,r.fighter,({t})=>contactButtons(r.inputs[t]),r.inputs.length)
  if(JSON.stringify(roster[s.fighter].recipe.body)===JSON.stringify(yard.roster[s.fighter].recipe.body))assert.equal(q.hash,r.hash)
  if(s.name==='oak' && i===0){
   assert.deepEqual(q.hp,[545,0,306,6])
   assert.deepEqual(q.contacts.slice(0,3).map(c=>c.frame),r.contacts.slice(0,3).map(c=>c.frame))
  }
  console.log(s.name,roster[s.fighter].recipe.body.height,q.hp,q.contacts.slice(0,3).map(c=>c.frame))
 }
}
