// Reuse Earth for conservative bed settling only. A dry granular analogue,
// with R3-specific hypothetical packing and slope, not measured rice properties.
import {groundField,slump,volumeOf} from '../../../lib/graph/rupa/ground.js'
import {MATTER} from '../../../lib/graph/rupa/matter.js'
import {model} from './r3-thermal.mjs'
import {r3} from './r3-fit.mjs'

const cell=.004,n=45
export const dryBulk=800,dryGrain=1400,expansion=1.35
export function bed(fraction){
  if(!Number.isFinite(fraction)||fraction<0||fraction>1)throw Error('Invalid uptake')
  const f=groundField({origin:[-.09,-.09],size:[.18,.18],cell,soilDepth:0,
    soil:{is:'sand',label:'R3 rice analogue',density:dryBulk,c:0,phi:12+fraction*6}})
  const absorbed=model.riceKg*model.uptakeKgPerKg*fraction
  const bulk=model.riceKg/dryBulk+expansion*absorbed/MATTER.water.density
  const voidShare=1-(model.riceKg/dryGrain+absorbed/MATTER.water.density)/bulk
  const seed=f.h.map((_,i)=>{
    const x=(i%n-22)*4,z=(Math.floor(i/n)-22)*4,r=Math.hypot(x,z)
    const j=r3.cavity.findIndex(([radius])=>radius>=r)
    const [a,h]=r3.cavity[Math.max(0,j-1)]
    const [b,k]=r3.cavity[Math.max(0,j)]
    const bottom=j<0?.13:.001*(j===0?h:h+(k-h)*(r-a)/(b-a))
    f.h[i]=f.rock[i]=bottom
    return r<74?1+1.9*Math.exp(-((x-9)**2+(z+4)**2)/680):0
  })
  const base=volumeOf(f),scale=bulk/(cell*cell*seed.reduce((a,b)=>a+b))
  seed.forEach((s,i)=>f.h[i]+=s*scale)
  const {field,moved}=slump(f)
  return {n,cell,bulk,voidShare,moved,volumeError:volumeOf(field)-base-bulk,bottom:f.rock,top:field.h}
}
// Free water fills voids before rising above the bed.
export function waterHeight(b,kg){
  if(!Number.isFinite(kg)||kg<0)throw Error('Invalid water mass')
  if(!kg)return 0
  let low=0,high=.103
  for(let j=0;j<20;j++){
    const y=(low+high)/2
    let sum=0
    for(let i=0;i<b.top.length;i++)
      sum+=Math.max(0,y-b.top[i])+b.voidShare*Math.max(0,Math.min(b.top[i],y)-b.bottom[i])
    if(sum*b.cell**2<kg/MATTER.water.density)low=y
    else high=y
  }
  return high
}
