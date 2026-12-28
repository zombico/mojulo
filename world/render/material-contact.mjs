// Fixed-point water fields. All transfers use the same unit on both surfaces.
function field(a) {
  if (!(a instanceof Uint32Array)) throw new TypeError('expected Uint32Array')
  return a
}
function rate(x) {
  if (!Number.isFinite(x)||x<0||x>1) throw new RangeError('fraction outside [0,1]')
  return x
}
export function quantity(a) {
  let n=0
  for (const x of field(a)) n+=x
  if (!Number.isSafeInteger(n)) throw new RangeError('quantity exceeds safe range')
  return n
}
// Coordinates refer to opposing contact cells registered in one frame.
// Reject aliases and overflow before changing either input. Return fresh fields.
export function transfer(source,target,fraction,dx=0,dy=0) {
  field(source);field(target);rate(fraction)
  const w=Math.sqrt(source.length)
  if(!Number.isInteger(w)||w<1||source.length!==target.length||source.buffer===target.buffer) throw new RangeError('independent equal squares required')
  if(!Number.isSafeInteger(dx)||!Number.isSafeInteger(dy)) throw new TypeError('whole-cell offset required')
  const from=source.slice(),to=target.slice()
  let moved=0
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
    const X=x+dx,Y=y+dy
    if(X<0||X>=w||Y<0||Y>=w) continue
    const i=y*w+x,j=Y*w+X
    const q=Math.floor(from[i]*fraction)
    if(to[j]+q>0xffffffff) throw new RangeError('target overflow')
    from[i]-=q;to[j]+=q;moved+=q
  }
  return {from,to,moved}
}
// One no-flux diffusion step and explicit loss to the atmosphere.
export function spread(a,horizontal,vertical,dry) {
  field(a);rate(horizontal);rate(vertical);rate(dry)
  const n=Math.sqrt(a.length)
  if(!Number.isInteger(n)||n<1||horizontal+vertical>.5) throw new RangeError('invalid field or unstable diffusion')
  const next=new Float64Array(a)
  function exchange(i,j,k){
    const q=Math.trunc((a[i]-a[j])*k)
    next[i]-=q;next[j]+=q
  }
  for(let i=0;i<a.length;i++){
    if(i%n) exchange(i,i-1,horizontal)
    if(i>=n) exchange(i,i-n,vertical)
  }
  const remaining=new Uint32Array(a.length)
  let evaporated=0
  for(let i=0;i<a.length;i++){
    if(next[i]<0||next[i]>0xffffffff) throw new RangeError('invalid balance')
    const q=Math.floor(next[i]*dry)
    evaporated+=q;remaining[i]=next[i]-q
  }
  return {remaining,evaporated}
}
