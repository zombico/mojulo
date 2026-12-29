import {residentScene} from './eyes.mjs'
// Explicitly illustrative geometry for regions without an authored mesh.
export async function scene(world,view,bellMesh) {
  if(view.camera)return residentScene(world.recipe.blocks,view.camera,world.recipe.background,world.space.assist)
  if(world.kind==='bellwater') {
    const {t,c}=await bellMesh()
    const tones=[0x556575,0xdec4a0,0x8ba7a2,0xe7ab6d,0x508d86,0xb46a46,0xd9e0cb]
    return {t,c:c.map(n=>tones[n%tones.length]??tones[0]),center:[0,12,0],scale:6.6}
  }
  const t=[],c=[]
  function box(x,y,z,w,h,l,color,angle=0) {
    const corners=[]
    for(let n=0;n<8;n++) {
      const a=(n&1?w:-w)/2,b=(n&4?l:-l)/2
      corners.push([x+a*Math.cos(angle)-b*Math.sin(angle),y+(n&2?h:0),z+a*Math.sin(angle)+b*Math.cos(angle)])
    }
    for(const [i,j,k,m] of [[0,1,3,2],[4,5,7,6],[0,4,6,2],[1,5,7,3],[2,3,7,6],[0,1,5,4]]) {
      t.push(...corners[i],...corners[j],...corners[k],...corners[i],...corners[k],...corners[m])
      c.push(color,color)
    }
  }
  const cream=0xf4dfb1,slate=0x354755,wood=0xb77c54,gold=0xffb14e
  function person(x,y,z,col,who=world.resident) {
    const outfit=who===world.resident?world.outfit:null
    if(outfit)col=outfit[1]
    const fit=world.embodiment?.actors[who]
    if(fit)for(const side of [-1,1]){
      const use=side===1?fit.hands>0:fit.hands===2
      const length=fit.reach*.66
      if(use){
        box(x+side*.245,y+.67,z+length/2,.095,.11,length,col)
        box(x+side*.245,y+.675,z+length,.11,.105,.11,cream)
      }else box(x+side*.245,y+.78-length,z,.095,length,.105,slate)
    }
    box(x,y,z,.26,.43,.21,outfit?.[0]??slate)
    box(x,y+.38,z,.41,.48,.31,col)
    box(x,y+.86,z,.28,.27,.28,cream)
    box(x,y+1.12,z,.39,.09,.38,outfit?.[2]??slate)
  }
  if(world.recipe?.blocks){
    // 3.3 metres, footprint centre and base elevation. Convert Z-up to Y-up.
    // Use the very segment checked by travel. A red cross marks first contact.
    const route=world.space?.paths.find(p=>p.to===view.exit?.to)
    const blocks=world.recipe.blocks
    const floor=blocks.find(b=>!b.tone||b.tone==='floor')??blocks[0]
    const [fx,fy,fz]=floor.at
    for(const [i,{at:[x,y,z],size:[w,d,h],turn,tone}] of blocks.entries()){
      const color=tone==='wall'?cream:tone==='prop'?gold:tone==='edge'?slate:wood
      box(x,z,-y,w,h,d,route?.block===i+1?0xe05b34:color,-((turn??0)%360)*Math.PI/180)
    }
    const [x,y,z]=world.space?.position??[fx,fy,fz+floor.size[2]]
    if(route?.end){
      const [u,v]=route.stop??route.end
      const dx=u-x,dy=v-y,distance=Math.hypot(dx,dy)
      const count=Math.min(60,Math.ceil(distance/.35))
      const tone=route.blocked?0x1ff9865:0x172ffd2
      for(let i=1;i<count;i++){
        box(x+dx*i/count,z+.012,-y-dy*i/count,.15,.02,.055,tone,Math.atan2(-dy,dx))
      }
      if(route.stop)for(const a of [-1,1])box(u,z+.035,-v,.52,.025,.09,0x1ff5446,a*Math.PI/4)
      else box(u,z+.012,-v,.26,.025,.26,tone)
    }
    person(x,z,-y,0x82cfcc)
    if(world.space?.assist){
      const {feet:[a,b,h],who}=world.space.assist
      person(a,h,-b,0xf4ab36,who)
    }
    const bounds=[0,1,2].map(i=>{
      const values=t.filter((_,j)=>j%3===i)
      return [Math.min(...values),Math.max(...values)]
    })
    const center=bounds.map(([lo,hi])=>(lo+hi)/2)
    const [width,height,depth]=bounds.map(([lo,hi])=>hi-lo)
    const span=Math.hypot(width,depth)
    return {t,c,center,scale:Math.min(1080/span,540/(.52*span+.86*height))}
  }
  if(world.terrain) {
    const {points,paths}=world.terrain
    const pos=id=>points.find(p=>p.id===id)
    for(const [from,to] of paths) {
      const a=pos(from),b=pos(to)
      box((a.x+b.x)/2,0,(a.y+b.y)/2,Math.hypot(b.x-a.x,b.y-a.y),.13,.23,wood,Math.atan2(b.y-a.y,b.x-a.x))
    }
    for(const p of points) {
      box(p.x,-.25,p.y,1.23,.52,1.23,slate)
      box(p.x,.27,p.y,1.31,.12,1.31,world.local.walk.includes(p.id)?gold:cream)
      if(world.embodiment?.echo?.includes(p.id))box(p.x,.41,p.y,1.32,.06,1.32,0x151fbd2)
      if(p.id===world.local.walk.at(-1))person(p.x,.39,p.y,0x1fd9358)
      else if(['rose','cobalt','light'].includes(p.id))box(p.x,.39,p.y,.5,p.z/6,.5,0x75c8c1)
    }
    return {t,c,center:[6,.5,4],scale:62}
  }
  const signal=view.exit?.blocked?0x1ff6849:0x172ffd2
  const dock=(x,z,w,l)=>{
    box(x,-.82,z,w,.74,l,slate)
    for(let i=0;i<w*4;i++)box(x-w/2+.125+i/4,-.08,z,.235,.14,l,i%3?wood:0xd39866)
    for(const dx of [-1,1])for(const dz of [-1,1]){
      const a=x+dx*(w/2-.16),b=z+dz*(l/2-.16)
      box(a,-1,b,.26,1.55,.26,slate)
      box(a,.55,b,.28,.09,.28,cream)
    }
  }
  dock(0,2.5,6,3)
  person(.25,.06,2.2,gold)
  world.nearby.slice(0,6).forEach((who,i)=>person(-2+i*.76,.06,3.2,0x82cfcc,who))
  for(let i=0;i<3;i++)box(2.1,.06+i*.39,3,.64,.38,.64,wood)
  if(view.exit) {
    dock(0,-2.7,4,3)
    dock(0,-.1,1.5,2.24)
    for(const x of [-.82,.82]) {
      box(x,0,.57,.16,1.6,.16,slate)
      box(x,1.6,.57,.25,.32,.25,signal)
    }
    // A semaphore signals the traveller's permission. No terrain edit occurs.
    box(0,1.27,.57,1.85,.2,.18,signal)
    box(0,0,-3,1.5,2.7,1.5,cream)
    box(0,2.7,-3,1.95,.2,1.95,slate)
    box(0,2.9,-3,1.18,.72,1.18,signal)
    for(let i=0;i<7;i++)box(0,3.62+i*.1,-3,1.92-i*.25,.11,1.92-i*.25,0xb24e38)
    for(let i=0;i<3;i++)box(.18,.47+i*.68,-2.24,.24,.43,.04,slate)
    box(0,4.32,-3,.05,.73,.05,cream)
    box(.46,4.82,-3,.91,.23,.04,signal)
  }
  if(world.kind==='river') {
    const x=world.local.water==='E'?3.9:-3.9
    box(x,-.31,2,.87,.4,2.6,slate)
    box(x,.09,2,.76,.18,2.39,cream)
    box(x,.27,2,.52,.53,1.1,0xd76247)
  }
  return {t,c,center:[0,1.25,0],scale:58}
}
