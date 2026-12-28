// A pure two-dimensional metric. No concept IDs, world state, limits or policy.
const scale={m:1000000,cm:10000,mm:1000,um:1}
export function microns(s){
  const m=/^(-?)(\d+)(?:\.(\d+))?(mm|cm|m|um)$/.exec(s)
  if(!m)throw Error('Expected a length with SI unit')
  const [,sign,whole,frac='',unit]=m
  const n=BigInt(whole+frac)*BigInt(scale[unit]),d=10n**BigInt(frac.length)
  if(n%d)throw Error('Resolution is one micrometre')
  return (sign? -1n:1n)*n/d
}
export function squared(x,y){
  const a=microns(x),b=microns(y)
  return a*a+b*b
}
if(import.meta.main){
  const args=process.argv.slice(2)
  console.log(args.length===2?squared(...args)+' um²':args.map(s=>microns(s)+' um').join(' '))
}
