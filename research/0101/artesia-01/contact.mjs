import {lib} from '../fighter-02/setup.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const out=process.argv[2]
const built=JSON.parse(readFileSync(out+'/built.json')),lair=built.at(-1)
const hero=lair.entities.find(e=>e.pilotable)
const {composeLive}=await lib('worlds/controllable/compose')
const {controllableChannelScript}=await lib('scene/channels/controllable/index')
const {lowerArsenal,BASIC_ARSENAL}=await lib('gameworld/combos')
const {sceneBus}=await lib('playscape/ui/scenes')
const {buildBus}=await lib('worlds/event-bus')
const script=controllableChannelScript([hero],null,{})
assert.ok(script.includes('vars["'+hero.rule.guardHeld+'"] >= 1'))
const engine=composeLive(),B=buildBus()
function contact(freed,frames){
 const s=B.createBusState(sceneBus(lair.play),[])
 if(freed)B.processEvents(s,[{type:'flag-carried:freed-ramba'}])
 const guard=s.vars[hero.rule.guardHeld]>=1?1:0
 const weapons=lowerArsenal(BASIC_ARSENAL)
 const body={type:'box',size:[.6,.6,1.8],hittable:true,hp:100,poise:10,radius:.35}
 const world=engine.createWorld({entities:[
  {id:'p',rule:{type:'platform',eye:0,speed:6,strike:'melee',strikeReach:1.6,strikeDamage:2,strikeContact:[.44,.52],weapons,moveset:weapons[0].moveset,weapon:weapons[0].sidearm.weapon,guard:hero.rule.guard},body:{...body},transform:{pos:[0,0,0],heading:0}},
  {id:'foe',team:'foes',body:{...body,poise:50},rule:{type:'static'},transform:{pos:[1.4,0,0],heading:Math.PI}}
 ]})
 const {p,foe}=world.byId
 const step=press=>engine.stepWorld(world,{guard:press},1/60,{ground:()=>0})
 for(let i=0;i<4;i++)step(0)
 for(let i=0;i<frames;i++)step(guard)
 foe.strikeParams=engine.meleeSwingSpec({strikeReach:2,strikeDamage:10},{},'neutral',false).params
 foe.swingT=.45;foe.struckThisSwing={}
 step(guard)
 return {freed,frames,hp:p.body.hp,contact:p.lastGuard?.kind??'hit'}
}
const cases=[contact(false,3),contact(false,30),contact(true,3),contact(true,30)]
console.log(cases)
assert.deepEqual(cases.map(t=>t.contact),['hit','hit','parry','block'])
assert.ok(cases.slice(0,2).every(x=>x.hp<100)&&cases.slice(2).every(x=>x.hp===100))
writeFileSync(out+'/AR01/contact.json',JSON.stringify(cases))
