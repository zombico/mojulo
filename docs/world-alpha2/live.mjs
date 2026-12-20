import {mount, step, intersections, receiver} from '../../control/lib/graph/rupa/surface-retention.js'
import {surfaceAddress} from '../../control/lib/world/contracts.js'
import {design, reaches, widths, slopes, trims, bays} from '../world-alpha1/design.mjs'

const centers = [6.15, 3.25, .35]
const start = -9.28, rail = 2.94
const eyes = [[0,2.04,0],[-3,1.9,0],[5.9,1.62,0]]
const offsets = [[0,0],[.215,0],[-.215,0],[0,.215],[0,-.215]]

// Study 45's design frame. A sloping quad and a hanging vertical strip per bay.
export function cloth(i, {reach,width,slope,trim}) {
  const z = centers[i] - width/2
  const end = start + reach, top = rail - slope*reach
  function quad(part, origin, v, outward) {
    const id = 'market-cover/' + bays[i] + '/' + part
    const u = [0,0,width]
    const point = (s,t) => origin.map((n,k) => n+s*u[k]+t*v[k])
    return {id,stateKey:id,role:'occluder',materialRef:'cloth',origin,u,v,outward,
      corners:[point(0,0),point(1,0),point(1,1),point(0,1)],areaM2:width*Math.hypot(...v)}
  }
  return [quad('roof',[start,rail,z],[reach,-slope*reach,0],
    [slope,1,0].map(x=>x/Math.hypot(1,slope))),quad('trim',[end,top,z],[0,-trim,0],[1,0,0])]
}

function clearance(i, shape, paths) {
  const end = start + shape.reach
  let min = 100
  for (const [x,y,z] of paths[i]) {
    if (x>end || Math.abs(z-centers[i])>shape.width/2) continue
    const h = Math.abs(x-end)<.045 ? rail-shape.reach*shape.slope-shape.trim :
      rail-(x-start)*shape.slope
    min = Math.min(min,h-y)
  }
  return min
}

// Each bit is a ray from one eye to one aperture height. A neighbouring
// cover can block the same ray. Preserve the original 401-point tolerance.
function sight(i, {reach,width,slope,trim}, target) {
  const end=start+reach, top=rail-reach*slope
  let mask=0, bit=1
  for (const [x,y,z] of eyes) for (const h of [1.30,1.86,2.40]) {
    const dx=-9.39-x, dy=h-y, dz=target-z, f=(end-x)/dx
    if (Math.abs(z+f*dz-centers[i])<=width/2 && y+f*dy>=top-trim && y+f*dy<=top) mask|=bit
    for (let j=0;j<=400;j++) {
      const t=j/400, px=x+t*dx
      if (px>=start && px<=end && Math.abs(z+t*dz-centers[i])<=width/2 &&
          Math.abs(y+t*dy-(rail-slope*(px-start)))<.025) {
        mask|=bit
        break
      }
    }
    bit*=2
  }
  return mask
}

export function weather(patches) {
  const stores = mount(patches)
  step(stores)
  let samples=0, exposed=0
  for (const {access} of stores.values()) {
    samples+=access.length
    exposed+=access.reduce((a,b)=>a+b,0)
  }
  return {stores,samples,exposed}
}

export function observe({model,traces,ceiling}) {
  const {patches,physicalRevision} = model
  const {stores,samples,exposed} = weather(patches)
  const market = [...stores.values()].find(s=>s.p.id==='bellwater/market/1')
  const {p,w,h,access} = market
  const surface = surfaceAddress({physicalRevision,stateKey:p.stateKey})
  const cell=p.areaM2/(w*h), open=[], skyOpen=[]
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const k=i+j*w
    const [x,y,z]=p.origin.map((v,d)=>v+p.u[d]*((i+.5)/w)+p.v[d]*((j+.5)/h))
    if(access[k]) open.push({x,y,z,k})
    if(ceiling(x,z,y)===100) skyOpen.push({x,y,z,k})
  }

  const paths=centers.map(()=>[])
  for(const [x,y,z] of traces) for(const [dx,dz] of offsets) {
    if(x+dx<start || x+dx>=-6.2) continue
    centers.forEach((mid,i)=>{
      if(Math.abs(z+dz-mid)<1.4) paths[i].push([x+dx,y,z+dz])
    })
  }

  function policy(points, basis) {
    const cap=.15*points.length*cell
    const measurements=centers.map((mid,i)=>{
      const rows=[]
      for(const reach of reaches) for(const width of widths) {
        const n=points.filter(({x,z})=>x>=start && x<=start+reach && Math.abs(z-mid)<=width/2).length
        for(const slope of slopes) for(const trim of trims) {
          const shape={reach,width,slope,trim}
          rows.push([n*cell,clearance(i,shape,paths),...centers.map(target=>sight(i,shape,target))])
        }
      }
      return rows
    })

    const inputs={measurements,cap}
    return {inputs,marketCells:points.length,...design(inputs,row=>confirm(row,cap,basis))}
  }

  // Adding opaque covers can only remove access. Never carry a previous
  // candidate's mask or moisture into a competing trial.
  function project(row) {
    const covers=row.flatMap((shape,i)=>cloth(i,shape))
    const column=intersections(covers)
    const next=access.slice()
    let sheltered=0
    for(const {x,y,z,k} of open) {
      const hit=column(x,z)
      if(hit && hit.origin[1]+hit.v[1]*(x-hit.origin[0])/hit.v[0]>y) {
        next[k]=0
        sheltered++
      }
    }
    return {covers,next,sheltered}
  }

  function confirm(row,cap,basis) {
    const {next,sheltered}=project(row)
    const additional=sheltered*cell
    if (additional>cap || Math.abs(additional-row.reduce((n,x)=>n+x.area,0))>1e-8)
      return {ok:false, reason:'EXPOSURE'}
    const trial=receiver(p,next)
    step(new Map([[p.stateKey,trial]]))
    const retained=trial.store.report().retained[0].volume
    return {ok:true,basis,surface,sheltered,additional,retained}
  }
  return {samples,exposed,receivers:stores.size,project,marketKey:p.stateKey,
    rain:policy(open,'direct-rain'), sky:policy(skyOpen,'walking-ceiling')}
}
