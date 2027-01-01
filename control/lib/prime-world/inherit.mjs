import {measure} from './lineage.mjs'
// Orientation 05. Project selected properties of a stored recipe into a NEW save.
// The original remains the editable master. No mesh, shader or script is executed as input.
import {hash} from 'node:crypto'

function need(ok,message){ if(!ok) throw Error(message) }
export function canonical(x){
  if(Array.isArray(x))return '['+x.map(canonical).join(',')+']'
  if(!x||typeof x!=='object')return JSON.stringify(x)
  return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}'
}
export const digest=x=>'sha256:'+hash('sha256',canonical(x))
const within=(v,lo,hi)=>measure('Number.isFinite',v)&&measure('>=',v,lo)&&measure('<=',v,hi)
const box=(tone,x,y,z,w,d,h)=>({tone,at:[x,y,z],size:[w,d,h]})
const floor=(w,d,x=0,y=0)=>box('floor',x,y,-.2,w,d,.2)
function scene(at,names,links,resident='Iva'){
  return {regions:Object.fromEntries(names.map(name=>[name,'place'])),links,resident,
    inhabitants:{[resident]:{at,has:[]}},capabilities:[],teachers:[],laws:[],edition:'long',recipes:{}}
}
function pin(d,at,source,body,layout){
  const manifest=JSON.parse(JSON.stringify({...body,inheritance:source}))
  d.recipes[at]={ref:source.ref,kind:manifest.kind,manifest,digest:digest(manifest),...(layout?{layout}:{})}
}
async function animal(row,source,change){
  const m=row.manifest
  need(m.units==='m' && m.recipe?.frame?.up==='+z' && m.recipe?.schema==='layered-v1','Need a Z-up layered recipe in metres')
  const {compileLayered}=await import('../graph/polygonizer/station-loft.js')
  const {vertices}=compileLayered(m.recipe,m.dials??{})
  const size=[0,1,2].map(i=>{
    let lo=Infinity,hi=-Infinity
    for(const v of vertices){lo=Math.min(lo,v[i]);hi=Math.max(hi,v[i])}
    return hi-lo
  })
  need(size.every(n=>within(n,.005,4)),'Unsupported rest bounds')
  const low=change.lowM??.4,high=change.highM??.95
  need([low,high].every(n=>within(n,.01,5))&&low<high,'Choose lowM < highM in metres')
  const name=/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(m.title??'')?m.title:'Animal'
  const d=scene('Fork',['Fork','Low','High'],[['Fork','Low'],['Fork','High']],name)
  const inherited={...source,kind:'body',name,species:m.species,vertices:vertices.length,restMetres:size,
    radius:size[0]/2,height:size[2],clearanceM:{Low:low,High:high},scope:'Upright rest height and half width. No gait, tail collision or skin rendering.'}
  pin(d,'Fork',inherited,{kind:'greybox',blocks:[floor(10,8),box('wall',-2,0,low,.5,5,.22),box('wall',2,0,high,.5,5,.22)]},
      {origin:[0,0,0],gates:{Low:[-4,0,0],High:[4,0,0]}})
  return d
}
function house(row,source){
  const rooms=row.manifest.rooms, names={L:'Lounge',W:'Washroom',K:'Kitchen',B:'Bedroom'}
  need(Array.isArray(rooms)&&measure('>=',rooms.length,2)&&measure('<=',rooms.length,4)&&rooms.every(r=>Object.hasOwn(names,r.glyph)&&[r.x,r.y].every(n=>within(n,0,500))&&[r.w,r.h].every(n=>within(n,3,500))),'Need rectangular L W K B rooms')
  const labels=rooms.map(r=>names[r.glyph])
  need(labels.includes('Lounge')&&measure('===',new Set(labels).size,rooms.length),'Need one lounge and no duplicate types')
  const links=[],gates=rooms.map(()=>({})),unit=.3048
  for(let i=0;measure('<',i,rooms.length);i++)for(let j=0;measure('<',j,i);j++){
    const a=rooms[i],b=rooms[j],x=measure('Math.max',a.x,b.x),y=measure('Math.max',a.y,b.y)
    const w=measure('-',measure('Math.min',measure('+',a.x,a.w),measure('+',b.x,b.w)),x),h=measure('-',measure('Math.min',measure('+',a.y,a.h),measure('+',b.y,b.h)),y)
    need(measure('<=',w,0)||measure('<=',h,0),'Overlapping rooms')
    if(!(measure('?===',w,0)&&measure('?>=',h,3)||measure('?===',h,0)&&measure('?>=',w,3)))continue
    links.push([labels[j],labels[i]])
    for(const [k,l] of [[i,j],[j,i]]){
      const r=rooms[k]
      gates[k][labels[l]]=[measure('*',(measure('-',measure('-',measure('+',x,measure('/',w,2)),r.x),measure('/',r.w,2))),unit),measure('*',(measure('-',measure('-',measure('+',r.y,measure('/',r.h,2)),y),measure('/',h,2))),unit),0]
    }
  }
  const d=scene('Lounge',labels,links)
  rooms.forEach((room,i)=>pin(d,labels[i],{...source,kind:'room',room,unit:'ft',scope:'A shared wall of at least 3 ft creates a midpoint passage. Furniture and real door placement omitted.'},
    {kind:'greybox',blocks:[floor(measure('*',room.w,unit),measure('*',room.h,unit))]},{origin:[0,0,0],gates:gates[i]}))
  return d
}
async function pendulum(row,source,change){
  const seconds=change.secondsPerTurn??2
  need(within(seconds,.01,100),'Choose secondsPerTurn')
  const {planMechanicsScene}=await import('../graph/views/science/mechanics-view.js')
  const plan=planMechanicsScene(row.manifest),T=plan.stats.T
  const first=Math.ceil(T/(2*seconds))
  need(first>=1&&first<24,'Choose a step that reaches the far extreme in fewer than 24 turns')
  const d=scene('Near',['Near','Far'],[['Near','Far']])
  d.time={sun:{phases:['Outbound','Returning'],every:first},moons:{},wake:{},duties:{}}
  d.laws.push({at:'Far',on:'enter',requires:'phase:Sun:Returning'})
  pin(d,'Near',{...source,kind:'pendulum',releaseDeg:row.manifest.angle,periodSeconds:T,playbackSeconds:plan.movers[0].period,
    secondsPerTurn:seconds,halfPeriodSeconds:T/2,firstOpenTurn:first,scope:'The gate alternates in whole half-period steps rounded up. Only the first crossing is calibrated.'},{kind:'instrument',scenario:'pendulum'})
  return d
}
function game(row,source,change){
  const m=row.manifest,mechanics=m.game?.mechanics??[]
  const pickups=mechanics.find(v=>measure('===',v.kind,'collect'))?.pickups
  const finish=mechanics.find(v=>measure('===',v.kind,'reach-exit'))
  const player=m.entities?.find(e=>e.pilotable)?.transform?.pos
  const point=p=>Array.isArray(p)&&measure('===',p.length,3)&&p.every(x=>within(x,-1000,1000))
  need(Array.isArray(pickups)&&measure('>',pickups.length,0)&&measure('<=',pickups.length,20)&&point(player)&&point(finish?.at)&&pickups.every(p=>point(p.at)&&within(p.radius,.01,100)&&measure('===',p.item,pickups[0].item)),'Need a playable single-item collection stage with an exit')
  const required=change.required
  need(measure('Number.isInteger',required)&&measure('>=',required,1)&&measure('<=',required,pickups.length),'Set required to an available pickup count')
  const d=scene('Trail',['Trail','Finish'],[['Trail','Finish']])
  d.capabilities=['Quota']
  d.laws.push({at:'Finish',on:'enter',requires:'Quota'})
  const pts=[player,finish.at,...pickups.map(p=>p.at)]
  const bounds=i=>[measure('Math.min',...pts.map(p=>p[i])),measure('Math.max',...pts.map(p=>p[i]))]
  const [x,X]=bounds(0),[y,Y]=bounds(1)
  const base=p=>[p[0],p[1],0]
  pin(d,'Trail',{...source,kind:'collection',required,pickups,exit:finish.at,scope:'Move to pickup XY in metres. One count per distinct source pickup on landing. Walk to Finish after quota. Flat XY, no elevation or original HUD. Quota added by creator.'},
    {kind:'greybox',blocks:[floor(measure('+',measure('-',X,x),6),measure('+',measure('-',Y,y),6),measure('/',(measure('+',X,x)),2),measure('/',(measure('+',Y,y)),2))]},
    {origin:base(player),gates:{Finish:base(finish.at)}})
  return d
}
export async function inherit(input,lookup,trace){
  const {recipeRef:ref,change={}}=input
  need(typeof ref==='string'&&/^[a-zA-Z0-9_.:-]{1,128}$/.test(ref),'Choose a saved recipeRef')
  const row=await lookup(ref)
  need(row?.ref===ref&&row.manifest,'Missing studio recipe')
  const m=row.manifest
  const type=m.kind==='mechanics-view'&&m.scenario==='pendulum'?'pendulum':m.kind
  const spec=new Map([['floorplan',[house,[]]],['layered',[animal,['lowM','highM']]],['pendulum',[pendulum,['secondsPerTurn']]],['stage',[game,['required']]]]).get(type)
  need(spec,'No supported inheritance for this recipe type')
  need(change&&typeof change==='object'&&!Array.isArray(change)&&Object.keys(change).every(k=>spec[1].includes(k)),'Supported change fields for this source: '+spec[1].join(', '))
  const definition=await spec[0](trace?{...row,manifest:trace(m,spec[0].constructor.name==="Function")}:row,{schema:'orientation-05',ref,sourceKind:m.kind,sourceDigest:digest(m)},change)
  return {op:'create',ref:input.ref,definition}
}
