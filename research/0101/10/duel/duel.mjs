// One authored training exchange. Keep motion, impact and recovery in the
// existing live controller. The concept layer judges the requested feat.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {simulateConcept} from '../../../../control/lib/world/concept.js'
import {budget} from '../../07/recover.mjs'
export const hz=60,frames=6,turns=budget
export const revision='33bfcca60649096c29784ab57d3e294a92470556'
export const card='fable-of-artesia'

export async function engine(root){
  const lib=pathToFileURL(resolve(root,'lib/graph')+'/')
  const use=id=>import(new URL(id+'.js',lib))
  const {composeLive}=await use('worlds/controllable/compose')
  const {feelRule}=await use('gameworld/feel/lower')
  const {BASIC_ARSENAL,lowerArsenal}=await use('gameworld/combos')
  return {live:composeLive(),guard:feelRule(card).guard,weapons:lowerArsenal(BASIC_ARSENAL)}
}

function seed(api,{duration,topple=true,stagger=1.3}){
  const {weapons,guard}=structuredClone({weapons:api.weapons,guard:api.guard})
  const body={type:'box',size:[.6,.6,1.8],hittable:true,hp:20,poise:50,radius:.35}
  const cut={name:'cut',strike:'melee',strikeReach:2,strikeDamage:10,
    strikeDur:duration,strikeContact:[.5,.62],strikeVerbs:{back:{topple}}}
  return {entities:[
    {id:'p',team:'hero',pilotable:true,transform:{pos:[0,0,0],heading:0},
      body:{...body,staggerDur:stagger},
      rule:{type:'platform',eye:0,speed:6,strike:'melee',strikeReach:1.6,
        strikeDamage:2,strikeContact:[.44,.52],guard,weapons,
        moveset:weapons[0].moveset,weapon:weapons[0].sidearm.weapon}},
    {id:'foe',team:'foes',transform:{pos:[1.4,0,0],heading:Math.PI},
      body:structuredClone(body),
      rule:{type:'ai',target:'p',speed:1,meleeSeek:true,meleeCombo:false,loadout:[cut]}}
  ]}
}

// Resolve on the first blade hit by the player, a knockout, or the clock.
// A fresh hit can itself cause stagger. Only a PREVIOUS parry can qualify.
const judgement={
  win:['and','alive',['and','hit',['and','opened','stillOpen']]],
  done:['or','hit',['or',['not','alive'],'last']],
  opened:['or','parry',['and','opened','stillOpen']]
}
function judge(input){
  return simulateConcept({initial:{...input,win:false,done:false},steps:1,next:judgement}).trace[1].state
}

// Only the cue producer sees the enemy's clock. From is the beginning of
// contact in normalised swing time. This estimate uses no future frames.
export function signal(f,lead){
  if(f.swingT==null||!f.strikeParams||f.swingT>=f.strikeParams.from)return false
  if(lead==='start')return true
  return (f.strikeParams.from-f.swingT)*f.swingDur*hz<=lead+1e-8
}

// The player gets one pulse per swing and feedback on the last exchange.
// Delay is measured in whole decision intervals after seeing the pulse.
export function responder({delay=2,opening='read',hold=2}={}){
  let due=null,counter=false
  return ({turn,pulse,parried,hurt,blocked})=>{
    if(opening==='rush')return turn%2?'F':'.'
    if(opening==='hold')return 'G'
    if(opening==='idle')return '.'
    if(opening==='early'&&!blocked)return 'G'
    if(opening==='miss'&&!hurt)return '.'
    if(parried&&!counter){counter=true;return 'F'}
    if(pulse)due=turn+delay
    return due!=null&&turn>=due&&turn<due+hold?'G':'.'
  }
}

export function run(api,settings,choose=responder(settings),emit=()=>{}){
  const world=api.live.createWorld(seed(api,settings))
  const {p,foe:f}=world.byId
  const events=[]
  let keys='',open=false,announced=false,lastParry=-Infinity,staggerEnded=null
  let hurt=false,blocked=false,parried=false
  const log=(frame,kind)=>{ events.push([frame,kind]); emit(frame,kind) }
  for(let turn=1;turn<=turns;turn++){
    const tick=(turn-1)*frames
    const pulse=!announced&&signal(f,settings.lead)
    if(pulse){announced=true;log(tick,'signal')}
    const key=choose({turn,pulse,parried,hurt,blocked})
    if(!['G','F','.'].includes(key))throw Error('Invalid input')
    keys+=key
    const input=key==='G'?{guard:1}:key==='F'?{fire:1}:{}
    for(let k=1;k<=frames;k++){
      const frame=tick+k,seq=p.guardSeq,hp=p.body.hp,foeHp=f.body.hp
      const swinging=f.swingT!=null
      const stillOpen=f.staggerT!=null&&(frame-lastParry)/hz<api.guard.riposte
      const raised=p.guarding
      api.live.stepWorld(world,input,1/hz,{ground:()=>0})
      if(!swinging&&f.swingT!=null){announced=false;log(frame,'windup')}
      if(p.guarding&&!raised)log(frame,'guard')
      const contact=p.guardSeq!==seq?p.lastGuard.kind:null
      const parry=contact==='parry',hit=f.body.hp<foeHp
      if(contact)log(frame,contact)
      if(parry){lastParry=frame;parried=true}
      if(contact==='block')blocked=true
      if(p.body.hp<hp){hurt=true;log(frame,'hurt')}
      if(hit)log(frame,'hit')
      if(hurt&&staggerEnded===null&&p.staggerT==null&&p.body.hp>0)staggerEnded=frame
      const last=frame===turns*frames,alive=p.body.hp>0
      if(parry||hit||!alive||last||(open&&!stillOpen)){
        const j=judge({parry,hit,alive,stillOpen,opened:open,last})
        open=j.opened
        if(j.done)return {outcome:j.win?'riposte':!alive?'defeat':hit?'ordinary':'timeout',
          turn,frame,keys,events,hp:[p.body.hp,f.body.hp],staggerEnded}
      }
    }
  }
  throw Error('Missing adjudication')
}
