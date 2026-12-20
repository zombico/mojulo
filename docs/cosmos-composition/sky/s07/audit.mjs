import {writeFileSync} from 'node:fs'
const results=[]
for(let id of ['Original','Right','Merged']){
 const {build}=await import(id==='Merged'?'./merge.mjs':'./'+id+'/world.mjs'), w=build()
 const replay=JSON.stringify(w)===JSON.stringify(build())
 const ar=Math.atan2(38,273),pitch=Math.atan2(48,Math.hypot(38,273)),{cos,sin}=Math
 function proj([x,y,z]){
 x+=32;y-=63;z-=253
 const d=x*sin(ar)-z*cos(ar),f=470.5/Math.tan(Math.PI/10)/(d*cos(pitch)-y*sin(pitch))
 return [836+f*(x*cos(ar)+z*sin(ar)),470.5-f*(d*sin(pitch)+y*cos(pitch))]
 }
 const hits=[],support=new Set(),obs=new Set(),vertical=new Uint8Array(941),mask=new Uint8Array(1672),counts={}
 const edges=[[345,649,867],[370,630,884],[400,620,895],[430,620,898],[455,628,893]],masks=edges.map(()=>new Uint8Array(1672))
 let top=[0,Infinity],triangles=0
 function clip(p,k,s,a){
 let q=[]
 for(let i=0;i<p.length;i++){
 const x=p[i],y=p[(i+1)%p.length],u=s*(x[k]-a),v=s*(y[k]-a)
 if(u>=0)q.push(x)
 if((u>=0)!=(v>=0))q.push(x.map((r,j)=>r+(y[j]-r)*u/(u-v)))
 }return q}
 for(let f of w.forms){
 const v=f.xyz
 if(!v.every(Number.isFinite)||v.length%9)throw Error(f.id)
 counts[f.group]=(counts[f.group]||0)+v.length/9
 for(let i=0;i<v.length;i+=9){
 triangles++
 const p=[0,3,6].map(k=>v.slice(i+k,i+k+3))
 if(f.group==='beacon')for(let a of p.map(proj))if(a[1]<top[1])top=a
 if(f.group==='arch'){
 let q=p.map(proj)
 for(let [j,[row]] of edges.entries()){
 let h=clip(clip(q,1,1,row),1,-1,row+.01)
 if(h.length)masks[j].fill(1,Math.max(0,Math.floor(Math.min(...h.map(r=>r[0])))),Math.max(0,Math.ceil(Math.max(...h.map(r=>r[0])))))
 }
 let vv=clip(clip(q,0,1,758),0,-1,758.01)
 if(vv.length)vertical.fill(1,Math.max(0,Math.floor(Math.min(...vv.map(r=>r[1])))),Math.max(0,Math.ceil(Math.max(...vv.map(r=>r[1])))))
 q=clip(clip(q,1,1,400),1,-1,400.01)
 if(q.length)mask.fill(1,Math.max(0,Math.floor(Math.min(...q.map(r=>r[0])))),Math.max(0,Math.ceil(Math.max(...q.map(r=>r[0])))))
 }
 if(p.every(r=>r[1]<11.985)||p.every(r=>r[2]>1)||p.every(r=>r[2]<-1))continue
 let q=p
 for(let [k,l,h] of [[0,-71.999,71.999],[1,12.015,14.399],[2,-.999,.999]])q=clip(clip(q,k,1,l),k,-1,h)
 if(q.length){obs.add(f.id);hits.push(...q)}
 if(f.role==='walk')for(let j=0;j<5;j++){
 let z=(j-2)*.499
 q=clip(clip(clip(clip(p,2,1,z-1e-9),2,-1,z+1e-9),1,1,11.985),1,-1,12.015)
 if(!q.length)continue
 let x=q.map(r=>r[0])
 for(let k=Math.max(0,Math.ceil((Math.min(...x)+72)*8-1e-6));k<=Math.min(1152,(Math.max(...x)+72)*8+1e-6);k++)support.add(j*2000+k)
 }
 }}
 let ceiling=400;while(ceiling>0&&!vertical[ceiling])ceiling--;let left=758,right=758
 while(left>0&&!mask[left])left--
 while(right<1672&&!mask[right])right++
 const samples=edges.map(([row,l,r],j)=>{
 let a=758,b=a;while(a>0&&!masks[j][a])a--;while(b<1672&&!masks[j][b])b++
 return {row,source:[l,r],model:[a,b],error:[Math.abs(l-a),Math.abs(r-b)]}})
 const edgeError=samples.reduce((a,v)=>a+v.error[0]+v.error[1],0)/10
 const routeMatches=w.route.every(([x,y,z],i)=>Math.abs(y-12)<.015&&Math.abs(z)<.015&&(!i||x>w.route[i-1][0]&&x-w.route[i-1][0]<=1.001))&&Math.abs(w.route[0][0]+72)<.015&&Math.abs(w.route.at(-1)[0]-72)<.015
 const report={id,projectedAnchors:Object.fromEntries(Object.entries(w.anchors).map(([k,v])=>[k,proj(v).map(Math.round)])),obstructionExtent:hits.length?[Math.min,Math.max].map(fn=>[0,1,2].map(i=>fn(...hits.map(p=>p[i])))):null,samples,edgeError,routeMatches,replay,triangles,forms:w.forms.length,counts,anchors:w.anchors,locked:w.locked,stationCount:w.route.length,supported:support.size,probes:5765,obstructions:[...obs],roof:top.map(Math.round),opening:[left,right],ceiling,decisions:w.decisions}
 results.push(report);console.log(JSON.stringify({...report,samples:undefined,decisions:undefined}))
}
writeFileSync('evidence.json',JSON.stringify(results,null,2))
