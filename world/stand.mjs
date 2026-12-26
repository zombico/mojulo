import {extension,strike} from './humanji.mjs'
const own=Object.hasOwn
const id=k=>typeof k==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(k)
const map=x=>x&&typeof x==='object'&&!Array.isArray(x)
const exact=(o,keys)=>map(o)&&Object.keys(o).length===keys.length&&keys.every(k=>own(o,k))
const distance=n=>Number.isFinite(n)&&n>=.42&&n<=.75
const profile=p=>exact(p,['scale','hands'])&&Number.isFinite(p.scale)&&p.scale>=.85&&p.scale<=1.15&&[0,1,2].includes(p.hands)
function check(ok){if(!ok)throw Error('Invalid embodiment')}
export function validateBodies(d){
  const b=d.embodiment
  check(exact(b,['bodies','initial','controls'])&&map(b.bodies)&&Array.isArray(b.controls))
  for(const [k,p] of Object.entries(b.bodies))check(id(k)&&profile(p))
  check(exact(b.initial,Object.keys(d.inhabitants)))
  for(const k of Object.values(b.initial))check(id(k)&&own(b.bodies,k))
  const seen=new Set()
  for(const r of b.controls){
    check(exact(r,['at','op','distance','hands','skill'])&&id(r.at)&&own(d.regions,r.at))
    const kind=d.regions[r.at],key=r.at+':'+r.op
    check(['work','ring','enter','learn','teach','observe','start',...({
      bellwater:['review'],violet:['pilot','step'],river:['river'],place:['reach','slide','recruit']
    })[kind]].includes(r.op)&&!seen.has(key))
    seen.add(key)
    check(distance(r.distance)&&[1,2].includes(r.hands))
    check(r.op==='pilot'?r.skill==='pilot':r.skill===null||d.capabilities.includes(r.skill))
  }
}
export const initialBody=d=>({fits:{...d.embodiment.initial},trained:{},last:null})
export function validateBodyState(d,p,tick){
  if(!d.embodiment){check(p===undefined);return}
  check(exact(p,['fits','trained','last'])&&exact(p.fits,Object.keys(d.inhabitants))&&map(p.trained))
  for(const k of Object.values(p.fits))check(id(k)&&own(d.embodiment.bodies,k))
  for(const [who,list] of Object.entries(p.trained)){
    check(own(d.inhabitants,who)&&who!==d.resident&&Array.isArray(list)&&list.length===new Set(list).size&&
      list.every(k=>d.capabilities.includes(k)&&!d.inhabitants[who].has.includes(k)))
  }
  const l=p.last
  if(l!==null)check(exact(l,['turn','at','who','body','profile','distance'])&&Number.isInteger(l.turn)&&
    l.turn>0&&l.turn<=tick&&id(l.at)&&id(l.who)&&id(l.body)&&profile(l.profile)&&distance(l.distance)&&strike(l.profile,l.distance))
}
export function reconcile(d,p,tick){
  if(!p)return d.embodiment?initialBody(d):undefined
  if(!d.embodiment)throw Error('Keep embodied inhabitants and their training')
  const next={...p,fits:{...d.embodiment.initial,...p.fits}}
  validateBodyState(d,next,tick)
  return next
}
function control(r,p,skills,reach){
  const trained=!r.skill||skills.includes(r.skill)
  const shortfall=Math.max(0,r.distance-reach)
  const blocked=!trained?'Requires '+r.skill:p.hands<r.hands?'Needs '+r.hands+' hands':
    shortfall?(shortfall*1000).toFixed(3)+' mm beyond reach':
    r.op==='ring'&&!strike(p,r.distance)?'Strike too soft':null
  return {...r,trained,shortfall,blocked}
}
// The Stand belongs to the inhabitant. A body only supplies the current fit.
export function embodiment(s,skills,time){
  const d=s.definition,b=d.embodiment,p=s.physical
  const people=[d.resident,...Object.keys(d.inhabitants).filter(k=>k!==d.resident&&d.inhabitants[k].at===s.at)]
  const present=people.filter(k=>!time||time.awake.includes(k))
  const actors=Object.fromEntries(people.map(who=>{
    const body=p.fits[who],fit=b.bodies[body],reach=extension(fit.scale)
    const learned=who===d.resident?skills:[...d.inhabitants[who].has,...(own(p.trained,who)?p.trained[who]:[])]
    const controls=b.controls.filter(r=>r.at===s.at&&r.op!=='enter').map(r=>control(r,fit,learned,reach))
    return [who,{body,...fit,reach,skills:learned,controls}]
  }))
  const resident=actors[d.resident]
  const entries=b.controls.filter(r=>r.op==='enter').map(r=>control(r,resident,skills,resident.reach))
  const choices=[]
  for(const who of present){
    const a=actors[who]
    for(const body of Object.keys(b.bodies))if(body!==a.body)
      choices.push({label:'Fit '+who+' · '+body,action:{op:'fit',who,body}})
    const bell=a.controls.find(r=>r.op==='ring')
    if(bell)choices.push({label:'Ring as '+who,action:{op:'ring',who},blocked:bell.blocked})
    for(const t of d.teachers)if(t.to===who&&who!==d.resident&&present.includes(t.from)&&!a.skills.includes(t.skill))
      choices.push({label:'Train '+who+' · '+t.skill,action:{op:'train',who,from:t.from,skill:t.skill},
        blocked:a.controls.find(r=>r.op==='learn')?.blocked})
  }
  const last=p.last?{...p.last,...strike(p.last.profile,p.last.distance)}:null
  return {resident:d.resident,actors,entries,choices,last}
}
export function requirePhysical(here,c){
  const b=here.embodiment
  if(['fit','train','ring'].includes(c.op)){
    const choice=b?.choices.find(x=>Object.keys(x.action).every(k=>x.action[k]===c[k]))
    if(!choice)throw Error('Body action unavailable')
    if(choice.blocked)throw Error(choice.blocked)
  }else if(b){
    const blocked=physicalBlock(b,c)
    if(blocked)throw Error(blocked)
  }
}
export function applyBody(s,c,here){
  const p=s.physical,who=c.who
  if(c.op==='fit')p.fits[who]=c.body
  if(c.op==='train'){
    if(!own(p.trained,who))p.trained[who]=[]
    p.trained[who].push(c.skill)
  }
  if(c.op==='ring'){
    const a=here.embodiment.actors[who],r=a.controls.find(x=>x.op==='ring')
    p.last={turn:s.tick+1,at:s.at,who,body:a.body,profile:{scale:a.scale,hands:a.hands},distance:r.distance}
  }
}

export function bodySummary(b){
  const lines=[]
  for(const [who,a] of Object.entries(b.actors)){
    lines.push(who+' · '+a.body+' · '+(a.reach*1000).toFixed(3)+' mm · '+a.hands+' hand'+(a.hands===1?'':'s'))
    lines.push('Skills · '+(a.skills.join(', ')||'none'))
    for(const r of a.controls)if(r.op==='ring'||who===b.resident)
      lines.push(r.op+' · '+Math.round(r.distance*1000)+' mm · '+(r.blocked??'within reach'))
  }
  if(b.last)lines.push('Bell · '+b.last.who+' · turn '+b.last.turn+' · '+b.last.energy.toFixed(3)+' J')
  if(b.echo)lines.push('Echo · '+(b.echo.join(', ')||'no station heard'))
  return lines.join('\n')
}
export function physicalBlock(b,action){
  if(!b||['fit','ring','train'].includes(action.op))return
  const who=['work','observe'].includes(action.op)?action.who:action.op==='teach'?action.from:b.resident
  if(!Object.hasOwn(b.actors,who))return
  return b.actors[who].controls.find(r=>r.op===action.op)?.blocked
}
