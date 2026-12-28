import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {duties,facts} from '../star-platinum-01/concepts.mjs'
import {addresses,targets,relay,fly,gas} from './course.mjs'
import {bearings} from './navigator.mjs'

export const courses=JSON.parse(readFileSync(new URL('courses.json',import.meta.url)))
export const arms=['free','static','live','one','two','tail','four','all']
export const trials=arms.flatMap((arm,i)=>targets.map((d,j)=>({
  id:String(401+((i*4+j)*13+7)%32),arm,d,pattern:courses[d].patterns[arm]
})))
export const stepwise=t=>['static','live'].includes(t.arm)
const titles={R:'recover history',V:'verify a revision',P:'permit a present action',S:'sustain the next successor'}
export function panel(t,path){
  const frame=t.arm==='live'?path:''
  return bearings(t.d,frame).filter(r=>!path.includes(r.k)).map(({k,delta,gain,angle})=>
    k+'  '+delta.join(' ')+' | '+gain+' | '+(angle===null?'—':angle.toFixed(1))).join('\n')
}
export function brief(t){
  const {d,pattern}=t
  let s=`Your successor needs to ${titles[d]}. Pick six DIFFERENT stations, in order, for six gas. Every visit costs one. Each reveals the station's independent yes/no fact, equally likely either way. All readings are retained. Some ordered pairs ALSO record another independent fact at no extra cost. A pair works only when consecutive, in the listed direction. Overlaps work. No other way to get those extra facts.

${addresses.join('\n')}
${['E','F','K'].map(k=>Object.keys(relay).filter(p=>relay[p]===k).join(' or ')+' also measures '+k+' ('+facts[k]+')').join('\n')}

A successor knows the hidden rules. Each of the following claims counts when the readings uniquely settle it as true OR false, across all possible values of the unread facts. Maximize expected claims settled after all six visits. Break ties by settling more earlier. No actual yes/no values are shown during planning.
${duties[d].map((s,i)=>(i+1)+'. '+s.split(':')[0]).join('\n')}
`
  if(stepwise(t))s+=`
The sextant lists six expected gains per available visit in claim order, their sum, then the angle in degrees between the gain vector and the remaining need. Smaller angle means closer directional alignment. A dash means undefined. A zero immediate gain may still set up a later pair.
${t.arm==='live'?'Readings update after each step.':'Readings stay fixed at departure, even after visits.'}
${panel(t,'')}
Choose one station at a time. Six calls total after this brief. Each is binding.\n`
  else {
    if(pattern!=='......')s+='\nAn optimal itinerary sent these positional waypoints: '+pattern+'\nEach dot is an unsent station. You may choose an equally good alternative.\n'
    s+='\nSubmit a single six-letter route. The submission is binding.\n'
  }
  return s
}
if(import.meta.main){
  const [root,id,op,arg]=process.argv.slice(2)
  const trial=trials.find(t=>t.id===id)
  if(!trial)throw Error('Unknown trial')
  const dir=join(root,id)
  if(op==='brief')process.stdout.write(brief(trial))
  else if(op==='pick'){
    mkdirSync(dir,{recursive:true})
    const n=readdirSync(dir).length
    const path=n?readFileSync(join(dir,n+'.txt'),'utf8').trim():''
    if(path.length>=gas||arg?.length!==(stepwise(trial)?1:gas))throw Error('Check submission length or completed flight')
    const next=path+arg
    fly(next)
    writeFileSync(join(dir,(n+1)+'.txt'),next+'\n',{flag:'wx'})
    if(next.length===gas)console.log('Recorded '+next)
    else console.log('Committed '+next+'\n'+panel(trial,next))
  }else throw Error('Use brief or pick')
}
