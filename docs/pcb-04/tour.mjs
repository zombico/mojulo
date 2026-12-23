import {createWorld} from '../../control/lib/world/contracts.js'
import {machine,full,diagnose} from './engine.mjs'

export const places=['A','B']
export const labels={arrival:'Landing beat',speed:'Flight',cue:'Opening cue',early:'Concealment',end:'Final reading',trust:'Crew evidence',light:'Local light',go:'Permission to play'}
export function rules(){
  const p={}
  for(const t of places){
    const k=t+'.'
    p[k+'arrival']=read=>read('shared.beat')+read(k+'lag')
    p[k+'speed']=read=>{
      const width=read(k+'width')
      return width===null?'unknown':width/read(k+'arrival')<=80?'pass':'too fast'
    }
    p[k+'cue']=read=>{
      const fixed=read(k+'fixed')
      if(fixed===null)return 'follow'
      return fixed===read(k+'arrival')?'aligned':'retime'
    }
    p[k+'early']=read=>{
      const angle=read(k+'angle')
      return angle===null?'unknown':angle-read(k+'tuck')<=20?'hidden':'spoiled'
    }
    p[k+'end']=read=>read(k+'contrast')>=read('shared.minimum')?'legible':'dim'
    p[k+'trust']=read=>{
      const evidence=read(k+'report')
      if(evidence==='conflict')return 'disputed'
      if(evidence==='missing')return 'unknown'
      const until=read(k+'until')
      return until!==null&&read('tick')>=until?'expired':'current'
    }
    p[k+'light']=read=>read(k+'gel')
    p[k+'go']=read=>{
      // Read all relevant verdicts so a hold displays every outstanding reason.
      const reasons=[]
      for(const [id,ok] of [['speed',['pass']],['cue',['aligned','follow']],['early',['hidden']],['end',['legible']],['trust',['current']]]){
        const answer=read(k+id)
        if(!ok.includes(answer))reasons.push(answer)
      }
      if(read(k+'challenge'))reasons.push('witness conflict')
      return reasons.length?'Hold · '+reasons.join(', '):'Play'
    }
  }
  return p
}
export const events=[
 ['Opening inspection',{},null,true],
 ['Lobby poster changes',{'poster':'indigo'}],
 ['B survey widens to 420',{'B.width':420}],
 ['Reject illegal duration',{}, {'shared.beat':0}],
 ['Extend shared flight to six',{}, {'shared.beat':6}],
 ['B follows the shared landing',{}, {'B.fixed':null}],
 ['Raise B gallery angle',{'B.angle':32}],
 ['Tuck the paper in B',{}, {'B.tuck':14}],
 ['B crew reports conflict',{'B.report':'conflict'}],
 ['B crew agrees again',{'B.report':'agreed'}],
 ['A survey goes missing',{'A.width':null}],
 ['A survey returns',{'A.width':280}],
 ['Advance to tick 3',{tick:3}],
 ['A approval expires',{tick:4}],
 ['Renew A without a deadline',{'A.until':null}],
 ['Advance to tick 5',{tick:5}],
 ['B motor slips one beat',{'B.lag':1}],
 ['Increase required contrast',{}, {'shared.minimum':75}],
 ['Restore B contrast',{'B.contrast':82}],
 ['New reflective panel in B',{'B.reflection':true,poster:'silver'}],
 ['Wait one step',{},null,true],
 ['Remove reflective panel',{'B.reflection':false},null,true],
 ['Bright ink leaks through B',{'B.contrast':98}],
 ['Inspect from the side',{},null,true],
 ['Reduce ink contrast',{'B.contrast':82},null,true]
]
// This separate synthetic spectator sees a reflection that the authored
// concealment rule never reads. The witness runs independently of rule evaluation.
export function seat(f,t){
  if(f[t+'.angle']===null)return 'unknown'
  if(f[t+'.reflection']||f[t+'.contrast']>=95)return 'spoiled'
  return f[t+'.angle']>20+f[t+'.tuck']?'spoiled':'hidden'
}
export function tour(policy="tracked"){
 const program=rules(),assess=machine(program)
 // The comparison itself has conditional dependencies. Track the actual
 // reads of both the predictor and the virtual seat, including short circuits.
 const observe=machine(Object.fromEntries(places.map(t=>[t,read=>{
   const seen=seat(new Proxy({}, {get:(_,key)=>read(key)}),t)
   return seen+'|'+program[t+'.early'](read)
 }])))
 const owner=createWorld({world:'letter',epoch:'04',resources:{
   shared:{beat:4,minimum:60},A:{tuck:0,fixed:null,gel:'amber'},B:{tuck:0,fixed:4,gel:'violet'}},
   validate:s=>({ok:Number.isInteger(s.shared.beat)&&s.shared.beat>0&&s.shared.beat<=12})})
 const external={tick:0,poster:'ochre'}
 for(const t of places)for(const [field,value] of Object.entries({
   width:280,angle:10,contrast:t==='A'?80:70,lag:0,reflection:false,challenge:false,
   report:'agreed',until:t==='A'?4:null}))external[t+'.'+field]=value
 let previous,baseline,lastReview={},readers=new Set()
 function step([title,changes,edit,inspect]){
   Object.assign(external,changes)
   let accepted=null
   if(edit)accepted=owner.publish(owner.fork(Object.entries(edit).map(([path,value])=>{
     const [resource,field]=path.split('.')
     return {resource,field,value}
   }))).ok
   const {revision,resources}=owner.snapshot()
   const facts={...external}
   for(const [id,s] of Object.entries(resources))for(const [f,v] of Object.entries(s))facts[id+'.'+f]=v
   const evidence={}
   const observation=policy==='tracked'?observe(facts):null
   // No event labels or decision lists. Probe only a changed, unread input's
   // venue. Unscoped changes may concern either venue.
   const unread=Object.keys(facts).filter(k=>previous&&previous[k]!==facts[k]&&!readers.has(k))
   for(const t of places){
     const novel=unread.filter(k=>!k.includes('.')||k.startsWith(t+'.')||k.startsWith('shared.'))
     const check=observation?.trace.find(row=>row.key===t)
     const wake=check?check.ran:policy==='unread'?(!previous||novel.length||facts[t+'.challenge']):inspect
     if(wake||inspect==='force'){
       const [seen,predicted]=check&&check.ran?check.value.split('|'):[seat(facts,t),program[t+'.early'](k=>facts[k])]
       const challenge=seen!==predicted
       evidence[t]={seen,predicted,novel,trigger:check?.trigger,inputs:check?.inputs,suspects:challenge&&lastReview[t]?diagnose(lastReview[t],facts,f=>seat(f,t)):[]}
       facts[t+'.challenge']=external[t+'.challenge']=challenge
       if(!challenge)lastReview[t]={...facts}
     }
   }
   const {trace,answers}=assess(facts)
   readers=new Set(trace.flatMap(r=>Object.keys(r.inputs)))
   // Evaluation only. Neither baseline feeds back into the machine.
   const reference=full(program,facts)
   if(!baseline||baseline.revision!==revision)baseline={revision,answers:reference}
   const wrong=obj=>Object.keys(reference).filter(k=>!Object.is(reference[k],obj[k]))
   const stale=wrong(baseline.answers),errors=wrong(answers)
   const freshFacts={...facts}
   for(const t of places)freshFacts[t+'.challenge']=seat(facts,t)!==reference[t+'.early']
   const audit=full(program,freshFacts)
   const auditErrors=Object.keys(audit).filter(k=>audit[k]!==answers[k])
   const wrongPermission=places.filter(t=>(baseline.answers[t+'.go']==='Play')!==(reference[t+'.go']==='Play'))
   const blind=places.filter(t=>answers[t+'.go']==='Play'&&seat(facts,t)==='spoiled')
   const delta=Object.keys(facts).filter(k=>!previous||previous[k]!==facts[k])
   previous=facts
   return {title,revision,accepted,facts,delta,unread,trace,answers,errors,auditErrors,stale,wrongPermission,blind,evidence,
     reviews:trace.filter(r=>r.ran).length,changed:trace.filter(r=>r.changed).length}
 }
 return step
}
export function replay(sequence=events,policy="tracked"){
 const run=tour(policy)
 return sequence.map(run)
}
