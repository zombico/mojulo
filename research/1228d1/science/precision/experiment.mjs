import {read,scan} from '../rulers/tools.mjs'
import {plan,goals} from './protocol.mjs'
import {decide} from './agent.mjs'

export function frame(study) {
  const ys=study.runs.flatMap(s=>s.y),min=Math.min(...ys),max=Math.max(...ys)
  const pad=.16*(max-min)
  if(!(pad>0))throw Error('Missing scale')
  return {low:min-pad,high:max+pad}
}

// Draw a measurement layer, one marked cell per sample. Subpixel registration
// moves the labelled axis together with the trace. Offset faults move only the ink.
export function render(s,range,level,phase,fault=0) {
  const w=plan.width,h=plan.rows[level]
  if(!h||!Number.isFinite(phase)||Math.abs(phase)>.5||!Number.isInteger(fault))throw Error('Bad raster request')
  const pitch=(range.high-range.low)/h
  const high=range.high+phase*pitch,low=range.low+phase*pitch
  const rgba=new Uint8ClampedArray(w*h*4)
  const columns=s.x.map(v=>Math.round((v-s.x[0])/(s.x.at(-1)-s.x[0])*(w-1)))
  if(new Set(columns).size!==columns.length)throw Error('Overlapping scan columns')
  const marks=[]
  for(let i=0;i<columns.length;i++){
    const row=Math.floor((high-s.y[i])/pitch)+fault
    marks.push(row)
    if(row>=0&&row<h)rgba.set([90,247,204,255],4*(row*w+columns[i]))
  }
  return {rgba,w,h,columns,low,high,pitch,marks}
}

export function inspect(s,raster){
  const {rgba,w,h,columns,low,high,pitch}=raster
  const pixels=scan(rgba,w,h,columns,low,high)
  if(pixels.includes(null))return {value:null,reason:'missing mark',mse:1,calibrated:false}
  const measured=read({...s,y:pixels})
  const residual=pixels.map((v,i)=>(v-s.y[i])/pitch)
  const calibrated=residual.every(v=>Math.abs(v)<=1)
  const mse=residual.reduce((sum,d)=>sum+(d/h)**2,0)/pixels.length
  return {value:measured.value,reason:measured.reason??null,mse,calibrated}
}

export function observe(study,index,phases){
  const s=study.runs[index],range=frame(study),reference=read(s)
  const [tolerance,unit,question]=goals[s.id]
  if(reference.unit!==unit)throw Error('Wrong unit')
  const offers=plan.rows.map((_,level)=>phases.map(phase=>{
    const {value,mse,calibrated}=inspect(s,render(s,range,level,phase))
    const error=!calibrated||value===null||reference.value===null?null:Math.abs(value-reference.value)
    return {value,error,mse,calibrated}
  }))
  return {id:s.id,title:study.title,setting:s.setting,question,unit,tolerance,reference,offers}
}
export function calibrate(rows,multiple){
  return rows.map(r=>r.offers.map(tier=>tier.map(({error,mse})=>({
    normalised:error===null?null:error/(multiple*r.tolerance),mse
  }))))
}
export function learn(prior,pilot,pages,multiple){
  const n=pilot.length
  if(!Number.isInteger(pages)||pages<0||pages>n*2||!Number.isFinite(multiple)||multiple<=0)
    throw RangeError('Budget or tolerance out of range')
  const uniform=Array.from({length:n},(_,i)=>Math.floor(pages/n)+Number(i<pages%n))
  const current=calibrate(pilot,multiple)
  return {uniform,appearance:decide(current,pages,'appearance').modes,
    transfer:decide(calibrate(prior,multiple),pages).modes,
    local:decide(current,pages).modes}
}
export function grade(rows,modes,multiple){
  if(rows.length!==modes.length||!modes.every(x=>Number.isInteger(x)&&x>=0&&x<=2))
    throw Error('Invalid allocation')
  let total=0,hits=0,mse=0,robust=0
  const scores=rows.map((r,i)=>{
    const tier=r.offers[modes[i]],tolerance=r.tolerance*multiple
    const passes=tier.filter(x=>x.error!==null&&x.error<=tolerance).length
    total+=tier.length
    hits+=passes
    mse+=tier.reduce((acc,x)=>acc+x.mse,0)
    if(passes===tier.length)robust++
    return {passes,count:tier.length,worst:tier.some(x=>x.error===null)?null:Math.max(...tier.map(x=>x.error))}
  })
  return {modes,hits,total,robust,rms:Math.sqrt(mse/total),scores}
}
export function results(data,pages=plan.budget,multiple=1){
  const choices=learn(data.prior,data.pilot,pages,multiple)
  // Only after decisions are fixed may the evaluator open the withheld set.
  const actual=data.test
  choices.ceiling=decide(calibrate(actual,multiple),pages).modes
  return Object.fromEntries(Object.entries(choices).map(([name,modes])=>[name,grade(actual,modes,multiple)]))
}
export function collect(studies){
  const prior=studies.map(study=>observe(study,plan.training,plan.pilot))
  const pilot=studies.map(study=>observe(study,plan.trial,plan.pilot))
  const locked=learn(prior,pilot,plan.budget,1)
  const test=studies.map(study=>observe(study,plan.trial,plan.withheld))
  return {prior,pilot,locked,test}
}

