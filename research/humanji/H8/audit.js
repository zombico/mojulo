function trace(A){
 let bones=[]
 function span(path,rr){
 for(let i=1;i<path.length;i++){
 let a=path[i-1],b=path[i],ra=rr[i-1],rb=rr[i],n=Math.max(1,Math.ceil(dist(a,b)/Math.max(1,(ra+rb)*.19)))
 for(let j=0;j<=n;j++){let t=j/n;bones.push([...mix(a,b,t),ra+(rb-ra)*t])}
 }}
 let a=A.shoulder,b=A.elbow
 span([a,mix(a,b,.18),mix(a,b,.73),b],[14*1.53,14,14*.87,14*1.38])
 span(A.radius,[12,9,14]);span(A.ulna,[15,10,9])
 return bones
}
function audit(A,step){
 let bones=trace(A),gap=Infinity,probes=0,where=null
 for(let [path,r] of [[A.artery.slice(2),5],[A.radial,3.7],[A.ulnar,3.7]]){
 for(let k=1;k<path.length;k++){
 let a=path[k-1],b=path[k],n=Math.max(1,Math.ceil(dist(a,b)/step))
 for(let j=0;j<=n;j++){let p=mix(a,b,j/n);probes++
 for(let [x,y,z,R] of bones){let v=Math.sqrt((x-p[0])**2+(y-p[1])**2+(z-p[2])**2)-r-R
 if(v<gap){gap=v;where=p}}}
 }}
 return {gap,where,probes}
}
// Exact segment-to-sphere minimum for the declared constant-radius vessel spans.
function exact(A){
 let bones=trace(A),gap=Infinity,where,hit
 for(let [path,r] of [[A.artery.slice(2),5],[A.radial,3.7],[A.ulnar,3.7]]){
 for(let i=1;i<path.length;i++){
 let a=path[i-1],b=path[i],[dx,dy,dz]=sub(b,a),l2=dx*dx+dy*dy+dz*dz
 for(let j=0;j<bones.length;j++){
 let q=bones[j],x=q[0]-a[0],y=q[1]-a[1],z=q[2]-a[2]
 let t=Math.max(0,Math.min(1,(x*dx+y*dy+z*dz)/l2))
 let v=Math.sqrt((x-t*dx)**2+(y-t*dy)**2+(z-t*dz)**2)-q[3]-r
 if(v<gap){gap=v;where=mix(a,b,t);hit=q}
 }}}
 return {gap,where,hit}
}
function explore(){
 let candidates=[]
 for(let offset=0;offset<=32;offset+=4)for(let follow=0;follow<=32;follow+=4){
 const values=[0,30,60,90,110].map(b=>audit(arm(-1,b,offset,follow),8).gap)
 candidates.push({offset,follow,values,score:Math.min(...values)})
 }
 let pick=candidates.slice().sort((a,b)=>b.score-a.score||a.offset+a.follow-(b.offset+b.follow))[0]
 const rows=candidates.map(({offset,follow,score,values})=>{
 let low=Infinity,worst,rest,errors=[]
 for(let b=0;b<=110;b++){
 let A=arm(-1,b,offset,follow),v=exact(A).gap
 if(b===0)rest=v
 if(v<low){low=v;worst=b}
 if(v<0)errors.push(b)
 }
 return {offset,follow,values,score,rest,low,worst,errors}
 })
 return {pick,rows}
}
