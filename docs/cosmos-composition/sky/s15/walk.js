function nearRect(x,z,a,b,w,d,r=.3){
 return (x-cl(x,a,a+w))**2+(z-cl(z,b,b+d))**2<r*r-1e-10
}
function walk(m,x,z,layer){
 const stair=m.stairs,well=m.well
 if(layer===1&&m.voidRect&&nearRect(x,z,...m.voidRect))return null
 if(!stair)return m.reservations.some(r=>nearRect(x,z,r.x,r.z,r.w,r.d))?null:{layer:0,y:floor(z)}
 let {start,end,run}=stair,dx=abs(x-stair.x)
 const flight=dx<=.20&&z>=end&&z<=start
 if(layer===1&&(x<109.42||x>116.58||z<78.42||z>83.58))return null
 if(layer!=='steps'&&m.reservations.some(r=>r.level===layer&&nearRect(x,z,r.x,r.z,r.w,r.d)))return null
 if(layer==='steps'){
  if(dx>.200001)return null
  if(z<end)return {layer:1,y:6.4}
  if(z>start)return {layer:0,y:base}
  return {layer,y:round(base+stair.h*cl(Math.ceil((start-z)/stair.d),1,stair.n))}
 }
 if(flight&&((layer===0&&z>start-.15)||(layer===1&&z<end+.15)))return walk(m,x,z,'steps')
 if(nearRect(x,z,...well)){
  if(dx<=.20&&((layer===0&&z>=start)||(layer===1&&z<=end)))return {layer,y:levels[layer]}
  return null
 }
 return {layer,y:layer?6.4:floor(z)}
}
function budget(m){
 const add=a=>a.reduce((n,v)=>n+v,0)
 const well=m.well;return levels.slice(0,m.decision.storeys).map((y,i)=>{
  let deck=add(m.floors.filter(r=>r.level===i).map(r=>r.w*r.d))
  const solid=add(m.reservations.filter(r=>r.level===i).map(r=>r.w*r.d))
  const stairArea=i||!well?0:well[2]*well[3],crossing=i?0:12
  const supported=new Set(m.assignments.filter(a=>a.level===i).map(a=>a.support))
  const boards=add(m.patches.filter(p=>supported.has(p.id)).map(p=>p.areaM2))
  const items=add(m.assignments.filter(a=>a.level===i).map(a=>a.areaM2))
  const rail=i?48-(8-.24)*(6-.24):0
  const overlap=i?m.reservations.filter(a=>a.level===1&&a.name==='mast').reduce((n,a)=>n+a.w*a.d-(Math.min(116.88,a.x+a.w)-Math.max(109.12,a.x))*(Math.min(83.88,a.z+a.d)-Math.max(78.12,a.z)),0):0
  return {deck:round(deck),stairArea:round(stairArea),crossing,structures:round(solid+rail-overlap),unallocated:round(deck-solid-stairArea-crossing-rail+overlap),boards:round(boards),items:round(items),free:round(boards-items)}
 })
}
