import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {investigate,replay} from '../../science/investigate.mjs'
import {handoff,recall} from './lineage/appliance.mjs'
import {dispatch} from './lineage/dispatch.mjs'
import {jobs} from './world.mjs'
import {evaluate} from './bench.mjs'
export const read=n=>readFileSync(new URL(n,import.meta.url),'utf8')
export const protocol=JSON.parse(read('protocol.json'))
export const hash=s=>createHash('sha256').update(s).digest('hex')
export function verify(file){
  for(const line of read(file).trim().split('\n')){
    const [digest,name]=line.split('  ')
    if(hash(read(name))!==digest)throw Error('Source changed '+name)
  }
}
export function instrument(src,job){
  const j=jobs.indexOf(job)
  return {revision:protocol.revision,source:hash(src),frame:job,units:{time:'decision ticks',cost:'assembly points'},
    assumptions:protocol.limits,observe:input=>evaluate(src,job,input.changed)}
}
export function audit(job,run,changed){
  if(!run.state)return 'No final state'
  const s=run.state
  if(job==='laundry'){
    const transfers=run.steps.filter(step=>step.c==='transfer')
    const gates=transfers.map(({tick,before:b})=>handoff({measurements:{edges:b.done.length},sourceClear:true,destinationReady:!changed||tick%7===0},{edges:[3,3]}))
    return gates.some(g=>!g.ok)?'Handoff blocked':s.stacked+' of 5 stacked'
  }
  if(job==='leaves'){
    const total=col=>col.reduce((a,b)=>a+b,0)
    return dispatch({fresh:true,blocked:false,bound:total(s.bound),loose:total(s.loose),row:total(s.row),retries:1,tolerance:0})+' · '+s.collected+' of 60 collected'
  }
  return run.why+' · cell '+s.x+', '+s.z
}
export function archive(phase,id){
  const dir=phase+'/'+id+'/'
  const src=read(dir+'design.js'),notes=read(dir+'notes.md')
  const log=JSON.parse(read(dir+'meter.json'))
  if(log.length>protocol.gas||!log.every((ev,i)=>ev.call===i+1&&ev.changed===(phase==='after')))throw Error('Gas log '+dir)
  const pairs=jobs.map((job,i)=>{
    const reader=instrument(src,job)
    const pair=investigate(reader,{changed:false},{changed:true},protocol.changes[i])
    replay(reader,pair)
    const a=pair.reference.result,b=pair.trial.result
    const record={machine:reader.source,objective:job,state:{condition:'base'},accepted:a.pass,verified:true,digest:hash(JSON.stringify(a)),duration:a.ticks,procedure:'replay'}
    const review=recall([record],{machine:reader.source,objective:job,state:{condition:'changed'}})
    return {pair,review,audit:[audit(job,a,false),audit(job,b,true)]}
  })
  return {id,phase,notes,log,pairs}
}
export function results(phase){
  verify('lock.txt');verify(phase+'.sha256')
  return ['a','b','c'].map(id=>archive(phase,id))
}
