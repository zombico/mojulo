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
