// A record is portable data. Only registered, installed models may produce its readings.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual as same} from 'node:util'
import {common,sources,lab,designs} from './instrument-files.mjs'
import {investigate} from '../research/1228d1/science/investigate.mjs'
import {hydro,fromWidget} from '../research/1228d1/science/hydro.mjs'
import {support} from '../research/1228d1/science/bridge.mjs'
import {street,step} from '../research/1228d1/science/worlds.mjs'
import {compound,lever} from '../control/lib/graph/machina/machines.js'
import {armSorter,armTip} from '../control/lib/graph/fabricator/articulated.js'
import {robotInstrument} from './robot-instrument.mjs'

const requireValue=(ok,why)=>{if(!ok)throw Error(why)}
const hash=data=>createHash('sha256').update(data).digest('hex')
const read=file=>readFileSync(new URL('../'+file,import.meta.url))
const format='mojulo.observation/1'
const robotJobs=['laundry','leaves','grove']
const machines={
  lever:{
    revision:'machina-lever/1',source:'control/lib/graph/machina/machines.js',
    frame:'Single lever about a fixed pivot. Positive load travel.',
    units:{effortArm:'m',loadArm:'m',eta:'ratio',force:'N',distance:'m',effort:'N',travel:'m',workIn:'J',workOut:'J',loss:'J'},
    assumptions:['Fixed load and efficiency','Quasistatic work only. No material or capacity check.'],
    observe(input){
      const {force,distance,eta,effortArm,loadArm}=input
      requireValue(Object.values(input).every(v=>Number.isFinite(v)&&v>0)&&eta>=.001&&eta<=1&&loadArm>=1e-6&&effortArm/loadArm>=1e-6,'Invalid lever input')
      const c=compound([lever(input)],{force,distance})
      return {effort:c.effort.force,travel:c.effort.distance,workIn:c.workIn,workOut:c.workOut,loss:c.loss}
    }
  },
  arm:{
    revision:'articulated-sort/1',source:'control/lib/graph/fabricator/articulated.js',
    frame:'Planar shoulder, elbow and wrist. X across the bench, Z up.',
    units:{pickup:'mm',binX:'mm',route:'mm',joints:'rad',samples:'samples',maxError:'mm'},
    assumptions:['One 40 × 32 × 36 mm, 100 g block. Home at zero. Default links and limits.',
      'Endpoint error at the end of each phase. No contact, grip or load verification.'],
    observe({pickup,binX}){
      const {arm,cycles:[cycle]}=armSorter({pickup,home:0,bins:[{id:'C',x:binX,maxWidth:42}],
        items:[{id:'brick',size:[40,32,36],grams:100}]})
      const joints=cycle.motion.map(m=>m.samples.at(-1))
      const error=joints.map((q,i)=>{
        const [x,z]=armTip(arm,q),[,a,b]=cycle.route[i]
        return Math.hypot(x-a,z-b)
      })
      return {route:cycle.route,joints,samples:cycle.motion.reduce((n,m)=>n+m.samples.length,0),maxError:Math.max(...error)}
    }
  }
}
const models={hydro,bridge:support,light:street,step,...machines}
const defaults={
  hydro:[{head:60,inflow:100,turbine:20,spill:80},{turbine:40}],
  bridge:[{plan:'lock',mass:200,x:0},{plan:'shore'}],
  step:[{actor:'Ren',time:1.86,transfer:false},{transfer:true}],
  light:[{lamps:false,protectPost:false},{lamps:true}],
  lever:[{effortArm:1,loadArm:.25,eta:.8,force:200,distance:.1},{effortArm:2}],
  arm:[{pickup:-99,binX:40},{binX:96}]
}
export function instrumentList(){
  const entries=Object.entries(defaults).map(([name,[base,change]])=>({name,revision:models[name].revision,request:{base,change}}))
  return structuredClone([...entries,...robotJobs.map(name=>({name,designs,request:{body:'before/a',controller:'before/a'}}))])
}

