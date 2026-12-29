// Ordered channels use explicit frame and unit names. An unsupported observation has no value.
const finite=Number.isFinite
const codes={
  spacing:[['s','m','s'],['°','alignment','°']],
  area:[['s','m/s','m'],['x','f(x)','area']],
  balance:[['s','m³','m³'],['model t','model units','model units']],
  width:[['°','capture','°'],['scene units','red code','scene units']]
}
export function check(s) {
  if(!s?.id||!s.frame||!s.source||!s.limit||!s.evidence||!Object.hasOwn(codes,s.tool)||
      !codes[s.tool].some(row=>row[0]===s.xu&&row[1]===s.yu&&row[2]===s.unit))
    throw Error('Unknown frame, source or unit combination')
  const required={area:['total'],balance:['entered','left'],width:[],spacing:[]}[s.tool]
  for(const k of ['x','y',...required]){
    if(!Array.isArray(s[k])||s[k].length<2||s[k].length!==s.x.length||
        !Array.from(s[k]).every(finite))throw Error('Expected complete finite channels')
  }
  if(s.x.some((v,i)=>i&&v<=s.x[i-1]))throw Error('Axis must increase')
  if(s.tool==='width'&&(!Number.isInteger(s.center)||s.center<0||s.center>=s.x.length||!finite(s.level)))
    throw Error('Specify centre and threshold')
  return s
}
function cross(x,y,i,level) {
  return x[i-1]+(x[i]-x[i-1])*(level-y[i-1])/(y[i]-y[i-1])
}
export function read(s,a=0,b=s.x.length-1) {
  check(s)
  const {x,y,unit}=s
  if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||a>=b||b>=x.length)throw Error('Invalid calipers')
  const diff=z=>z[b]-z[a]
  const axis=x.slice(a,b+1),samples=y.slice(a,b+1)
  const tape={start:x[a],end:x[b],span:diff(x),change:diff(y),count:b-a+1,
    maxStep:Math.max(...axis.slice(1).map((v,i)=>v-axis[i]))}
  const result=(value,extra={})=>{
    const r={tool:s.tool,unit,value,tape,...extra}
    JSON.stringify(r,(_,v)=>{if(typeof v==='number'&&!finite(v))throw Error('Overflow');return v})
    return r
  }
  const missing=reason=>result(null,{reason})
  if(s.tool==='spacing'){
    const lo=Math.min(...samples),hi=Math.max(...samples),level=(lo+hi)/2
    if(hi-lo<1e-12)return missing('Flat trace. No crossing interval.')
    const marks=[]
    for(let i=a+1;i<=b;i++)if(y[i-1]<level&&y[i]>=level)marks.push(cross(x,y,i,level))
    if(marks.length<2)return missing('Need two rising crossings inside the window.')
    const gaps=marks.slice(1).map((v,i)=>v-marks[i])
    return result((marks.at(-1)-marks[0])/gaps.length,
      {marks,level,min:Math.min(...gaps),max:Math.max(...gaps)})
  }
  if(s.tool==='area'){
    let sum=0
    for(let i=a+1;i<=b;i++)sum+=(x[i]-x[i-1])*(y[i-1]+y[i])/2
    return result(sum,{reference:diff(s.total),residual:sum-diff(s.total)})
  }
  if(s.tool==='balance'){
    const entered=diff(s.entered),left=diff(s.left)
    return result(diff(y),{entered,left,residual:entered-left-diff(y)})
  }
  const {center,level}=s
  if(center<a||center>b||y[center]<level)return missing('Include the centre of the selected band.')
  let l=center,r=center
  while(l>a&&y[l-1]>=level)l--
  while(r<b&&y[r+1]>=level)r++
  if(l===a||r===b)return missing('Both edges must be bracketed by samples.')
  const marks=[cross(x,y,l,level),cross(x,y,r+1,level)]
  return result(marks[1]-marks[0],{marks,level,min:x[r]-x[l],max:x[r+1]-x[l-1]})
}

// Compare only like quantities in the same observation frame. Changes are explicitly named.
export function compare(base,trial,a,b) {
  for(const key of ['id','tool','frame','source','unit','xu','yu','evidence'])
    if(base[key]!==trial[key])throw Error('Incompatible '+key)
  const reference=read(base,a,b),current=read(trial,a,b)
  if(reference.tape.start!==current.tape.start||reference.tape.end!==current.tape.end)
    throw Error('Different observation windows')
  return {reference,current,delta:current.value===null||reference.value===null?null:current.value-reference.value}
}
export function report(study,index,a,b) {
  if(!Number.isInteger(index)||!study.runs[index])throw Error('Unknown trial')
  const r=study.runs[index],base=study.runs[0]
  return {format:'science-rulers/1',id:r.id,source:r.source,frame:r.frame,evidence:r.evidence,
    units:{x:r.xu,y:r.yu,result:r.unit},limit:r.limit,settings:[base.setting,r.setting],
    index,a,b,...compare(base,r,a,b)}
}

// A pixel reader gets the painted canvas, scan columns and declared axis bounds.
// It never reads a sample value. A broken or ambiguous trace leaves a gap.
export function scan(rgba,w,h,columns,low,high){
  if(![w,h].every(v=>Number.isSafeInteger(v)&&v>0)||rgba.length!==w*h*4||
      ![low,high].every(finite)||low>=high)throw Error('Invalid scan frame')
  return columns.map(x=>{
    if(!Number.isInteger(x)||x<0||x>=w)throw Error('Invalid column')
    let first=-1,last=-1
    for(let y=0;y<h;y++){
      const p=4*(y*w+x)
      if(rgba[p]<135&&rgba[p+1]>196&&rgba[p+2]>157&&rgba[p+3]>220){
        if(last!==-1&&y>last+1)return null
        if(first===-1)first=y
        last=y
      }
    }
    return first<0?null:high-(last+first+1)/2/h*(high-low)
  })
}

// The horizontal sample positions and vertical scale are known from calibration.
// All signal ordinates used by the second ruler come from the raster.
export function witness(s,values,pitch,a,b){
  check(s)
  if(!finite(pitch)||pitch<=0||values.length!==s.x.length||
      !Array.from(values).every(v=>v===null||finite(v)))throw Error('Invalid raster observation')
  let missing=0,maxError=0
  for(let i=0;i<values.length;i++){
    if(values[i]===null){missing++;continue}
    maxError=Math.max(maxError,Math.abs(values[i]-s.y[i])/pitch)
  }
  const observed=missing?null:read({...s,y:values},a,b)
  return {ok:missing===0&&maxError<=1,missing,maxError,pitch,value:observed?.value??null}
}
