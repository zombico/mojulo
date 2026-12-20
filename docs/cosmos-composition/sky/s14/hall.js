const round=n=>+n.toFixed(8),A17='ochre/04/rack/tier-3/crate-1/top'
const oldHouse=physical()
function stairPlan(rise,profile=RULE){
 const n=Math.ceil(rise/profile.maxRise-1e-9),run=round(n*profile.minGoing),landing=(6-run)/2-.12
 const width=Math.max(1,profile.stairWidth)
 if(landing+1e-8<width||width>1)throw Error('Stair requires a different layout. Clear landing '+landing.toFixed(3)+' m.')
 return {n,rise,run,landing,width,h:rise/n,d:profile.minGoing,start:81+run/2,end:81-run/2,x:110.05}
}
const stair=stairPlan(3),levels=[3.4,6.4],well=[109.45,stair.end,1.2,stair.run]
const inventory=()=>{
 let groups=new Map()
 for(let f of oldHouse.patches){
  const id=f.id.match(/^ochre\/04\/(?:rack\/tier-\d\/crate-\d|bench\/worktop\/tray-\d)/)?.[0]
  if(!id)continue
  if(!groups.has(id))groups.set(id,{id,crate:id.includes('/crate-'),faces:[]})
  groups.get(id).faces.push(f)
 }
 for(let a of groups.values()){
  const points=a.faces.flatMap(f=>f.corners)
  const limits=[0,1,2].map(i=>[Math.min(...points.map(p=>p[i])),Math.max(...points.map(p=>p[i]))])
  a.center=limits.map(([l,h],i)=>round(i===1?l:(l+h)/2));a.width=round(limits[0][1]-limits[0][0]);a.depth=round(limits[2][1]-limits[2][0])
 }
 return [...groups.values()].sort((a,b)=>Number(b.id+'/top'===A17)-Number(a.id+'/top'===A17)||a.id.localeCompare(b.id))
}
const cargo=inventory()
function layout(capacity=6){
 if(!Number.isInteger(capacity)||capacity<0||capacity>12)throw Error('Invalid capacity')
 let patches=[],objects=[],solids=[],assignments=[],slots=[],palettes={},meta={},floors=[]
 const idPrefix='ochre/04/exchange/'
 const sides=[['top',[0,1,0],[1,0,0],[0,0,-1]],['bottom',[0,-1,0],[1,0,0],[0,0,1]],['west',[-1,0,0],[0,0,1],[0,1,0]],['east',[1,0,0],[0,0,-1],[0,1,0]],['north',[0,0,-1],[-1,0,0],[0,1,0]],['south',[0,0,1],[1,0,0],[0,1,0]]]
 function register(f,group,color,name,category){
  patches.push(f);palettes[f.id]=color;meta[f.id]={group,name,category}
 }
 function block(id,group,col,x,y,z,w,h,d,cat='frame',rot=0,rx=0){
  const path=idPrefix+id
  let m=new T.Matrix4().compose(V(x,y+h/2,z),new T.Quaternion().setFromEuler(new T.Euler(rx,0,rot)),V(w,h,d))
  for(let [side,c,a,b] of sides){
   let corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>V(...c.map((q,k)=>(q+a[k]*i+b[k]*j)*.5)).applyMatrix4(m).toArray().map(round))
   const origin=corners[0],u=corners[1].map((q,i)=>round(q-origin[i])),v=corners[3].map((q,i)=>round(q-origin[i]))
   const n=V().crossVectors(V(...u),V(...v)),areaM2=round(n.length()),outward=n.normalize().toArray().map(round)
   const key=path+'/'+side
   register({id:key,parentClaim:path,substrate:path,kind:'solidBoundary',role:['deck','support','step','cover'].includes(cat)?'receiver':'occluder',materialRef:cat,origin,u,v,corners,outward,areaM2,stateKey:id.startsWith('rack/')?key+'@'+capacity:key,storageChargeM2:cat==='support'&&side==='top'?areaM2:0},group,col,id,cat)
  }
  return path
 }
 const occupy=(level,name,x,z,w,d)=>solids.push({level,name,x:round(x-w/2),z:round(z-d/2),w,d})
 function deck(i,n,x,z,w,d){
  floors.push({level:i,x,z,w,d})
  block('floor/'+n,i,clay,x+w/2,levels[i]-.215,z+d/2,w,.215,d,'deck')
 }
 const plate=[109,78,8,6]
 for(let [level,holes] of [[],[{id:'stair',rect:well}]].entries()){
  floorPlate(plate,holes).panels.forEach((r,j)=>deck(level,level?['head','foot','outer','gallery'][j]:'quay',...r))
 }
 // Three arched bays, square piers and limewashed courses.
 for(let side of [-1,1]){
  let z=81+side*2.84
  for(let x of [109.16,111.55,114.45,116.84]){
   const name='portico/'+side+'/'+x
   occupy(0,name,x,z,.32,.32)
   block(name+'/pier',0,mid,x,base,z,.26,2.785,.26)
   for(let y of [0,1.93,2.05])block(name+'/band/'+y,0,edge,x,base+y,z,.32,y?.11:.29,.32)
  }
  for(let [k,x,r] of [[0,110.355,1.05],[1,113,1.30],[2,115.645,1.05]]){
   // A shallow segmented arch under the deck edge.
   for(let i=0;i<18;i++){
    const pt=t=>[x+r*cos(t),5.56+(k===1?.055:0)+(k===1?.48:.51)*sin(t)]
    const [u,v]=pt(i*PI/18),[l,h]=pt((i+1)*PI/18)
    block('arch/'+side+'/'+k+'/'+i,0,i%3?clay:edge,(u+l)/2,(v+h)/2-.08,z,hypot(l-u,h-v)+.012,.16,.30,'frame',Math.atan2(h-v,l-u))
   }
  }
 }
 for(let i=0;i<stair.n;i++){
  let z=stair.start-(i+.5)*stair.d
  block('stair/tread-'+i,'stair',i%2?mid:clay,stair.x,base,z,1.2,(i+1)*stair.h,stair.d,'step')
  block('stair/nosing-'+i,'stair',edge,stair.x,base+(i+1)*stair.h-.034,z+stair.d/2-.02,1.2,.034,.04)
 }
 for(let x of [109.50,110.60]){
  for(let i=0;i<=15;i++){
   block('stair/post/'+x+'/'+i,'stair',dark,x,base+i*stair.h,stair.start-i*stair.d,.064,1.07,.064)
  }
  block('stair/rail/'+x,'stair',roof,x,base+2.54,81,.09,.10,hypot(3,stair.run),'frame',0,Math.atan2(3,stair.run))
  block('stair/guard/'+x,1,mid,x,6.4,81,.1,.98,stair.run)
  block('stair/cap/'+x,1,edge,x,7.38,81,.12,.09,stair.run)
 }
 block('stair/foot-guard',1,mid,110.05,6.4,stair.start,1.20,1.02,.10)
 for(let s of [-1,1]){
  let z=81+2.94*s,x=113+3.94*s
  for(let y of [6.4,7.37]){
   block('gallery/railZ/'+s+'/'+y,1,mid,113,y,z,8,.12,.12)
   block('gallery/railX/'+s+'/'+y,1,mid,x,y,81,.12,.12,5.76)
  }
  for(let i=-14;i<=14;i++)block('gallery/slatZ/'+s+'/'+i,1,dark,113+i*.27,6.52,z,.049,.85,.054)
  for(let i=-10;i<=10;i++)block('gallery/slatX/'+s+'/'+i,1,dark,x,6.52,81+i*.27,.054,.85,.049)
  for(let zz of [78.1,81,83.9]){
   block('canopy/post/'+s+'/'+zz,1,mid,113+3.9*s,6.4,zz,.19,2.86,.19)
   occupy(1,'mast',113+3.9*s,zz,.19,.19)
   block('canopy/knee/'+s+'/'+zz,2,dark,113+3.51*s,8.69,zz,1.04,.12,.12,'frame',s*Math.PI/4)
   block('canopy/beam/'+s+'/'+zz,2,dark,113+s*2,9.63,zz,4.12,.14,.12,'frame',-s*Math.atan(.31))
  }
  block('canopy/eave/'+s,2,dark,113+3.9*s,9.09,81,.19,.18,6)
  for(let k=0;k<24;k++)block('canopy/tile/'+s+'/'+k,2,k%4===0?'#b8724e':'#cd835b',113+s*2,9.82,78.125+.25*k,hypot(4,1.24),.12,.25,'cover',-s*Math.atan(.31))
 }
 block('canopy/ridge',2,mid,113,10.48,81,.21,.12,6)
 // Place support modules before assigning any cargo.
 function rack(level,count){
  if(!count)return
  let y=levels[level],n=Math.min(count,6),len=.80*n+.10
  let x=116.05
  occupy(level,'rack',x,81,.92,len)
  for(let s of [-1,1])for(let e of [-1,1]){
   block('rack/'+level+'/leg/'+s+'/'+e,level,dark,x+s*.39,y,81+e*(len/2-.11),.06,.16,.06)
   if(count>6)block('rack/'+level+'/post/'+s+'/'+e,level,dark,x+s*.39,y+.24,81+e*(len/2-.11),.06,.77,.06)
  }
  for(let j=0;j<count;j+=6){
   let top=y+.24+j/6*.85
   let parent=block('rack/'+level+'/board/'+j,level,mid,x,top-.08,81,.84,.08,len-.12,'support')
   for(let i=0;i<Math.min(6,count-j);i++)slots.push({level,kind:'crate',parent,center:[x,top,81+(i-(n-1)/2)*.80],extent:[.78,.78],stand:[115,81+(i-(n-1)/2)*.80]})
  }
 }
 rack(0,capacity);rack(1,12-capacity)
 occupy(1,'pack table',112.25,81,.80,3.32)
 for(let s of [-1,1])for(let e of [-1,1])block('table/leg/'+s+'/'+e,1,dark,112.25+s*.33,6.4,81+1.55*e,.10,.85,.10)
 let parent=block('table/top',1,edge,112.25,7.25,81,.80,.09,3.32,'support')
 for(let i=0;i<4;i++)slots.push({level:1,kind:'tray',parent,center:[112.25,7.34,79.8+i*.8],extent:[.7,.7],stand:[113.3,79.8+i*.8]})
 for(let level of [0,1]){
  const claims=solids.filter(q=>q.level===level).map((r,i)=>({id:r.name+i,rect:[r.x,r.z,r.w,r.d]}))
  claims.push({id:'stair',rect:well})
  if(!level)claims.push({id:'crossing',rect:[112,78,2,6]})
  checkClaims(plate,claims)
 }
 const waiting=slots.slice().sort((a,b)=>a.level-b.level||b.center[1]-a.center[1])
 for(let item of cargo){
  const kind=item.crate?'crate':'tray'
  let pick=waiting.findIndex(q=>q.kind===kind&&q.extent[0]>=item.width&&q.extent[1]>=item.depth)
  if(pick<0)throw Error('No compatible support for '+item.id)
  let slot=waiting.splice(pick,1)[0],delta=slot.center.map((v,i)=>round(v-item.center[i]))
  let move=a=>a.map((n,i)=>round(n+delta[i]))
  assignments.push({id:item.id,kind,from:item.center,to:slot.center.map(round),delta,support:slot.parent+'/top',level:slot.level,stand:slot.stand.map(round),areaM2:round(item.width*item.depth)})
  for(let f of item.faces){
   let c=item.crate?(item.id+'/top'===A17?'#b0522a':f.id.endsWith('top')?'#d09b67':'#a5704c'):f.materialRef==='fruit'?'#cc763a':mid
   register({...f,origin:move(f.origin),corners:f.corners.map(move),parentClaim:slot.parent},slot.level,c,item.id,'cargo')
  }
 }
 for(let p of oldHouse.patches.filter(f=>['ochre/04/quay/top','ochre/04/street/top'].includes(f.id)))register(p,'outside',clay,'control','deck')
 const model={schema:'sky.physical/1',physicalRevision:'ochre/04/arcade/'+capacity,frame:oldHouse.frame,patches,assignments,floors,reservations:solids,stairs:stair,protectedCrossing:[112,78,2,6],scope:'Two-level hall and adjacent controls. Inventory retains S12 state keys.'}
 return {model,palettes,meta,capacity}
}
