import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {buildBus,buildGameStoreKernel,questView} from './kernel.mjs'
import {desk} from './study.mjs'
import {expedition} from './world.mjs'
import f from './facts.json' with {type:'json'}
import assert from 'node:assert/strict'
const game=desk(f,buildBus(),buildGameStoreKernel(),questView),results=[]
for(const rule of ['ruins','early'])for(const name of ['reed','gull','coral'])for(const key of ['walk','alternative']){
 const route=JSON.parse(read(name+'.json','utf8')),s=expedition(route,game,f,rule)
 let max=0
 while(!s.done&&!s.lost&&s.frame<6000){
  s.tick(s.pilot(route[key]))
  max=Math.max(max,s.near().filter(e=>Math.hypot(e.p[0]-s.hero.p[0],e.p[1]-s.hero.p[1])<3).length)
  assert(s.land(s.hero.p));assert.equal(s.story.see().ward,!!s.events.find(a=>a[1]==='ward'))
 }
 const at=k=>s.events.findIndex(e=>e[1]===k)
 assert.equal(s.done,true)
 assert(at('Carys 2')>=0&&at('Carys 2')<at('speaking')&&at('speaking')<at('ward')&&at('ward')<at('Carys 1'))
 assert.equal(s.story.talk().index,1)
 assert(s.story.see().quest&&s.story.see().companion&&s.story.see().ward)
 const expected=rule==='ruins'?['C','A','B']:['C']
 assert.equal(Math.max(...expected.map(id=>s.events[at('down '+id)][0])),s.events[at('speaking')][0])
 const alive=route.foes.length-s.events.slice(0,at('ward')).filter(e=>e[1].startsWith('down ')).length
 const r={rule,alive,name,key,done:s.done,meters:Math.round(s.meters),hp:s.hero.hp,damage:s.damage,blows:s.blows,max,frame:s.frame,tokens:s.tokens,events:s.events}
 console.log(rule,name,key,r.meters,s.hero.hp,s.damage,s.blows,alive,s.blocks,s.events[at('ward')][0])
 results.push(r)
}
write('results.json',JSON.stringify(results,null,2))
if(results.some(r=>!r.done))process.exitCode=1
// Same hostile swing, same walk, no teleports or invulnerability grants.
for(const name of ['reed','gull'])for(const key of ['walk','alternative'])for(const action of ['guard','roll','late','wait']){
 const route=JSON.parse(read(name+'.json','utf8')),s=expedition(route,game,f)
 for(let n=0;n<3600&&s.foes.find(e=>e.id==='G1').wind!==18;n++)s.tick(s.pilot(route[key]))
 assert.equal(s.foes.find(e=>e.id==='G1').wind,18)
 const hp=s.hero.hp
 for(let i=0;i<18;i++)s.tick({roll:action==='roll',guard:action==='guard'||(action==='late'&&i>=15)})
 const freed=key==='walk'
 assert.equal(s.hero.hp,hp-(action==='roll'||(freed&&action!=='wait')?0:2))
 assert.equal(s.blocks,Number(freed&&action==='guard'))
 assert.equal(s.parries,Number(freed&&action==='late'))
}
console.log('All 16 sentry interventions passed.')
