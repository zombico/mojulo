import {addPickups} from './render/pickups.mjs'
import {residentScene} from './eyes.mjs'
// Explicitly illustrative geometry for regions without an authored mesh.
export async function scene(world,view,bellMesh) {
  if(view.camera)return addPickups(residentScene(world.recipe.blocks,view.camera,world.recipe.background,world.space.assist),world.recipe.ref,world.recipe.pickups,world.recipe.pickupScale)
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
  if(world.illustration)return coast(world,view,t,c,box,person)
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

// A local landmark on the illustrative map. The selected exit still has a
// semaphore. Its colour is independent of the resident's visibility.
function coast(world,view,t,c,box,person) {
  const {landmark,fog}=world.illustration
  const tau=Math.PI*2, dark=0x223645, wood=0x94503b, brass=0xf1a445, cream=0xffedd1
  const red=0xe34530, lamp=0x1ffdf87, stone=0x435568
  const point=(x,y,z,r,a)=>[x+r*Math.cos(a),y,z+r*Math.sin(a)]
  function face(a,b,d,color){t.push(...a,...b,...d);c.push(color)}
  function beam(a,b,r,color){
    const [dx,dy,dz]=b.map((x,i)=>x-a[i])
    const len=Math.hypot(dx,dy,dz),flat=Math.hypot(dx,dz)
    const u=flat?[dz/flat,0,-dx/flat]:[1,0,0]
    const v=[dy*u[2]/len,(dz*u[0]-dx*u[2])/len,-dy*u[0]/len]
    const end=(p,i)=>p.map((x,j)=>x+r*(i&1?u[j]:-u[j])+r*(i&2?v[j]:-v[j]))
    for(const [i,j] of [[0,1],[1,3],[3,2],[2,0]]){
      face(end(a,i),end(a,j),end(b,j),color)
      face(end(a,i),end(b,j),end(b,i),color)
    }
    for(const p of [a,b]){
      face(end(p,0),end(p,1),end(p,3),color)
      face(end(p,0),end(p,2),end(p,3),color)
    }
  }
  // Each tier is a height, a radius, and the finish of the band below it.
  function lathe(x,z,tiers,sides=16){
    for(let k=1;k<tiers.length;k++){
      const [y,r]=tiers[k-1],[h,s,color]=tiers[k]
      for(let i=0;i<sides;i++){
        const a=tau*i/sides,b=tau*(i+1)/sides
        const p=point(x,y,z,r,a),q=point(x,y,z,r,b)
        const m=point(x,h,z,s,a),n=point(x,h,z,s,b)
        if(r)face(p,q,n,color)
        if(s)face(p,m,n,color)
      }
    }
  }
  function rock(x,z,r,h,i){
    const palette=[0x536372,0x455669,0x374c5d,0x626f7b]
    const p=[x-r*.26,h,z+r*.11]
    for(let j=0;j<6;j++){
      const edge=(k,y,size)=>point(x,y,z,size*(.92+.13*Math.sin(i+7*(k%6))),k*tau/6+i)
      const a=edge(j,-.36,r),b=edge(j+1,-.36,r),m=edge(j,h*.68,r*.71),n=edge(j+1,h*.68,r*.71)
      face(a,b,m,palette[i%4]);face(m,n,b,palette[i%4])
      face(m,p,n,i%4===0?0x69887b:0x89999b)
    }
  }
  const reef=landmark==='reef',cliff=landmark==='lighthouse',port=landmark==='quay'
  const planks=[0xb17550,0xd39861,0xc28656]
  function bollard(x,z){
    box(x,-.36,z,.18,1.17,.18,dark)
    box(x,.79,z,.22,.09,.22,brass)
  }
  if(port){
    // The warehouse backs onto a long freight wharf with a hoist and a sloop.
    box(-.4,-.37,-.5,10.9,.62,5.5,stone)
    for(let i=0;i<44;i++)box(-5.75+i*.25,.24,-.5,.24,.2,5.52,planks[i%3])
    for(let i=0;i<8;i++)bollard(-5.7+i*1.5,2.25)
    for(const x of [-4.92,-4.07,-3.22]){
      for(let j=0;j<(x===-4.07?2:1);j++){
        box(x,.44+j*.83,.5,.81,.8,.81,wood)
        for(const dx of [-.31,.31])box(x+dx,.44+j*.83,.5,.06,.81,.84,brass)
        beam([x-.33,.5+j*.83,.92],[x+.33,1.16+j*.83,.92],.042,brass)
      }
    }
    box(3.85,.44,-1.2,.33,4.31,.33,dark)
    beam([3.85,1.9,-1.2],[6.4,4.5,-1.2],.14,brass)
    beam([3.85,4.55,-1.2],[6.4,4.5,-1.2],.039,dark)
    beam([6.4,4.5,-1.2],[6.4,1.32,-1.2],.021,dark)
    box(6.4,1.12,-1.2,.28,.36,.28,brass)
    box(-2.7,-.26,3.65,3.8,.64,1.16,red)
    box(-2.7,.37,3.65,3.92,.11,1.25,cream)
    box(-2.7,.46,3.65,3.54,.035,1.01,wood)
    box(-3.64,.46,3.65,.085,3.47,.085,dark)
    face([-3.56,3.76,3.65],[-3.56,.84,3.65],[-1.05,.84,3.65],0x1fff5d9)
    face([-3.75,3.34,3.65],[-4.55,.91,3.65],[-3.75,.91,3.65],red)
  }else if(cliff){
    // The sea stairs climb west from the end of a narrow jetty.
    for(let i=0;i<28;i++){
      const a=i*2.4,r=1.87+i%6*.47
      const x=-2+r*Math.cos(a),z=-.6+r*.79*Math.sin(a)
      if(x>-.6&&z>-.4)continue
      rock(x,z,.89+.43*Math.sin(i)**2,2.55-r*.46,i)
    }
    lathe(-2,-.7,[[-.3,2.72],[1.42,2.14,stone],[1.62,2.07,0x526451],[1.62,0,0x83a357]],12)
    for(const [x,z,h] of [[-3.6,.04,1.96],[-3.47,-1,2.74],[-2.73,-2,2.32],[-.54,-1.65,1.86]]){
      box(x,1.52,z,.15,.67,.15,wood)
      for(let i=0;i<3;i++){
        const y=1.94+i*h*.22
        lathe(x,z,[[y,.61-i*.105],[y+h*.42,0,0x206354+i*0x091009]],8)
      }
    }
    for(let j=0;j<8;j++)box(1.28-j*.27,0,.67,.28,.57+j*.15,1.13,j%2?0xb5aa94:0x9c9384)
    for(let i=0;i<20;i++)box(2.42,.22,.24*i,2.12,.22,.23,planks[i%3])
    for(const x of [1.41,3.44])for(const z of [0,2.1,4.54])bollard(x,z)
  }else{
    // Low, broken basalt and coral around a circular landing.
    for(let i=0;i<39;i++){
      const a=i*2.4,r=2.4+(i%7)*.49,x=r*Math.cos(a),z=r*.66*Math.sin(a)-.85
      if(z>.3 && Math.abs(x)<3.4)continue
      rock(x,z,.42+.5*Math.sin(17*i)**2,.19+(reef?1.02:.55)*Math.cos(9*i)**2,i)
      for(let k=0;k<3;k++)
        box(x+.41*Math.sin(k+i),-.19,z+.49+k*.081,.45+.36*Math.sin(i+k),.02,.035,0x1c3f6e7)
    }
    if(reef)for(const [x,z] of [[-4.3,1.2],[4.4,1.24],[5.36,-.7],[-3.7,2.02],[3.84,2.27]]){
      for(const s of [-1,1]){
        const branch=[x+s*.29,.25,z]
        beam([x,-.28,z],branch,.09,0xeb5441)
        beam(branch,[x+s*.34,.96,z],.07,0xff7953)
        beam(branch,[x+s*.58,.6,z],.062,0xff8f67)
        beam([x+s*.58,.6,z],[x+s*.58,.83,z],.057,0xff9564)
      }
    }
    lathe(0,-1.12,[[-.32,2.55],[.34,2.27,stone],[.44,2.31,0x849393],[.44,0,0x989785]],14)
    for(let i=0;i<25;i++)box(-3+i*.25,.22,1.85,.24,.22,2.45,planks[i%3])
    for(const x of [-3,-1.5,0,1.5,3]){
      bollard(x,3)
      if(x<3)for(let i=0;i<6;i++){
        const knot=n=>[x+n*.25,.72-.19*Math.sin(n*Math.PI/6),3]
        beam(knot(i),knot(i+1),.018,cream)
      }
    }
  }
  function onPier(x,z,color,who){
    for(let i=0;i<10;i++){
      const end=j=>[x+.08+.31*Math.cos(j*tau/10),.445,z+.04+.17*Math.sin(j*tau/10)]
      face([x,.445,z],end(i),end(i+1),0x794836)
    }
    person(x,.45,z,color,who)
  }
  onPier(cliff?2.23:.12,cliff?3.49:1.81,0xffb226,world.resident)
  world.nearby.slice(0,6).forEach((who,i)=>onPier(cliff?(i%2?2.82:1.92):-2.25+i*.75,cliff ? 1.24+.67*Math.floor(i/2) : 1.42,0x63cdd1,who))
  if(view.exit){
    const x=cliff?3.38:2.69,z=cliff ? .12 : 1.54
    const signal=view.exit.blocked?0x1ff5036:0x148ffb8
    box(x,.44,z,.15,1.42,.15,dark)
    box(x,1.84,z,.46,.12,.46,brass)
    box(x,1.96,z,.32,.44,.32,signal)
    box(x,2.4,z,.48,.1,.48,dark)
    box(x-.51,1.6,z,.96,.16,.16,signal)
  }
  const z=-1.16
  if(cliff){
    const first=t.length
    lathe(0,z,[[.44,1.3],[.76,1.27,stone],[.84,1.16,dark],[1.9,1.07,cream],
      [2.64,1,red],[3.53,.93,cream],[4.25,.86,red],[5,.81,cream],[5.2,1.1,dark],
      [5.31,1.13,brass],[5.31,.68,dark],[5.48,.66,dark],[6.22,.65,lamp],
      [6.28,.87,dark],[6.78,.13,red],[6.84,0,brass]],20)
    for(let i=0;i<12;i++){
      const a=i*tau/12,b=(i+1)*tau/12
      beam(point(0,5.3,z,1.05,a),point(0,5.76,z,1.05,a),.022,dark)
      beam(point(0,5.76,z,1.05,a),point(0,5.76,z,1.05,b),.022,dark)
      beam(point(0,5.45,z,.66,a),point(0,6.26,z,.66,a),.032,dark)
    }
    for(let i=0;i<4;i++){
      const a=tau*i/4
      for(const y of [1.16,2.96,4.51]){
        const [x,,u]=point(0,y,z,1.25-y*.086,a)
        box(x,y,u,.29,.42,.12,dark,Math.PI/2-a)
        box(x,y+.05,u,.18,.31,.14,lamp,Math.PI/2-a)
      }
    }
    box(0,6.81,z,.04,.58,.04,dark)
    face([0,7.37,z],[0,7.04,z],[.94,7.21,z],red)
    for(let i=first;i<t.length;i+=3){
      t[i]-=2
      t[i+1]=1.62+(t[i+1]-.44)*.81
      t[i+2]+=.46
    }
  }else if(reef){
    for(const x of [-1.66,1.66]){
      for(const d of [-.76,.76])beam([x,.44,z+d],[x,4.48,z],.145,wood)
      box(x,.44,z,.52,.32,1.98,stone)
      box(x,4.24,z,.45,.2,.54,brass)
      beam([x,3.33,z],[x*.45,4.49,z],.109,dark)
    }
    box(0,4.47,z,4.44,.32,.44,wood)
    box(0,4.79,z,4.72,.17,.6,dark)
    // Crown, shoulder, flared skirt and freely hanging clapper.
    lathe(0,z,[[.82,0],[.93,.19,brass],[1.17,.18,0xb35e1e],[1.24,.08,dark],[1.54,.08,dark],
      [1.45,1.27,0x75330f],[1.56,1.29,0xffce55],[1.66,1.22,brass],[1.7,1.13,0x9c4e20],
      [2.03,.97,brass],[2.12,.91,0xffdd78],[2.19,.89,0x9c4e20],[2.98,.77,brass],
      [3.39,.69,0xfac35e],[3.52,.69,0x8c4918],[3.61,.76,0xffda72],[3.78,.49,brass],
      [3.86,.22,0xffda72],[4.1,.18,dark]],24)
    for(let i=0;i<12;i++){
      const link=a=>[.34*Math.cos(a),4.15+.34*Math.sin(a),z]
      beam(link(i*tau/12),link((i+1)*tau/12),.062,brass)
    }
  }else if(landmark==='windmill'){
    lathe(0,z,[[.44,1.4],[4.23,.97,cream],[4.28,1.18,dark],[5.31,0,red]])
    for(let i=0;i<4;i++){
      const a=i*tau/4+.51
      const sail=(r,w)=>[r*Math.cos(a)-w*Math.sin(a),3.75+r*Math.sin(a)+w*Math.cos(a),.26]
      beam(sail(0,0),sail(3,0),.062,wood)
      face(sail(.78,0),sail(3,0),sail(3,.52),cream)
      face(sail(.78,0),sail(.78,.33),sail(3,.52),cream)
    }
  }else{
    box(0,.44,z,3.8,1.85,2.72,wood)
    for(let i=0;i<9;i++)box(0,2.29+i*.15,z,4.25,.16,3.32-.34*i,red)
    for(const x of [-1.26,1.26])box(x,1.2,.22,.52,.62,.14,lamp)
    box(0,.44,.22,1.08,1.49,.19,dark)
    box(1.25,3,z,.35,1.21,.39,stone)
    for(let i=0;i<3;i++)box(1.28+i*.34,.44,1.74,.54,.54,.54,i===1?wood:brass)
  }
  return {t,c,center:[0,2.32,0],scale:55,coast:{fog,offset:cliff?337:port?708:0}}
}
