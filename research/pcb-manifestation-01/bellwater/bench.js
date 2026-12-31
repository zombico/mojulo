const fs=require('node:fs'), assert=require('node:assert/strict');
function same(a,b){return Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength))}
function repaint(w,shift){
 const p=w.plan,k=p.middle,idx=k*2,next=placement(p,shift,p);
 const part=manifest(p.span,shift,next);
 const field=w.field,lights=next.lights;
 for(let i=0;i<field.length;i++)field[i]&=127;
 for(const [i,b]of w.under)field[i]=b;
 const under=new Map();for(const [i,b]of part.own){under.set(i,field[i]);field[i]|=b}
 w.under=under;
 for(const [i,p]of lights.entries()){
  const [a,b,c]=grid(p);
  for(let z=c-20;z<=c+20;z++)for(let y=b-20;y<=b+20;y++)for(let x=a-20;x<=a+20;x++){
   const j=address(x,y,z);if(j<0)continue;
   const d=(x+.5-a)**2+(y+.5-b)**2+(z+.5-c)**2;
   if(d<21*21)field[j]|=128|(1<<(8+i))
  }
 }
 w.vertices.set(part.vertices,w.offset*10);
 const aura=w.auraStart+idx*6;
 for(let j=idx;j<idx+2;j++){
  const pt=next.lights[j];w.lamp.set(pt,j*4);
  for(let l=0;l<6;l++)w.vertices.set(pt,(w.auraStart+j*6+l)*10)
 }
 w.plan=next;w.shift=shift;
 return field.byteLength+part.vertices.byteLength+512
}
let fast=manifest(homeSpan),broad=manifest(homeSpan);
const summary={span:homeSpan,runtime:process.version,units:'CPU ms, excludes GPU uploads and frame draws',raw:[],full:[],warmups:12};
const sequence=[1,-1,0,-1,1,0];
for(let i=-12;i<60;i++){
 const shift=sequence[(i+12)%sequence.length];
 const row={shift,order:(i+12)%4<2?'patch first':'broader first'};
 for(const a of (row.order==='patch first'?['patch','broader']:['broader','patch'])){
  if(a==='patch'){
   const result=bifrost(fast,{shift});const s=result.s;
   row.patch=s.cpu;row.indra=s.discovery;row.bytes=s.bytes;row.cells=s.cells;
   assert.equal(s.mode,'patch');
  }else{
   const at=clock();row.referenceBytes=repaint(broad,shift);row.broader=clock()-at
  }
 }
 for(const k of ['field','vertices','lamp'])assert(same(fast[k],broad[k]));
 assert.deepEqual(fast.plan.normal,broad.plan.normal);
 if(i>=0)summary.raw.push(row);
}
for(let shift of [1,-1,0,-1,1,0]){
 let tx=bifrost(fast,{shift});let full=bifrost(fast,{shift},true);
 for(const k of ['field','vertices','lamp'])assert(same(fast[k],full.w[k]));
 assert.deepEqual(fast.plan.normal,full.w.plan.normal);
 summary.full.push({shift,ms:full.s.cpu,bytes:full.s.bytes})
}
for(const a of [{mute:true},{mute:true},{mute:false},{camera:true},{clock:true},{}]){
 const {s}=bifrost(fast,a);console.log('control',a,s.mode,s.bytes);
}
assert.equal(bifrost(fast,{unsupported:1}).s.mode,'rebuild');
function median(x){x.sort((a,b)=>a-b);return (x[x.length/2-1]+x[x.length/2])/2}
for(const k of ['patch','broader','bytes','referenceBytes','indra'])console.log(k,median(summary.raw.map(a=>a[k])));
console.log('full',median(summary.full.map(a=>a.ms)),summary.full[0].bytes,'wins',summary.raw.filter(r=>r.patch<r.broader).length);
fs.writeFileSync('bench.json',JSON.stringify(summary,null,2));
