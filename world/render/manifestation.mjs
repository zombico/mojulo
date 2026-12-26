// Optional local surface integrals. The same stratified sequence in JS and WGSL.
// Coordinates are periodic in the material chart, independent of the camera.
export const taps=Object.freeze([0,4,16,64])
export const extendedTaps=Object.freeze([0,64,256,512])
export const stepsFor=kind=>kind==='extended'?extendedTaps:taps
export const workloads=Object.freeze(['geometry','material','illumination','detail','combined','extended'])
export function surfaceWork(kind,n,reuse=true){
  if(!workloads.includes(kind)||!stepsFor(kind).includes(n)||(kind==='geometry'&&n))throw Error('Invalid surface workload')
  if(!n)return undefined
  const mask=kind==='combined'||kind==='extended'?7:1<<(workloads.indexOf(kind)-1)
  // The wider kernels sample distinct texels. Keep 64 as a common anchor.
  const size=n>64?16:8,wide=n===512?32:size
  const bits=wide===32?5:wide===16?4:3
  function sample(field,k,stone){
    const x=(k>>2)&511,y=k>>11,c=stone?0:2
    const h=field[k+c]
    let paint=0,shade=0,fibre=0
    for(let i=0;i<n;i++){
      const u=(i*5+(i>>bits)*2)&(wide-1),v=(i*3+(i>>bits))&(size-1)
      const a=2*u+1-wide,b=2*v+1-size
      if(mask&1)paint+=field[4*(((x+2*a)&511)+512*((y+(b>>1))&511))+c]-128
      if(mask&2){
        const rise=field[4*(((x+a)&511)+512*((y+b)&511))+c]-h
        shade+=Math.max(0,rise-3*(Math.abs(a)+Math.abs(b)))
      }
      if(mask&4){
        // Supersample wandering thin fibres with a repeating triangular warp.
        const p=x*8+u*8/wide,q=y*8+v*8/size
        const phase=(q+Math.abs((p&255)-128)/4+((p>>5)&3))&63
        fibre+=phase<8?-7:1
      }
    }
    return (paint*.002-shade*.006+fibre*.04)/n
  }
  return Object.freeze({kind,n,reuse,code:(reuse?-1:1)*(8*n+mask),sample})
}
