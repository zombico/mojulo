// One item, many custodians. A replay never edits the preceding state.
// Lengths are in mm. Damage coordinates are axial mm and angle around the original tube.
export const people04=['Anika','Ren','Erik','Tide crab']
export const jobs04=[
 {title:'Chart case',verb:'Cross the inlet',cargo:'Tide chart',sea:.86,shock:.18,pulls:.61,angle:.55,tip:-34},
 {title:'Relay tube',verb:'Run the roofs',cargo:'Sealed dispatch',sea:.06,shock:.84,pulls:.98,angle:-.25,tip:28},
 {title:'Water sampler',verb:'Test a lock',cargo:'Glass sample vial',sea:1,shock:.52,pulls:.38,angle:.15,tip:44},
 {title:'Channel beacon',verb:'Mark the channel',cargo:'Amber lamp',sea:.38,shock:.39,pulls:.12,angle:-.6,tip:-21}
]
export const voyage04=[{who:0,job:0,n:8},{who:1,job:1,n:13},{who:2,job:2,n:6},{who:3,job:3,n:9}]
export function fresh04(){
 return {serial:'TP–07',who:null,job:null,runs:0,salt:0,damage:0,marks:[],parts:[],repairs:0,seal:0,added:[],incident:[],mount:null}
}
export function valid04(e){
 return e&&Number.isInteger(e.who)&&e.who>=0&&e.who<4&&Number.isInteger(e.job)&&e.job>=0&&e.job<4&&Number.isInteger(e.n)&&e.n>=0&&e.n<=20
}
export function advance04(prev,e,observation){
 if(!valid04(e))throw Error('Invalid passage')
 const q=structuredClone(prev),{who,job,n}=e,j=jobs04[job]
 if(!n&&prev.job!==job)throw Error('A handoff must preserve the cargo')
 q.who=who;q.job=job;q.added=[];q.incident=[]
 const fit=name=>{if(!q.parts.includes(name)){q.parts.push(name);q.added.push(name)}}
 const has=name=>q.parts.includes(name)
 const bend=Math.min(1,observation.bend/32),yielding=Math.min(1,observation.yieldMm/27)
 const swing=Math.min(1,observation.swing*3.3),rock=Math.min(1,observation.range/20)
 const sea=j.sea,shock=j.shock*(.86+.42*swing+.14*bend-.19*yielding)
 if(n&&sea>.6)fit('Safety line')
 if(n&&shock>.65)fit('Leather guards')
 if(n&&job===3)fit('Lamp cage')
 if(who===3)fit('Docking rail')
 q.mount=who===3?'Shell saddle':has('Leather guards')&&bend>.65?'Twin chest loops':'Shoulder sling'
 const mark=(x,y,size,kind,tilt)=>q.marks.push({x,y,size,kind,tilt,born:q.runs})
 for(let i=0;i<n;i++){
  q.runs++
  const random=k=>{const a=Math.sin(q.runs*31.7+k*13.4+job*29.1)*7419.37;return a-Math.floor(a)}
  const x=Math.max(-53,Math.min(53,j.tip+31*(random(1)-.5)+5*bend))
  const a=j.angle+2.44*(random(2)-.5)+.24*rock
  const covered=has('Leather guards')&&Math.abs(Math.abs(x)-42)<7
  const abrasive=shock*(covered?.27:1)
  q.salt+=sea*(1+.25*yielding)
  const hard=shock*(.59+random(3)*.8)
  q.damage+=abrasive
  q.seal+=sea*(.078+.008*yielding)+.025*shock
  if(sea>.28)mark(x,a,2.3+random(4)*5.6,'salt',random(5))
  if(hard>.26)mark(x,a,1+hard*13,covered?'rub':'cut',(random(7)-.5)*1.2)
  if(j.pulls>.3)mark((random(6)>.5?1:-1)*(53+random(9)*3),a,1+5*j.pulls,'rub',random(8)*.6)
  if(q.seal>=1){
   fit('Red gasket');q.repairs++;q.seal-=1
   q.incident.push({run:q.runs,action:'Replaced the seal'})
  }
  if(q.damage>=4.8&&!has('Rivet patch')){
   fit('Rivet patch');q.patch=[Math.sign(x||1)*23,Math.min(.57,Math.max(-.44,a))]
   q.incident.push({run:q.runs,action:'Riveted a split in the jacket'})
   mark(q.patch[0],q.patch[1],13,'cut',.25)
  }
 }
 return q
}
export function replay04(events,traces){
 if(!Array.isArray(events)||events.length>24)throw Error('Use at most 24 passages')
 const log=[fresh04()]
 for(const e of events)log.push(advance04(log.at(-1),e,traces[e.who]))
 return log
}
