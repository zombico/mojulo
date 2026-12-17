import {fabricFrame} from './fabric.js';
import {createPerformance} from './performance.js';
// Convert a fitted Sand strip into a short chain without duplicating grains.
import {rigidityOf} from '../polygonizer/rigidity.js';
import {materials} from './field.js';
import {MATERIALS,materialParams,clothRigidity} from '../polygonizer/cloth-law.js';

export function garmentLaw(material,rigidity){
 if(rigidity!==undefined&&rigidityOf(rigidity)===null)throw Error('Invalid garment rigidity');
 if(material!=='steel'&&(!Object.hasOwn(MATERIALS,material)||!materials.includes(material)))
  throw Error('Unsupported Sand garment '+material);
 const piece=material==='steel'?{rigidity:'shell'}:{material,rigidity};
 return {material,rigidity:clothRigidity(piece),...materialParams(piece)};
}

function split(source,length,law,links,terminal){
 const bytes=Buffer.from(source,'base64'),parts=Array.from({length:links},()=>[]);
 for(let i=0;i<bytes.length;i+=16){
  const g=bytes.subarray(i,i+16);
  const x=g.readInt16LE(0)/32,y=g.readInt16LE(2)/32,u=.5-y/length;
  parts[Math.max(0,Math.min(links-1,Math.floor(u*links)))].push(g);
  if(u>=terminal||g[15])continue;
  const tone=.25*g[6]+.65*g[7]+.1*g[8];
  const pattern=Math.sin(x*.27+y*.15);
  let rgb;
  switch(law.material){
   case 'leather':rgb=[88,49,32].map(v=>v*(.44+tone/103));break;
   case 'silk':rgb=[128,20,37].map(v=>v*(.79+tone/245+.095*pattern));break;
   case 'steel':rgb=[133,149,164].map(v=>v*(.67+tone/220+.16*Math.cos(x*.16)));break;
   case 'mail':{
    const row=Math.floor(y/10),a=(x+(row%2)*6)*Math.PI/6,b=y*Math.PI/5;
    const weave=.69+.22*Math.cos(a)+.19*Math.sin(b)+.12*Math.sin(a+b);
    rgb=[110,122,132].map(v=>v*weave);
    break;
   }
  }
  g[10]=materials.indexOf(law.material);
  for(let j=0;j<3;j++)g[6+j]=Math.min(255,Math.max(0,Math.round(rgb[j])));
  g[11]=(g[6]+g[7]+g[8])/3;
 }
 return parts.map(list=>Buffer.concat(list).toString('base64'));
}

export function dressFringe(payload,{terminal=.82,continuous=false,thickness=15,bendSpan=1/6}){
 if(!Number.isFinite(terminal)||terminal<0||terminal>1)throw Error('Expected terminal fraction in 0..1');
 const {assets,fringe}=payload,{law,links}=fringe;
 const used=new Map(),rig=[];
 for(const n of payload.rig){
  if(!n.hem){rig.push(n);continue}
  const len=-2*n.offset[1],step=len/links;
  if(!used.has(n.part)){
   const pieces=split(assets[n.part],len,law,links,terminal);
   const names=pieces.map((data,j)=>{
    const key=n.part+'_panel'+j;
    if(Object.hasOwn(assets,key))throw Error('Duplicate Sand panel '+key);
    assets[key]=data;return key;
   });
   used.set(n.part,names);
  }
  const names=used.get(n.part);
  rig.push({...n,part:names[0]});
  for(let j=1;j<links;j++){
   const parentId=rig.at(-1).id;
   rig.push({id:n.id+'_link'+j,parentId,part:names[j],layer:n.layer,s:0,
    at:[0,-step,0],offset:[0,n.offset[1]+j*step,0],apart:[0,0,0],bend:{root:n.id,j}});
  }
 }
 for(const part of used.keys())if(!rig.some(n=>n.part===part))delete assets[part];
 if(continuous&&links===3){
  const width=Math.min(1/6,terminal-2/3);
  if(width<=0)throw Error('Continuous strips need a rigid terminal beyond the second hinge');
  fringe.continuous=true;
  for(let i=0;i<rig.length;i++)if(rig[i].hem){
   const length=-2*rig[i].offset[1];
   for(let j=0;j<3;j++)rig[i+j].curve=[j,length,width];
  }
 }
 payload.rig=rig;
 payload.originalRig=rig;
 if(fringe.continuous){
  if(!Number.isFinite(bendSpan)||bendSpan<=0||bendSpan>1/6)throw Error("Expected bend half-span up to one sixth of length");
  fitFabric(payload,thickness);
  for(const n of rig)if(n.curve)n.curve[2]=Math.min(n.curve[2],bendSpan);
 }
}

// Fit a constant rounding radius per strap over all baked poses. Narrow
// only where rounding an otherwise clear hinge cuts across a thigh.
function fitFabric(actor,thickness){
 const {rig,fringe}=actor;
 const player=createPerformance(actor);
 const legs=rig.flatMap((n,i)=>n.role==='shin'?[[rig.findIndex(r=>r.id===n.parentId),i]]:[]);
 const entries=rig.flatMap((n,i)=>n.hem&&n.curve?[i]:[]);
 const column=(m,i)=>[m[i],m[i+3],m[i+6]];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const diff=(a,b)=>a.map((v,k)=>v-b[k]);
 function intersects(rows,i,c,r,h){
  const {curve}=rig[i],L=curve[1],start=L*(.5-curve[0]/3);
  const v=diff(c,rows[i].anchor);
  if(dot(v,v)>(L/3+r+60)**2)return false;
  const side=Math.max(0,Math.abs(dot(v,column(rows[i].m,0)))-rig[i-curve[0]].hem.width/2);
  if(side>=r)return false;
  for(let k=0;k<12;k++){
   const y=start-L*(k+.5)/36;
   const {m,t}=fabricFrame(rows,i,y,curve);
   const q=diff(c,t);
   const along=Math.max(0,Math.abs(dot(q,column(m,1))-y)-L/72);
   const across=Math.max(0,Math.abs(dot(q,column(m,2)))-h);
   if(side*side+along*along+across*across<r*r)return true;
  }
  return false;
 }
 for(const [name,clip] of Object.entries(fringe.clips)){
  for(let j=0;j<clip.length;j++){
   const rows=player.pose(j/fringe.hz,name,0,0);
   for(const i of entries)for(const [a,b] of legs)for(const [u,r] of rig[i].hem.clearance){
    const c=rows[a].anchor.map((x,k)=>x+u*(rows[b].anchor[k]-x));
    for(let p=i;p<i+3;p++)while(rig[i].curve[2]>.012&&intersects(rows,p,c,r+.1,thickness/2)){
     for(let k=i;k<i+3;k++)rig[k].curve[2]*=.75;
    }
   }
  }
 }
}
