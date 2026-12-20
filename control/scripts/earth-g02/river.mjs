import fs from 'node:fs';
import assert from 'node:assert/strict';
import {collect} from './surface.mjs';
import {blockMatter,resolveMatter} from './core/rupa/matter.js';
import {prepareRetention,mountRetention} from './core/rupa/retention.js';
// Use the standalone kernel as in the water field export. No other graph imports needed.
const kernel=fs.readFileSync('core/rupa/fluid.js','utf8').match(/export (function advanceLiquid[\s\S]*?\n})/)[1];
const advance=new Function('return '+kernel)();
const {points,buf,stats,banks}=collect(),water=resolveMatter('water');
const sensitivity=process.argv[2],pad=sensitivity==="buffer"?8:0,offset=sensitivity?.startsWith("shift")?.5:0;
const nx=42,ny=73+2*pad,n=nx*ny,x0=-11,z0=-4-pad,dt=.04,T=120;
const zeros=(l=n)=>new Float64Array(l);
const face=points.map((a,i)=>({...a,i})).filter(a=>a.kind==='face');
const left=[],right=[],wet=[],ends=[],stations=[];
for(let j=0;j<ny;j++){
 const z=j+z0,row=banks.slice((z+12)*100,(z+12)*100+20).map(p=>({p}));
 const b=row.findIndex(a=>a.p[1]<=0),u=row[b-1].p,v=row[b].p;
 left.push(Math.ceil(u[0]-offset+(v[0]-u[0])*u[1]/(u[1]-v[1])));
 // Median river-side east wall around the original waterline.
 let xs=[];
 for(let i=0;i<stats.walls*21;i+=7)if(buf[i]>9&&Math.abs(buf[i+2]-z)<.5&&Math.abs(buf[i+1])<.3)xs.push(buf[i]);
 assert(xs.length);xs.sort((a,b)=>a-b);right.push(Math.floor(xs[xs.length>>1]-offset));
 assert(left[j]>x0&&right[j]<x0+nx-1);
 for(let x=left[j];x<=right[j];x++){
   const k=j*nx+x-x0;wet.push(k);if(!j||j===ny-1)ends.push(k);
 }
 stations.push(j*nx+left[j]-x0);
}
const area=zeros(face.length);
// Lump each incident triangle's projected yz area equally to its vertices.
// Include the join to the shelf and unchanged neighbours outside the study.
const ids=new Map(face.map((a,i)=>[a.p.map(Math.fround).join(),i]));
for(let i=stats.walls*21;i<(stats.walls+stats.ledge)*21;i+=21){
 const A=Math.abs((buf[i+8]-buf[i+1])*(buf[i+16]-buf[i+2])-(buf[i+15]-buf[i+1])*(buf[i+9]-buf[i+2]))/6;
 for(let j of [i,i+7,i+14]){
   const id=ids.get(buf.subarray(j,j+3).join());if(id!==undefined)area[id]+=A;
 }
}
assert(area.every(a=>a>0));
const sum=a=>a.reduce((s,v)=>s+v,0),peak=a=>Math.max(...a);
const map=face.map(a=>stations[Math.round(a.p[2]-z0)]);
const fields={},beds={},trials={},snap={};
function run(name,{head=1,still=false,work=true,matter='sandstone',fall=.05,seconds=dt}={}){
 const m=blockMatter({min:[0,0,0],max:[1,1,1]},matter),rock=resolveMatter(matter);
 const h=zeros().fill(12),d=zeros(),q=zeros(4*n),vel=zeros(),load=zeros(),inc=zeros(),deposit=zeros();
 const before=zeros();
 const grid={nx,ny,cell:1,h,fluid:{d,q}};
 for(const k of wet){h[k]=-2;d[k]=2}
 const N=face.length,film=zeros(N),store=mountRetention({nx:N,ny:1,cell:1,retention:prepareRetention({strips:[{matter,capacity:.001}],uptake:.00025,evaporation:.000125},1)},film);
 const B=face.map(a=>m.frac+.008*m.cohesion/(1+3*Math.min(1,Math.max(a.f.bed,a.f.crack))));
 const W=zeros(N),loss=zeros(N),contact=zeros(N),first=zeros(N),trace=[],frames=[];
 let exported=0,eroded=0,budget=0,maxV=0,maxStage=0,err=0;
 const original=sum(d);
 for(let step=1;step<=Math.round(T/seconds);step++){
   const time=step*seconds,pulse=Math.max(0,Math.min(1,time/15,(80-time)/20));
   for(const k of (still?wet:ends)){
     const target=still?1.6*pulse:(1.6+head*(k<nx?-1:1))*pulse;
     const delta=target-h[k]-d[k];budget+=delta;
     if(delta<0){const v=load[k]*(-delta)/d[k];exported+=v;load[k]-=v}
     d[k]+=delta;
   }
   before.set(d);
   if(!still)assert.equal(advance(grid,water,seconds,seconds).steps,1);
   inc.fill(0);
   for(const k of wet){
     const a=k*4;
     const vx=(q[a]-q[a+1]+q[a-4]-q[a+5])*.5;
     const vz=(q[a+2]-q[a+3]+(k>=nx?q[a-4*nx+2]:0)-(k<n-nx?q[a+4*nx+3]:0))*.5;
     vel[k]=Math.hypot(vx,vz)/d[k];maxV=Math.max(maxV,vel[k]);maxStage=Math.max(maxStage,d[k]+h[k]);
     const out=q[a]+q[a+1]+q[a+2]+q[a+3],f=load[k]*seconds/before[k];
     inc[k]-=f*out;
     if(q[a])inc[k+1]+=f*q[a];if(q[a+1])inc[k-1]+=f*q[a+1];
     if(q[a+2])inc[k+nx]+=f*q[a+2];if(q[a+3])inc[k-nx]+=f*q[a+3];
   }
   for(let i=0;i<N;i++){
     const k=map[i],y=face[i].p[1];
     film[i]=y<=h[k]+d[k]&&y>=h[k]?seconds*.00025:0;
   }
   store.step(seconds);
   for(let i=0;i<N;i++){
     const k=map[i],y=face[i].p[1];
     if(y>h[k]+d[k]||y<h[k])continue;
     contact[i]+=seconds;
     if(!work)continue;
     W[i]+=.005*water.density*vel[k]**3*seconds*store.held[i]/.001;
     const next=Math.max(0,W[i]-B[i])/rock.toughness;
     if(next>loss[i]){
       if(!first[i])first[i]=step;
       const volume=area[i]*(next-loss[i]);
       loss[i]=next;inc[k]+=volume;eroded+=volume;
     }
   }
   for(const k of wet){
     load[k]+=inc[k];
     const settle=load[k]*(1-Math.exp(-seconds*fall/(d[k]*(1+vel[k]**2))));
     deposit[k]+=settle;load[k]-=settle;h[k]=-2+deposit[k];
     assert(load[k]>=-1e-12&&d[k]>0);
   }
   if(step%Math.round(2/seconds)===0){
     const settled=sum(deposit),moving=sum(load);
     err=Math.max(err,Math.abs(eroded-exported-settled-moving));
     trace.push({time,eroded,settled,moving,exported,waterError:sum(d)-original-budget});
     if(name==='flood')frames.push({time,stage:stations.map(k=>d[k]+h[k]),speed:stations.map(k=>vel[k]),loss:Array.from(loss),deposit:Array.from(deposit),load:Array.from(load)});
   }
 }
 let fresh=0,largest=0,location=null,sections=new Set(),above=0;
 for(let i=0;i<N;i++){
   const a=face[i];if(a.p[1]>0&&loss[i])above++;
   if(a.j===1)continue;
   const dx=face[i-1].p[0]-a.p[0],after=dx+loss[i]-loss[i-1];
   if(dx<=0&&after>1e-9){fresh++;sections.add(a.p[2]);if(after>largest){largest=after;location=a.p}}
 }
 assert(err<1e-8&&trace.every(t=>Math.abs(t.waterError)<1e-7));
 const result={...trace.at(-1),err,peakLoss:peak(loss),peakBed:peak(deposit),changed:loss.filter(Boolean).length,above,fresh,sections:sections.size,largest,location,maxV,maxStage};
 console.log(name,JSON.stringify(result));trials[name]={head,still,work,matter,fall,seconds,result,trace};
 if(sensitivity){
   fs.writeFileSync('records/'+sensitivity+'.json',JSON.stringify({result,offset,pad,left,right,loss:Array.from(loss),trace}));
   return;
 }
 if(name==='fine')return;
 const values=fields[name]=new Array(points.length).fill(0);
 face.forEach((a,i)=>values[a.i]=loss[i]);
 beds[name]=Array.from(deposit);
 if(frames.length)snap.frames=frames;
 fs.writeFileSync('records/'+name+'.json',JSON.stringify({B,W,first,contact,held:store.held,loss,deposit,load},(_,v)=>ArrayBuffer.isView(v)?Array.from(v):v));
}
if(sensitivity){run(sensitivity,{head:sensitivity==="shiftReverse"?-1:1+pad/36})}else{
run('still',{still:true});run('passive',{work:false});run('flood');run('reverse',{head:-1});run('strong',{matter:'stone'});run('suspended',{fall:0});run('fine',{seconds:.02});
assert.equal(trials.still.result.eroded+trials.passive.result.eroded+trials.suspended.result.settled,0);
assert(trials.flood.result.eroded>0&&trials.strong.result.eroded<trials.flood.result.eroded);
for(const [key,val] of Object.entries({fields,beds,summary:{trials,nx,ny,x0,z0,left,right,stations},face:face.map(({p,i,j},k)=>({p,i,j,area:area[k],cell:map[k]})),snap}))fs.writeFileSync('records/'+key+'.json',JSON.stringify(val));
}
