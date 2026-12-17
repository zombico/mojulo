// Derive attachments from the generated shell. All coordinates are centred
// on the playing field so a host only needs a single group transform.
import {bowlOf} from './bowl-plan.js';
import {bowlGeometry,ringPoint,sideOf} from './bowl-geometry.js';
import {LIGHT} from '../roads/road-faces.js';

export function assembleStadium(S){
  const B=bowlOf(S), {w,d}=S.field;
  const ground=B.apron==='sand'?'#cfa971':B.apron==='concrete'?(B.colours.glow?'#182343':B.colours.wall):'#438450';
  const bowl=bowlGeometry(B,{centre:[0,0],half:[w/2,d/2],light:LIGHT,look:S.look,
    tagSeats:true,tagScreens:true,infield:corners=>({corners,fill:ground})});
  const segs=S.look==='voxel'?Math.min(32,B.segs):B.segs;
  const angle=k=>k*2*Math.PI/segs;
  const ring=(k,o,h)=>ringPoint([0,0],bowl.half,B.shape,o,angle(k),h);
  const boxes=B.gap+B.tiers[0].rows*B.tiers[0].tread+B.concourse;
  const level=1.1+B.tiers[0].rows*B.tiers[0].rise+B.boxes;
  const rim=i=>ring(i,bowl.outer+.5,bowl.roofZ+.25);
  const eave=i=>ring(i,bowl.inner,bowl.roofZ-1.44);
  const ledge=i=>ring(i,boxes-.2,level);
  const boards=i=>ring(i,B.gap-.62,.61);
  const bays=[];
  for(let k=0;k<segs;k++){
    if(B.open.includes(sideOf(angle(k+.5))))continue;
    const bay={base:boards(k),wall:boards(k+1),portal:k%12===6,
      outside:[ring(k,bowl.outer+.12,0),ring(k+1,bowl.outer+.12,0)]};
    if(B.roof==='canopy'||B.roof==='ring')Object.assign(bay,{
      a:rim(k),b:eave(k),c:rim(k+1),d:eave(k+1),foot:ring(k,bowl.outer+1.2,0)});
    if(B.tiers.length>1)Object.assign(bay,{lip:ledge(k),edge:ledge(k+1)});
    bays.push(bay);
  }
  const screens=[],treads=[];
  for(const f of bowl.faces){
    if(f.seating)treads.push(f.corners);
    if(f.screen)screens.push(f.corners);
  }
  const towers=Array.from({length:S.masts},(_,i)=>ring((i+.5)*segs/S.masts,bowl.reach+4,bowl.roofZ+10));
  const extent=Math.max(...bowl.half)+bowl.reach;
  const camera=ring(-segs*.19,boxes-1,level-1.3);
  return {B,bowl,bays,screens,treads,towers,extent,camera,ground,skyline:S.skyline};
}
