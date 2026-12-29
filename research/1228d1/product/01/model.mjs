// Each rule consumes only named fields. Reuse requires equality of all its
// input values. Null represents missing evidence and has no numeric meaning.
export const disciplines=['industrial','mechanical','electrical','service','simulation']
export const names=['Industrial design','Mechanical','Electrical','Service access','Simulation']
const rule=(unit,formula,paths,fn)=>({unit,formula,paths:paths.split(' '),fn})
const keep=x=>x,subtract=(a,b)=>a-b,mm=(f,p,g)=>rule('mm',f,p,g)
const unknown=(unit,why)=>({unit,formula:why,paths:[],fn:()=>null})
const proportion=(w,b)=>100*w/b
function style(m,w,s,gateWidth,band){
  return [
    rule('%','100 × module width / support width',m+'.width '+w,proportion),
    rule('','Matching accent = 1',m+'.accent '+s+'.accent',(a,b)=>+(a===b)),
    mm('Opening − 2 × band width',gateWidth+' '+band,(w,b)=>w-2*b)
  ]
}
const side=paths=>mm('(Inside width − module width) / 2',paths,(a,b)=>(a-b)/2)
const removal=paths=>mm('Opening − module width',paths,subtract)
const duration=()=>unknown('s','No timed removal trial')
const power=paths=>rule('W','Branch budget − demand',paths,subtract)
const delivery=(t,n,p)=>t+(n-1)*p
const schedule='program.first program.count program.period'
export const rules={
  d4:[
    style('camera','shell.width','shell','bay.mouth','bay.markedBand'),
    [side('bay.inner camera.width'),mm('√(x² + z²) + rotor diameter / 2','arm.x arm.z arm.rotorDiameter',(x,z,d)=>Math.hypot(x,z)+d/2),unknown('g','Missing installed masses')],
    [power('bay.feedBudget camera.demand'),rule('mm²','Board width × length','board.width board.length',(w,l)=>w*l),unknown('A','No measured current margin')],
    [removal('bay.mouth camera.width'),mm('Last archived lid sample','board.lidTest',keep),duration()],
    [rule('m','Height × focal / (row − horizon)','vision.cameraHeight camera.focal vision.sampleRow vision.horizon',(h,f,r,c)=>h*f/(r-c)),rule('°','2 atan(sensor width / (2 × focal))','vision.sensorWidth camera.focal',(w,f)=>360/Math.PI*Math.atan(w/(2*f))),unknown('s','Missing flight and energy model')]
  ],
  folder:[
    style('collector','bed.throat','bed','hatch.width','hatch.markedBand'),
    [side('bed.throat collector.width'),rule('g','Module mass','collector.mass',keep),unknown('g','No validated payload curve')],
    [power('hatch.feedBudget collector.demand'),rule('J','Demand × final delivery time','collector.demand '+schedule,(w,...t)=>w*delivery(...t)),unknown('A','No measured starting current')],
    [removal('hatch.width collector.width'),mm('Nominal hatch width','hatch.width',keep),duration()],
    [mm('Support + added depth at selected gap','bed.rearSupport collector.gap trials.settings',(s,g,t)=>s+t[g][0]),rule('%','Peak mesh extension at selected gap','collector.gap trials.settings',(g,t)=>t[g][1]),rule('s','First delivery + (count − 1) × period',schedule,delivery)]
  ],
  keeper:[
    style('head','carrier.inner','carrier','gate.width','gate.markedBand'),
    [side('carrier.inner head.width'),mm('Pivot height − reach','carrier.height head.reach',subtract),unknown('N','No rated bearing load')],
    [rule('W','Budget − drive − head','gate.feedBudget drive.demand head.demand',(b,d,h)=>b-d-h),rule('W','Head demand','head.demand',keep),unknown('A','No measured drive current')],
    [removal('gate.width head.width'),mm('Approach gap + withdrawal','drive.approachGap drive.withdraw',(a,b)=>a+b),duration()],
    [mm('Round up swept radius + margin','head.reach head.lip head.face head.thickness carrier.margin',(r,l,f,t,m)=>Math.ceil(Math.max(Math.hypot(r-2.5,l)+2.5,Math.hypot(f,t/2))+m)),
      rule('','Reach, blade and rear clearance all fit = 1','head.reach head.lip head.face head.thickness carrier.margin carrier.height carrier.back',(r,l,f,t,m,h,b)=>+(h>=r&&h>=Math.hypot(f,t/2)&&b>=Math.max(Math.hypot(r-2.5,l)+2.5,Math.hypot(f,t/2))+m)),
      mm('Pivot height − blade face','carrier.height head.face',subtract)]
  ]
}
export function revise(base,edit){
  const {part,set}=edit,prev=base.parts[part]
  if(!prev)throw Error('Unknown component')
  for(const [k,v] of Object.entries(set)){
    if(k==='id'||!Object.hasOwn(prev,k)||typeof v!==typeof prev[k]||
      (typeof v==='number'&&(!Number.isFinite(v)||v<0)))throw Error('Invalid field '+k)
  }
  return {...base,parts:{...base.parts,[part]:{...prev,...set}}}
}
export function compute(id,product,previous=null){
  return rules[id].map((group,i)=>group.map(({unit,formula,paths,fn},j)=>{
    const args=paths.map(path=>path.split('.').reduce((o,k)=>o[k],product.parts))
    const old=previous?.[i][j]
    const retained=old&&JSON.stringify(old.args)===JSON.stringify(args)
    const value=retained?old.value:fn(...args)
    if(value!==null&&!Number.isFinite(value))throw Error('Missing calculation input')
    return {unit,formula,paths,args,value,status:value===null?'open':!old?'base':retained?'retain':'revise'}
  }))
}
