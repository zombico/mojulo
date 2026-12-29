// CLOSE 04. Measure the performed surface in millimetres, independently of the view.
import {readProject,changeProject} from '../identity/project.mjs'
import {crossingSample} from './observe.mjs'

function must(value,message){if(!value)throw Error(message)}
export function readAction(frame){
 const {carrier:{step,fork,v},body,cfg}=frame
 const n=32/step
 function point(side,row){
  const base=fork.base-(side>0?2:1)*108/step*n+(row/step-1)*n
  const p=[0,0,0]
  for(let k=0;k<n;k++)for(let j=0;j<3;j++)p[j]+=v[(base+k)*10+j]/n
  must(p.every(Number.isFinite),'Invalid arm surface')
  return p
 }
 const arms=[1,-1].map(side=>({side,root:point(side,2),elbow:point(side,32),wrist:point(side,76)}))
 const guard=Math.min(...arms.map(a=>a.wrist[2]-a.elbow[2]))
 const right=arms[1],across=right.wrist[0]-(right.root[0]+arms[0].root[0])*.5
 const ahead=right.wrist[1]-right.root[1]
 const height=right.wrist[2]-right.root[2]
 const held=cfg.clip==='brace'&&guard>=84&&body.ground.legs.every(l=>l.bend>12)
 const signal=cfg.clip==='reach'&&across>=110&&ahead>=62&&height>=-210
 const feet=body.walk?.feet
 return {arms,guard,across,ahead,height,held,signal,clip:cfg.clip,t:cfg.t,
  feet:feet?.map(f=>({gap:f.gap,contact:f.contact,load:f.load})),phase:body.walk?.phase}
}
export function scout(project){
 const w=project.worlds.find(w=>w.ref==='pass')
 must(w&&w.checkpoint.definition.resident==='Scout','High Pass needs the Scout role')
 const binding=project.bindings.find(b=>b.world===w.ref&&b.slot==='Scout')
 const actor=project.characters.find(r=>r.ref===binding?.ref)
 must(actor,'Assign a character to Scout in High Pass')
 return {actor,checkpoint:w.checkpoint}
}
export function takePost(project,ref){
 const p=readProject(project)
 const incoming=p.bindings.find(b=>b.ref===ref)
 must(incoming,'Unknown courier')
 const previous=p.bindings.find(b=>b.world==='pass'&&b.slot==='Scout')
 if(previous===incoming)return p
 if(previous)Object.assign(previous,{world:incoming.world,slot:incoming.slot})
 Object.assign(incoming,{world:'pass',slot:'Scout'})
 p.revision++
 return readProject(p)
}
// The caller supplies a native session and the same rig used to render this actor.
// Only completed native actions change the project. A raised guard lasts one crossing.
export function controlPost(input,world,pose){
 let project=readProject(input),ready=false,busy=false
 const identity=scout(project).actor.ref
 function verify(){
  const {actor,checkpoint}=scout(project)
  must(actor.ref===identity,'Controlled character changed')
  must(checkpoint.tick===world.current.tick,'Stale tick')
  must(checkpoint.authorRevision===world.revision,'Stale revision')
  must(JSON.stringify(world.checkpoint())===JSON.stringify(checkpoint),'Stale native session')
  return actor
 }
 verify()
 async function perform(kind,show=()=>{}){
  must(!busy,'Action in progress')
  const actor=verify(),at=world.current.at
  const walk=kind==='walk',guard=kind==='guard'
  must(walk||guard||kind==='reach','Unknown action')
  const skill=world.current.context.skills.includes('trail')
  if(walk){
   must(skill,'Learn the trail first')
   must(ready,'Raise both arms before crossing')
  }
  if(kind==='reach')must(!skill&&at==='Pass','No trail lesson available')
  const clip=walk?'pair15':guard?'brace':'reach'
  const times=walk?[0,.96,1.48,1.98,2.43,2.65,3.09,3.84,4.38,4.92,5.39,5.70,6.14,6.78,7.45]:[0,.55,.86,1.16,1.43,1.72,1.96,2.2]
  busy=true
  ready=false
  try{
   let last,config
   const airborne=new Set(),received=new Set()
   for(const t of times){
    const frame=pose(actor,clip,t)
    must(frame.cfg.clip===clip&&frame.cfg.t===t&&frame.cfg.actor===actor.body.actor,'Wrong performance')
    last=readAction(frame)
    if(walk){
     must(last.feet?.length===2&&last.feet.some(f=>f.contact),'Unsupported step')
     last.feet.forEach((f,i)=>{
      if(f.gap>10)airborne.add(i)
      if(airborne.has(i)&&f.contact&&f.load>.5)received.add(i)
     })
    }
    config=frame.cfg
    if(await show(frame,structuredClone(last))===false)return {cancelled:true}
   }
   verify()
   if(guard){
    must(last.held,'Raise both wrists above the elbows')
    ready=true
    return {guard:true,last}
   }
   let candidate=project,command
   if(walk){
    must(received.size===2&&last.feet.every(f=>f.contact),'Both feet must receive weight')
    const to=at==='Pass'?'Fort':'Pass'
    must(world.current.context.exits.includes(to),'No path to the destination')
    candidate=changeProject(project,project.revision,{type:'edit',ref:identity,expected:actor.revision,
     edit:{op:'practice',sample:crossingSample(config)}})
    command={op:'walk',to}
   }else{
    must(last.signal,'Bring the right wrist across the chest to take the signal')
    const lesson=world.current.context.lessons.find(l=>l.skill==='trail')
    must(lesson,'The guide is absent')
    command={op:'learn',from:lesson.from,skill:lesson.skill}
   }
   await world.act(command)
   const cp=world.checkpoint()
   const success=walk?cp.at===command.to:cp.learned.includes(command.skill)
   if(!success)candidate=project
   project=changeProject(candidate,candidate.revision,{type:'checkpoint',world:'pass',value:cp})
   must(success,'World rejected the action')
   return {command,last,received:received.size}
  }finally{busy=false}
 }
 return {perform,save:()=>readProject(project),get ready(){return ready},get busy(){return busy}}
}
