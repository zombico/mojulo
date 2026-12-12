// Three unequal, one-register bays. The approved burial arch profile is
// reused, but the proportions and focal hierarchy are different here.
import { archInfill, archSoffit, archUnder } from './arches.js';
import { burialArch, pointedRing } from './burial-wall.js';
import { add, box, mul, onWall, panel, wallBox, wallFrame } from './geom.js';

const Z = [0, 0, 1];
export function buildConceptReliquary(r, surf) {
  const faces = [], seats = [], F = wallFrame(r, '+y'), h = r.h;
  const W = F.len, mid = W / 2;
  const base = { ...surf('wall'), group: 'stage:reliquary-wall' };
  const stone = { ...surf('trim'), group: 'stage:reliquary-stone' };
  const chest = { ...stone, group: 'stage:reliquary-chest', tint: stone.tint.map((v)=>v*0.83) };
  const inlay = { ...chest, tint: chest.tint.map((v)=>v*1.37) };
  const dark = { ...base, tint: base.tint.map((v)=>v * 0.68), group: 'stage:reliquary-back' };
  const at = (u, d, z) => onWall(F, u, d, z);
  const face = (a, b, d, bot, top, S = base) =>
    panel(faces, at(a,d,bot), F.U, b-a, Z, top-bot, F.N, S, S.cell);
  const B = (a,b,bot,top,depth,S=stone)=>wallBox(faces,F,a,b,bot,top,depth,S,S.cell);
  const side = W * 0.218, inner = W * 0.326, spread = W * 0.331;
  const spans = [[mid-spread, side, false], [mid, inner, true], [mid+spread, side, false]];
  const sill = 0.42, facade = 0.50, upper = h - 0.14;
  let cursor = 0.13;
  for (const [u, w, hero] of spans) {
    const a=u-w/2, b=u+w/2, spring=h*(hero?0.53:0.46), rise=h*(hero?0.365:0.27);
    const back=hero?0.025:0.23, lip=hero?0.185:0.135;
    const profile=Array.from({length:25},(_,i)=>burialArch(a,b,spring,rise,i/24));
    face(cursor,a,facade,sill,upper);
    face(a,b,back,sill,spring,dark);
    archUnder(faces,F,profile,spring,dark,back);
    archInfill(faces,F,profile,upper,base,facade);
    archSoffit(faces,(x,off,z)=>at(x,back+off,z),profile,facade-back,stone,
      ([x,z])=>add(mul(F.U,x),mul(Z,z)),F.U);
    for (const [edge,s] of [[a,1],[b,-1]])
      panel(faces,at(edge,back,sill),F.N,facade-back,Z,spring-sill,mul(F.U,s),stone,stone.cell);
    const frame={...F,o:at(0,facade,0)};
    pointedRing(faces,frame,{a,b,spring,rise,frame:lip,proud:0.10},stone);
    for (const [lo,hi] of [[a-lip,a],[b,b+lip]]) {
      const u0=lo-0.045,u1=hi+0.045;
      B(lo,hi,sill,spring,facade+0.09);
      B(u0,u1,sill,sill+0.28,facade+0.14);
      B(u0,u1,spring-0.14,spring+0.025,facade+0.14);
    }
    cursor=b;
  }
  face(cursor,W-0.13,facade,sill,upper);
  B(0.13,W-0.13,upper,h,0.54);
  B(0.14,W-0.14,0,0.17,1.27);
  B(0.14,W-0.14,0.17,sill,0.93);
  const cW = Math.min(2.08, inner*0.75);
  B(mid-cW/2,mid+cW/2,sill,1.48,0.95,chest);
  B(mid-cW/2-0.10,mid+cW/2+0.10,sill,sill+0.16,1.03,chest);
  B(mid-cW/2-0.09,mid+cW/2+0.09,1.44,1.61,1.04,chest);
  const casketFrame={...F,o:at(0,0.95,0)};
  for (const offset of [-1,0,1]) {
    const m=mid+cW*offset/3, a=m-cW*0.116, b=m+cW*0.116;
    pointedRing(faces,casketFrame,{a,b,spring:1.12,rise:0.20,frame:0.045,proud:0.046},inlay);
    for (const [lo,hi] of [[a-0.03,a],[b,b+0.03]]) B(lo,hi,sill+0.19,1.12,0.997,inlay);
    B(m-0.019,m+0.019,0.76,1.07,0.997,inlay);
    B(m-0.11,m+0.11,0.91,0.944,0.997,inlay);
  }
  // The light places match the visible wax/flame, not a point floating in front of the wall.
  for (const [du,height] of [[-0.20,0.32],[0,0.42],[0.19,0.25]]) {
    const p=at(mid-cW/2-0.57+du,0.79,sill), [x,y,z]=p, zf=z+height;
    box(faces,[x-0.033,y-0.033,z],[x+0.033,y+0.033,zf],{key:null,scale:1,tint:[0.78,0.65,0.39],group:'stage:reliquary-candle'},0.4);
    const corners=[[x-0.036,y,zf],[x+0.036,y,zf],[x+0.018,y,zf+0.125],[x-0.018,y,zf+0.125]];
    faces.push({corners,normal:F.N,outNormal:F.N,fill:'#fff0ac',emissive:[1,0.60,0.19],emissiveStrength:4.1,doubleSided:true,group:'stage:window'});
    seats.push({at:[x,y,zf+0.05],n:F.N,color:'#ffb457',intensity:1.05,radius:4.4,fixture:'candle'});
  }
  const colliders=[{min:[r.x0+0.14,r.y1-1.27,0],max:[r.x1-0.14,r.y1,0.17],of:'reliquary-step'},
    {min:[r.x0+0.14,r.y1-0.93,0],max:[r.x1-0.14,r.y1,sill],of:'reliquary-plinth'},
    {min:[r.x0+mid-cW/2-0.09,r.y1-1.04,0],max:[r.x0+mid+cW/2+0.09,r.y1,1.61],of:'reliquary-chest'}];
  return {faces,seats,colliders};
}