function keys(value,allowed,required=allowed){
  requireValue(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(k=>allowed.includes(k))&&
    required.every(k=>Object.hasOwn(value,k)),'Expected fields '+allowed.join(', '))
}
function portable(value){
  return JSON.parse(JSON.stringify(value,(_,v)=>{
    if(v===undefined||typeof v==='number'&&!Number.isFinite(v))throw Error('Expected finite JSON')
    return v
  }))
}
function validate(name,a,b){
  const [base,change]=defaults[name]
  for(const row of [a,b])keys(row,Object.keys(base))
  const changed=Object.keys(base).filter(key=>!same(a[key],b[key]))
  requireValue(changed.length,'A comparison needs a change')
  if(name==='bridge')requireValue(a.plan==='lock'&&b.plan==='shore','Compare Lock with Shore')
  if(name!=='hydro')requireValue(same(changed,Object.keys(change)),'Hold all inputs fixed except '+Object.keys(change)[0])
  return changed
}

export function measure(name,request){
  const entry=instrumentList().find(e=>e.name===name)
  requireValue(entry,'Unknown instrument')
  request=portable(request===undefined?entry.request:request)
  const robot=robotJobs.includes(name)
  const required=robot?['body','controller']:['base','change']
  keys(request,[...required,'prediction'],required)
  const {prediction=''}=request
  requireValue(typeof prediction==='string','Expected prediction text')
  let pair,machine,changed
  if(robot){
    const {model,identity,traces}=robotInstrument(name,request.body,request.controller)
    pair=investigate(model,{changed:false},{changed:true},prediction)
    machine={...identity,samples:{reference:traces[0],trial:traces[1]}}
    changed=['changed']
  }else{
    const {base,change}=request
    keys(change,Object.keys(defaults[name][0]),[])
    changed=validate(name,base,{...base,...change})
    pair=investigate(models[name],base,change,prediction)
  }
  const files=[...common,...sources[robot?'robot':name]]
  const revision=hash(JSON.stringify(files.map(path=>[path,hash(read(path))])))
  return portable({format,instrument:name,revision,changed,...(machine?{machine}:{}),pair})
}

// Legacy pairs have a declared version but no full source digest. Recompute
// against the installed version before issuing a new, source-bound record.
export function replayObservation(input){
  if(input?.version===hydro.revision){
    keys(input,['version','base','trial'])
    return replayObservation(fromWidget(input))
  }
  const legacy=input?.format==='investigation/1'
  requireValue(legacy||input?.format===format,'Unknown observation format')
  const pair=legacy?input:input.pair
  requireValue(pair?.format==='investigation/1'&&pair.reference?.input&&pair.trial?.input,'Expected two investigation inputs')
  let name=input.instrument,request
  if(legacy){
    name=Object.keys(models).find(k=>models[k].revision===pair.revision)
    if(!name&&robotJobs.includes(pair.frame)){
      const id=designs.find(id=>hash(read(lab+id+'/design.js'))===pair.source)
      requireValue(id,'Unrecognized controller source')
      name=pair.frame
      request={body:id,controller:id,prediction:pair.prediction}
    }
  }
  requireValue(typeof name==='string'&&(Object.hasOwn(models,name)||robotJobs.includes(name)),'Unknown instrument revision')
  if(robotJobs.includes(name)){
    request??={body:input.machine?.body?.id,controller:input.machine?.controller?.id,prediction:pair.prediction}
  }else{
    const base=pair.reference.input,trial=pair.trial.input
    validate(name,base,trial)
    request={base,change:trial,prediction:pair.prediction}
  }
  const result=measure(name,request)
  requireValue(same(legacy?result.pair:result,input),'Changed source, assumptions or evidence. Keep the original for review.')
  return result
}

export function compareObservations(left,right){
  const a=replayObservation(left),b=replayObservation(right)
  requireValue(a.instrument===b.instrument&&a.revision===b.revision,'Different instruments or revisions')
  let changed
  if(a.machine){
    changed=['body','controller'].filter(k=>!same(a.machine[k],b.machine[k]))
  }else{
    requireValue(same(a.pair.reference.input,b.pair.reference.input),'Different reference inputs')
    changed=validate(a.instrument,a.pair.trial.input,b.pair.trial.input)
  }
  requireValue(changed.length,'Identical comparison')
  const outcome=({pair,machine})=>{
    const {result:r}=pair.trial
    return machine?{body:machine.body.id,controller:machine.controller.id,pass:r.pass,why:r.why,ticks:r.ticks,points:r.points}:pair.trial
  }
  return {instrument:a.instrument,revision:a.revision,frame:a.pair.frame,units:a.machine?.units??a.pair.units,
    assumptions:a.pair.assumptions,changed,scope:changed.length===1?'single change':'joint change',
    left:outcome(a),right:outcome(b)}
}
