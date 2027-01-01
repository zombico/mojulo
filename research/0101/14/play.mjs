// Same player experiments in both trees. These use shipped functions plus
// explicit fixtures. They never invoke a renderer, server or model.
import assert from 'node:assert/strict'
import {engine,run} from '../10/duel/duel.mjs'

export async function play(load,control){
  const {feelRule}=await load('gameworld/feel/lower')
  const {HERO_CHASE}=await load('playscape/hero-chase')
  const {buildControlsKernel}=await load('controls/controls-kernel')
  const {SCHEMES}=await load('controls/schemes')
  const {DEVICES}=await load('controls/devices')
  const {composeMechanics}=await load('game/mechanics')
  const {KITS}=await load('game/kits')
  const {simLevel}=await load('game/level-sim')
  const {buildGameStoreKernel}=await load('game/store-kernel')
  const api=await engine(control)
  const live=api.live,dt=1/60,flat={ground:()=>0}
  const pilot=(takes=true)=>({id:'player',pilotable:true,rule:{type:'platform',eye:0,
    collideRadius:.3,collideHeight:1.7,...feelRule(takes?{pole:'fable-of-artesia',takes:true}:'fable-of-artesia')},
    transform:{pos:[0,0,0],heading:0}})
  function scene({takes,camera,colliders}={}){
    const hero=pilot(takes)
    if(camera)hero.rule.move='camera'
    const w=live.createWorld({entities:[hero],camera,colliders})
    const p=w.byId.player
    const step=(inputs,n=1)=>{for(let i=0;i<n;i++)live.stepWorld(w,inputs,dt,flat)}
    step({},5)
    return {w,p,step}
  }
  const round=n=>Number(n.toFixed(3))
  function speed(input,takes=true){
    const {p,step}=scene({takes})
    const keys={forward:1,...input}
    step(keys,90)
    const x=p.transform.pos[0]
    step(keys,30)
    return round(2*(p.transform.pos[0]-x))
  }
  const pace={walk:speed({walk:1}),run:speed({}),sprint:speed({sprint:1}),
    plain:speed({},false),plainSprint:speed({sprint:1},false)}
  const C=buildControlsKernel(),bind=C.resolve(SCHEMES.pilot,DEVICES)
  const jumpKey=C.held(bind,'jump','keyboard',k=>k==='Space')
  const pad=C.gamepadRead({axes:[0,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:i===0,value:+(i===0)}))},DEVICES)
  const jumpPad=C.held(bind,'jump','gamepad',pad)
  function leap(press){
    const {step,p}=scene()
    let peak=0
    for(let i=0;i<120;i++){
      step({jump:i===0&&press,jumpHeld:i<30&&press})
      peak=Math.max(peak,p.transform.pos[2])
    }
    return {peak:round(peak),landed:p.grounded}
  }
  const jump={keyboard:leap(jumpKey),pad:leap(jumpPad),idle:leap(false)}
  const wall=scene({colliders:[{min:[2,-5,0],max:[8,5,20]}]})
  wall.step({forward:1},90)
  const stoppedAt=round(wall.p.transform.pos[0])
  const orbit=scene({camera:{rule:'follow',target:'player',...HERO_CHASE,steer:'orbit'}})
  orbit.step({lookDX:15},30)
  const yaw=orbit.w.camera.camYaw
  orbit.step({forward:1},30)
  const [x,y]=orbit.p.transform.pos
  const camera={yaw:round(yaw),travel:round(Math.atan2(y,x))}
  // Separate the approach from the close-range parry in the earlier duel.
  const target=pilot()
  target.team='hero'
  target.body={type:'box',size:[.6,.6,1.8],hittable:true,hp:20,radius:.35}
  const enemy={id:'foe',team:'foes',transform:{pos:[4,0,0],heading:Math.PI},
    body:structuredClone(target.body),rule:{type:'ai',target:'player',speed:3,meleeSeek:true,
      meleeCombo:false,loadout:[{name:'cut',strike:'melee',strikeReach:2,strikeDamage:10,
        strikeDur:.8,strikeContact:[.5,.62]}]}}
  const chase=live.createWorld({entities:[target,enemy]})
  for(let i=0;i<144;i++)live.stepWorld(chase,{},dt,flat)
  const pursuit={start:4,end:round(chase.byId.foe.transform.pos[0]),hp:chase.byId.player.body.hp}
  const duel={}
  for(const opening of ['read','miss','idle']){
    const {outcome,hp,events}=run(api,{duration:.8,lead:15,opening,topple:false,stagger:.7})
    duel[opening]={outcome,hp,events}
  }
  const kit=KITS['dungeon-crawler']
  const K=buildGameStoreKernel(),schema=kit.store
  function trip(damage,side=0){
    const setup=kit.levelChannel({ref:'trail',exit:[4,0,0],exitRadius:.45,
      pickups:[{at:[1,side,0],radius:.3,item:'key'}],hazards:[{at:[2.5,0,0],radius:.32,damage}]})
    const {events,on}=composeMechanics(setup.mechanics,{storeSchema:schema,spawn:[0,0,0]})
    const L=simLevel({entities:[pilot()],events})
    L.input.forward=1
    let end
    for(let i=0;i<90&&!end;i++){
      L.frame(dt)
      end=L.bus.log.map(e=>on[e.type]?.end).find(Boolean)
    }
    // The test acts as the shell here. Only a successful trip transfers loot.
    const grants=L.bus.log.map(e=>on[e.type]?.emit).filter(Boolean)
    const start=K.createStore(schema)
    const result=K.applyEvents(schema,start,end==='success'?grants:[])
    assert.ok(result.ok)
    const saved=K.makeSave(result.state,[])
    const restored=K.parseSave(saved).save.storeState
    assert.deepEqual(restored,result.state)
    return {end,hp:L.bus.vars.hp,hud:events.hud.map(v=>v.var),grants:grants.length,
      gateBefore:K.evalGate(schema,start,{has:'key'}),gateAfter:K.evalGate(schema,restored,{has:'key'})}
  }
  const level={key:trip(20),bypass:trip(20,3),fatal:trip(100),retry:trip(20)}
  return {pace,jump,stoppedAt,camera,pursuit,duel,level}
}
