import {sweepMold} from './surface-mold.js';
// Arming garment in joint-local millimetres. Each section is [height, half width,
// half depth, forward offset]. The profile, rather than the plate, owns the pivot.
export const frame = {
 shoulder: [328,495,0], hip: [149,-38,0], neck: [0,548,36],
 upper: 355, lower: 296, thigh: 468, shin: 440,
};
export function garment({upper:u,lower:l,thigh:t,shin:h,shoulder:[x,y],hip:[a]}){
 return {
  pelvis:[[-165,90,90,0],[-112,a+72,147,-10],[-45,a+96,162,-14],[44,209,145,0],[121,185,138,0]],
  ribs:[[-44,180,132,0],[72,189,143,0],[170,206,147,4],[311,257,170,16],[400,276,179,15],[y, x-39,145,0],[y+54,209,122,0],[y+104,108,100,12],[649,87,84,25]],
  coif:[[-20,81,82,0],[81,96,101,21],[133,106,113,40],[230,117,134,28],[286,100,117,20],[320,62,78,20],[333,2,3,20]],
  bicep:[[-u-51,14,19,0],[-u,72,78,0],[-u+91,81,92,5],[-154,89,99,0],[-72,108,116,0],[5,111,114,0],[77,69,73,0],[97,6,7,0]],
  radius:[[-l-21,49,51,0],[-l+30,51,53,0],[-119,72,76,0],[-61,77,81,0],[21,65,67,0],[56,8,9,0]],
  cuisse:[[-t-50,31,36,0],[-t,84,90,0],[-t+107,96,107,5],[-172,121,135,0],[-43,132,143,-8],[48,107,119,0],[97,39,49,0]],
  tibia:[[-h-31,54,64,0],[-h+45,58,67,0],[-184,88,99,-12],[-95,88,94,-7],[0,78,85,0],[50,33,36,0]],
 };
}
// Sweep closed mail or an open steel sector. Sloping normals follow the profile.
export function forge(grain,flush,body=frame){
 const out={};
 const sweep=(rows,arc,steel)=>sweepMold(grain,rows,{arc,steel});
 const sections=garment(body);
 for(const [id,rows] of Object.entries(sections)){sweep(rows);out[id]=flush()}
 // Three overlapping lames per hip, curving around the outer quadriceps.
 const width=sections.cuisse[4][1];
 for(let i=0;i<3;i++){
  const y=-252+68*i,r=width-12+6*i;
  sweep([[y,r+14,172,19],[y+8,r+14,172,19],[y+17,r+9,166,19],[y+83,r,151,15]],1.34,true);
 }
 out.tasset=flush();
 const waist=sections.ribs[1][1];
 for(let i=0;i<3;i++){
  const y=21+42*i,r=waist+76-i*10;
  sweep([[y,r,203,0],[y+11,r,203,0],[y+56,r-14,187,0]],Math.PI,true);
 }
 out.fauld=flush();
 sweep([[485,219,171,16],[513,182,158,19],[566,146,135,23],[581,153,141,23]],Math.PI,true);
 out.gorget=flush();
 return out;
}

// Fit a reference biped in joint-local space. The parent scales the socket,
// the wearer's segment scales its shell. Hands and tools keep their own units.
export function fitHarness(source,measurements={},reference=frame){
 const body={...reference,...measurements};
 const ratio=(a,b)=>{
  if(!(Number.isFinite(a)&&a>0&&Number.isFinite(b)&&b>0))throw new RangeError('Invalid harness measurement');
  return a/b;
 };
 const chest=ratio(body.shoulder[0],reference.shoulder[0]);
 const hip=ratio(body.hip[0],reference.hip[0]);
 const depth=ratio(body.depth??1,reference.depth??1);
 const length=k=>ratio(body[k],reference[k]);
 const one=[1,1,1],zones={
  pelvis:[hip,1,depth],torso:[chest,ratio(body.shoulder[1],reference.shoulder[1]),depth],
  upperArm:[1,length('upper'),1],forearm:[1,length('lower'),1],
  thigh:[1,length('thigh'),1],shin:[1,length('shin'),1],
  hand:one,foot:one,head:one,shoulder:one
 };
 const plan=structuredClone(source),scales=new Map(),parents=new Map();
 const scale=(v,s)=>v.map((x,i)=>x*s[i]);
 const delta=body.thigh+body.shin-reference.thigh-reference.shin+reference.hip[1]-body.hip[1];
 const reach=(body.thigh+body.shin)/(reference.thigh+reference.shin);
 for(const n of plan.rig){
  const parent=parents.get(n.parentId)??one;
  const local=[...(zones[n.role]??parent)];
  parents.set(n.id,local);
  const socket={upperArm:body.shoulder,shoulder:body.shoulder,thigh:body.hip,head:body.neck}[n.role];
  n.at=socket?[socket[0]*(n.s||1),socket[1],socket[2]]:scale(n.at,parent);
  n.offset=scale(n.offset,local);
  // Hanging cloth shortens at the hem. Keep its top seam at the socket.
  if(n.drop){
   const factor=ratio(n.drop.length+delta,n.drop.length);
   n.offset[1]+=n.drop.top*local[1]*(1-factor);
   local[1]*=factor;
   delete n.drop;
  }
  if(scales.has(n.part)&&scales.get(n.part).some((x,i)=>x!==local[i]))
   throw Error('Use separate molds for differently sized mounts of '+n.part);
  scales.set(n.part,local);
 }
 for(const [id,s] of scales){
  const part=plan.parts[id];
  if(part.size)part.size=scale(part.size,s);
 }
 plan.origin[1]+=delta;
 plan.center[1]+=delta/2;
 plan.height+=delta;
 const sole=plan.rig.find(n=>n.role==='foot').sole;
 const {stances,attacks}=plan.performanceRig??{stances:{},attacks:{}};
 // A stance may be referenced by multiple clips. Retarget it only once.
 for(const st of new Set([...Object.values(stances),...Object.values(attacks).flatMap(c=>c.keys.map(k=>k[1]))])){
  st.height=sole-body.hip[1]+(st.height+reference.hip[1]-sole)*reach;
  st.width=body.hip[0]+(st.width-reference.hip[0])*reach;
  st.lead*=reach;
  st.shift*=reach;
 }
 return {plan,scales};
}