// Additional cost analysis. Ask for the cheapest offer with no misses in the pilot.
// A quote is a testable prediction, never a guarantee about an unseen offset.
export function quote(pilot,multiple=1){
  if(!Number.isFinite(multiple)||multiple<=0)throw RangeError('Expected positive multiplier')
  const modes=calibrate(pilot,multiple).map(row=>row.findIndex(tier=>
    tier.every(x=>x.normalised!==null&&x.normalised<=1)))
  const unsupported=pilot.filter((_,i)=>modes[i]===-1).map(r=>r.id)
  const upfront=pilot.reduce((n,r)=>n+r.offers.reduce((cost,tier,i)=>cost+(i+1)*tier.length,0),0)
  const perFrame=unsupported.length?null:modes.reduce((a,b)=>a+b+1,0)
  return {modes,unsupported,upfront,perFrame}
}
export function invoice(pilot,pages,multiple,frames){
  if(!Number.isSafeInteger(frames)||frames<=0||!Number.isInteger(pages)||pages<0||pages>pilot.length*2)
    throw RangeError('Bad cost horizon')
  const q=quote(pilot,multiple)
  const allowance=pages+pilot.length
  const total=q.perFrame===null?null:q.upfront+frames*q.perFrame
  return {...q,total,cap:allowance*frames,affordable:total!==null&&total<=allowance*frames,
    breakEven:q.perFrame!==null&&q.perFrame<allowance?Math.ceil(q.upfront/(allowance-q.perFrame)):null}
}

// Additional check for constant net flow. Rounding two endpoints on one shifted
// grid produces one of the adjacent integer separations.
export function endpointBound(change,pitch){
  if(!Number.isFinite(change)||!Number.isFinite(pitch)||pitch<=0)throw RangeError('Bad scale')
  const distance=Math.abs(change)/pitch
  return [Math.floor(distance),Math.ceil(distance)].map(n=>Math.abs(n*pitch-Math.abs(change)))
}

// Independent diagnostic for signed integrals. With one vertical origin u shared
// by every column, each recovered height is affine until a mark changes row.
// The trapezoid sum has slope pitch * span on each such interval. Check both
// one-sided limits at all row changes instead of relying on a few grid offsets.
export function areaEnvelope(s,range,level){
  if(s.tool!=='area'||!plan.rows[level])throw Error('Expected integral and valid level')
  const reference=read(s).value
  const pitch=(range.high-range.low)/plan.rows[level]
  const z=s.y.map(y=>(range.high-y)/pitch)
  // Period one in u, so use [0,1] as the registration interval.
  const edges=[...new Set([0,1,...z.map(v=>Math.ceil(v)-v)])].sort((a,b)=>a-b)
  let worst=0
  for(let j=1;j<edges.length;j++){
    const lo=edges[j-1],hi=edges[j],u=(lo+hi)/2
    const heights=z.map(v=>range.high+pitch*(u-Math.floor(v+u)-.5))
    const distance=Math.abs(read({...s,y:heights}).value-reference)
    worst=Math.max(worst,distance+(hi-lo)*pitch*(s.x.at(-1)-s.x[0])/2)
  }
  return worst
}

// Follow-up after the denser sweep. Increase resolution when the corresponding
// integral or endpoint error bound rules out the empirical choice. Other tools
// keep the empirical quote. This is a guard for two families, not all four.
export function guards(s,range){
  return plan.rows.map((h,m)=>{
    if(s.tool==='area')return areaEnvelope(s,range,m)
    if(s.tool==='balance')return Math.max(...endpointBound(s.y.at(-1)-s.y[0],(range.high-range.low)/h))
    return null
  })
}
export function guardedQuote(pilot,multiple,bounds){
  const guarded=pilot.map((row,i)=>({...row,offers:row.offers.map((tier,j)=>
    bounds[i][j]!==null&&bounds[i][j]>row.tolerance*multiple?
      tier.map(v=>({...v,error:null})):tier)}))
  return quote(guarded,multiple)
}
export function matched(studies,pilot){
  const phases=Array.from({length:192},(_,i)=>((i+1)*Math.SQRT2)%1-.5)
  const bounds=studies.map(t=>guards(t.runs[1],frame(t)))
  const q=guardedQuote(pilot,1,bounds)
  const total=q.upfront+q.perFrame*phases.length
  const cap=16*phases.length
  if(q.unsupported.length||total>cap)throw Error('Cannot fund this follow-up')
  const targets=studies.map(t=>observe(t,1,phases))
  return {bounds,frames:phases.length,total,cap,upfront:q.upfront,perFrame:q.perFrame,
    guarded:grade(targets,q.modes,1),uniform:grade(targets,studies.map(()=>1),1)}
}
