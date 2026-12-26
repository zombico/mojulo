// Rill 1. A periodic mantle of equal-accounting cells. No DOM, clock or GPU.
// u wraps in turns. v increases from the drain toward the source.
// RGBA8 = cut, loose mineral, moisture, resistance. The first two are
// integer parcels. They are a budget in chart space, not physical mass in kg.
export function createRill({width=1024,height=192,seed=61}={}){
 if(!Number.isInteger(width)||width<32||width>4096||!Number.isInteger(height)||height<8||height>1024||!Number.isInteger(seed)||seed<0||seed>4294967295)throw RangeError('Rill dimensions or seed')
 const w=width,h=height,data=new Uint8Array(w*h*4)
 const wrap=x=>(x+w)%w
 let s,events,outflow,paths
 function random(){s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
 function reset(){
  s=seed;events=[];outflow=paths=0;data.fill(0)
  // Bedding bends around harder inclusions. No seam at the positive X axis.
  for(let x=0;x<w;x++){
   const a=2*Math.PI*x/w,b=4*Math.sin(5*a)+1.7*Math.sin(13*a)
   for(let y=0;y<h;y++){
    const v=y/h
    data[(y*w+x)*4+3]=Math.round(59+114*random()+33*Math.sin(31*v+b)+20*Math.sin(37*a+7*v))
   }
  }
 }
 function sample(u,v){
  if(!Number.isFinite(u)||!Number.isFinite(v))throw RangeError('Rill coordinates')
  const x=Math.min(w-1,Math.floor((u-Math.floor(u))*w)), y=Math.min(h-1,Math.floor(Math.max(0,v)*h))
  const i=(y*w+x)*4
  return {cut:data[i],mineral:data[i+1],moisture:data[i+2],resistance:data[i+3],relief:data[i+1]-data[i]}
 }
 function route(i){
  return .38*data[i+3]+.36*data[i+1]-.46*data[i]+random()*115
 }
 function pour(u,dose=1){
  if(!Number.isFinite(u)||!(dose>0&&dose<=16&&Number.isFinite(dose)))throw RangeError('Rill pour')
  u=(u-Math.floor(u))%1
  events.push([u,dose])
  // Dry down between showers. Wetness is an index, separate from rock.
  for(let i=2;i<data.length;i+=4)data[i]=Math.floor(.82*data[i])
  const count=Math.max(1,Math.round(112*dose*w/1024))
  paths+=count
  for(let k=0;k<count;k++){
   let x=wrap(Math.floor(w*(u+.005*(random()+random()+random()-1.5))))
   let load=0,force=.35+random()
   for(let y=Math.floor(h*.965);y>=0;y--){
    const row=y*w
    let j=x,cost=route((row+x)*4)
    for(let d=-1;d<=1;d+=2){
     const q=wrap(x+d),test=route((row+q)*4)+76
     if(test<cost){j=q;cost=test}
    }
    x=j
    const i=(row+x)*4,v=(y+.5)/h
    // A shelf at the moulding and the flat crown slow the flow.
    const shelf=Math.abs(v-.61)<.022||v>.81||v<.085
    const capacity=Math.floor((shelf?7:47)*force*(.92+.16*random()))
    if(load>capacity){
     const n=Math.min(255-data[i+1],Math.ceil(.57*(load-capacity)))
     data[i+1]+=n;load-=n
    }else{
     let n=Math.min(capacity-load,1+Math.floor((256-data[i+3])/33))
     const loose=Math.min(n,data[i+1])
     data[i+1]-=loose;load+=loose
     n=Math.min(n-loose,255-data[i])
     data[i]+=n;load+=n
    }
    data[i+2]=Math.min(255,data[i+2]+37)
    for(const d of [-1,1]){
     const index=(row+wrap(x+d))*4+2
     data[index]=Math.min(255,data[index]+8)
    }
   }
   outflow+=load
  }
 }
 function stats(){
  let cut=0,mineral=0,damp=0,changed=0
  for(let i=0;i<data.length;i+=4){
   cut+=data[i];mineral+=data[i+1];damp+=+(data[i+2]>0);changed+=+(data[i]+data[i+1]>0)
  }
  return {width,height,seed,events:events.length,paths,cut,mineral,outflow,balance:cut-mineral-outflow,damp,changed,bytes:data.byteLength}
 }
 function snapshot(){return {version:'rill/1',width,height,seed,events:events.map(e=>e.slice())}}
 function restore(state){
  if(state.version!=='rill/1'||state.width!==w||state.height!==h||state.seed!==seed||!Array.isArray(state.events)||
     !state.events.every(e=>Array.isArray(e)&&e.length===2&&Number.isFinite(e[0])&&e[0]>=0&&e[0]<1&&Number.isFinite(e[1])&&e[1]>0&&e[1]<=16))throw Error('Incompatible Rill history')
  reset()
  for(const [u,dose] of state.events)pour(u,dose)
 }
 reset()
 return {width:w,height:h,sample,stats,snapshot,restore,reset,pour,bytes:()=>data.slice()}
}

// One old season. Other objects can start bare, or provide their own events.
export function season(rill){
 rill.reset()
 for(let i=0;i<39;i++)rill.pour((i*.381966+.14)%1,.23+.46*(1+Math.sin(7*i)))
 for(const x of [.75,.33,.168,.29,.177,.254,.254,.204])rill.pour(x,1.5)
}
