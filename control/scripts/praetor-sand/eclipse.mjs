// Second pass on a packed Svothrir assembly. No raster generation required.
import fs from 'node:fs';
import {join} from 'node:path';
const {sin,cos,hypot,abs,sqrt,PI}=Math;
const sat=x=>Math.max(0,Math.min(1,x));
const source=fs.readFileSync(process.argv[2],'utf8');
const old=JSON.parse(source.trimStart().startsWith('{')?source:source.split('grains}=')[1].split(';\ndocument.title')[0]);
const dir=process.argv[3];
const {rig,performanceRig,origin,center,height,motion}=old,parts={};
if(!rig.some(n=>n.id==='belt')||!old.assets.breast||!old.assets.fangs)throw Error('Expected original Svothrir harness');
const save=(name,bytes)=>{
 if(!/^[a-z][a-z0-9_-]*$/i.test(name))throw Error('Invalid part');
 parts[name]={block:name+'.sand'};
 fs.writeFileSync(join(dir,parts[name].block),bytes);
};
let seed=144;
const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function paint(g,rgb,tag,light){
 for(let j=0;j<3;j++)g[6+j]=Math.max(0,Math.min(255,Math.round(rgb[j]*light)));
 g[10]=tag;g[11]=(g[6]+g[7]+g[8])/3;
}
for(const [name,raw] of Object.entries(old.assets)){
 const bytes=Buffer.from(raw,'base64');
 // Take up the bottom of the train without shifting the shoulder seam.
 if(name==="mantle")for(let k=0;k<bytes.length;k+=16){
  const y=bytes.readInt16LE(k+2)/32;
  bytes.writeInt16LE(Math.round(32*(y+23*sat(-y/760))),k+2);
 }
 const rows=new Map();
 if(name==='breast')for(let k=0;k<bytes.length;k+=16){
  const g=bytes.subarray(k,k+16),x=g.readInt16LE(0),y=g.readInt16LE(2);
  if(y>-640||g.readInt16LE(4)<0)continue;
  if(!rows.has(x))rows.set(x,[]);
  rows.get(x).push([y/32,g]);
 }
 if(name==='breast')for(let k=0;k<bytes.length;k+=16){
  const g=bytes.subarray(k,k+16);
  const x=g.readInt16LE(0)/32,y=g.readInt16LE(2)/32,z=g.readInt16LE(4)/32;
  if(z<0)continue;
  // One central ridge and paired engraved chevrons on the darkened cuirass.
  const h=y-.17*abs(x),edge=sat((h+42)/31)*sat((278-abs(x))/47);
  if(edge===0)continue;
  // Transport a lower band of the same steel along the existing crest.
  const target=-214+.77*h+.14*abs(x),samples=rows.get(g.readInt16LE(0));
  if(!samples?.length)continue;
  const [,ref]=samples.reduce((a,b)=>abs(a[0]-target)<abs(b[0]-target)?a:b);
  const ridge=Math.exp(-abs(x)/9),neck=.58+.42*sat((211-h)/88);
  const tone=neck*(1+.32*ridge)*(.89+.24*noise());
  const col=[0,1,2].map(j=>g[j+6]*(1-edge)+ref[j+6]*tone*edge);
  paint(g,col,ref[10],1);
  if(edge>.6&&ref.readInt8(14)>64){
   for(let j=12;j<=14;j++)g.writeInt8(Math.round(.57*g.readInt8(j)+.43*ref.readInt8(j)),j);
  }
 }
 save(name,bytes);
}
// A forged backing following the belt ellipse, with two side keepers,
// a raised crescent with tapered horns and a cut garnet in a sunburst.
const grains=[],iron=[37,39,46],jet=[19,18,22],gold=[196,133,53],lip=[251,198,102];
function point(x,y,z,n,col,tag,size=2.5){
 const g=Buffer.alloc(16),l=hypot(...n)||1;
 for(const [i,v] of [x,y,z].entries()){
  g.writeInt16LE(Math.round(32*v),2*i);g.writeInt8(Math.round(127*n[i]/l),12+i);
 }
 g[9]=Math.round(size*8);
 const wear=.5+.22*sin(x*.21+y*.33)+.12*cos(x*.37-y*.52)+.22*sin(y*.17+x*.09);
 const sheen=tag===1?(.55+.41*wear)*(.73+.47*noise()):.73+.43*noise();
 paint(g,col,tag,sheen);
 grains.push(g);
}
const depth=(x,y)=>275-.00132*x*x-.00052*y*y;
for(let x=-222;x<=222;x+=2)for(let y=-116;y<=116;y+=2){
 const u=abs(x),r=hypot(x/181,y/108);
 const wing=u<=215&&abs(y)<54-(u-167)*.24;
 if(r>1&&!wing)continue;
 const rim=abs(r-.941)<.025||abs(r-.84)<.011;
 const keeper=u>176&&u<203;
 const inlay=r<.83&&Math.abs(Math.sin(Math.atan2(y,x)*24))<.13;
 const z=depth(x,y),height=rim?6:keeper?7:0;
 point(x,y,z+height,[x*.00264,y*.00104,1],rim||keeper?[132,90,42]:inlay?iron:jet,rim||keeper?1:0);
 if(r>.972||wing&&u>210||wing&&abs(y)>48-(u-167)*.24)
  for(let d=2;d<=44;d+=3)point(x,y,z-d,[x/181,y/108,.15],iron,0);
}
for(let x=-160;x<=160;x+=1.5){
 const q=x/161,lo=-99+189*q*q,hi=-25+115*q*q;
 for(let y=lo;y<=hi;y+=1.35){
  const t=(y-lo)/(hi-lo),d=Math.min(y-lo,hi-y);
  const z=depth(x,y)+11+Math.min(d,10)*.92+8*sin(t*PI);
  const slope=(t<.5?1:-1)*(d<10?.9:.14);
  const border=d<3||d>8&&d<10,etch=d>12&&d<15;
  point(x,y,z,[x*.00264+slope*(378-148*t)*q/161,-slope,1],
   border?lip:etch?[105,59,22]:gold,1,2.05);
  if(d<1.4)for(let v=2;v<15;v+=2)point(x,y,z-v,[q,t<.5?-1:1,.2],[116,70,28],1);
 }
}
for(let x=-49;x<=49;x+=1.5)for(let y=-49;y<=49;y+=1.5){
 const r=hypot(x,y),a=Math.atan2(y,x);
 const gem=abs(x)/16+abs(y)/23;
 if(r>25+23*Math.pow(.5+.5*cos(8*a),8)&&gem>1)continue;
 const z=depth(x,y+31)+10;
 point(x,y+31,z+(gem<1?16*(1-gem)+8:0),gem<1?[Math.sign(x),.66*Math.sign(y),1]:[0,0,1],gem<1?[152,38,17]:gold,gem<1?0:1,2);
}
for(const sx of [-1,1])for(const x of [130,189])for(const y of [-23,23]){
 for(let i=-9;i<=9;i+=1.5)for(let j=-9;j<=9;j+=1.5){
  const h=sqrt(81-i*i-j*j);if(!Number.isFinite(h))continue;
  point(sx*x+i,y+j,depth(x,y)+10+h,[i,j,h],lip,1,2);
 }
}
save('eclipse',Buffer.concat(grains));
rig.splice(rig.findIndex(n=>n.id==='belt')+1,0,{id:'crescent',part:'eclipse',parentId:'belt',at:[0,-12,0],offset:[0,0,0],rotate:[0,0,0],apart:[0,0,158],s:0,layer:1});
const garments=[
 {kind:'sheet',id:'mantle',material:'wool',length:1950,center:[0,235,-329],side:-1,air:7.2,crosswind:6},
 {kind:'sheet',id:'skirt',material:'linen',length:645,center:[0,-214,68],side:1,air:3.1}
];
fs.writeFileSync(join(dir,'eclipse.json'),JSON.stringify({version:1,finish:'armory',title:'Svothrir · Eclipse',rig,performanceRig,origin,center,height,motion,parts,garments},null,2));
