// The same light projection is used for scene receivers, depth and dirty regions.
const K=1.48,N=16,limit=96
function project(x,y,z){let f=.5/(K*(source[1]-y));return [.5+(x-source[0])*f,.5+(z-source[2])*f]}
let sweep=0,cached=null,stats={}
function invalidate(){cached=null;sweep=0;lastPose=-1}
function rect(l,b,r,t){
 return [max(0,floor(l*N-.04)),max(0,floor(b*N-.04)),min(N,Math.ceil(r*N+.04)),min(N,Math.ceil(t*N+.04))]
}
const merge=(a,b)=>a?[min(a[0],b[0]),min(a[1],b[1]),max(a[2],b[2]),max(a[3],b[3])]:b
function area(a){return a?(a[2]-a[0])*(a[3]-a[1]):0}
function schedule(){
 const now={door:gate,person:pose,body:extent.slice()}
 let change=null,checks=0,reason='Retain'
 if(method<2){reason=method===0?'Room only':'Linked';cached=null}
 else if(method===3||!cached){change=[0,0,N,N];reason=method==3?'Reference':'Cold start'}
 else if(!on){reason='Dormant'}
 else if(method===4){change=[0,sweep,N,min(N,sweep+6)];sweep=change[3]%N;reason="Sweep"}
 else{
 checks=2
 if(cached.door!==gate){
 // The trailing edge is clipped to the jamb, so only the swept strip can change.
 let a=project(-1.101+min(cached.door,gate)*2.202,.039,0),b=project(-1.101+max(cached.door,gate)*2.202,.039,2.666)
 change=rect(...a,...b);checks+=2
 }
 if(cached.person!==pose){change=merge(change,rect(...merge(cached.body,extent)))}
 if(change)reason='Repair'
 if(area(change)>limit){throw Error('Depth update ceiling exceeded '+area(change))}
 }
 if(change)cached=now
 stats={reason,checks,tiles:area(change),rect:change}
 return change
}
