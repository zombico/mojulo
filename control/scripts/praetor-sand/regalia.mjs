import { sweepMold } from '../../lib/graph/jigsaw-sand/surface-mold.js';

// Joint-local sections on the Praetor harness. Both origins use the same
// measurements and mounts. A sheet override simply omits that block.
const profiles = {
  breast: [[-256,221,191,0],[-221,233,189,0],[-136,235,182,0],[-118,257,198,0],
    [-48,268,196,4],[-29,286,210,7],[92,313,222,11],[163,312,198,2],[232,221,166,0],[254,144,140,0]],
  bell: [[-157,179,175,0],[-125,194,189,0],[-89,180,172,0],[-74,201,194,0],
    [3,201,194,0],[83,174,162,0],[132,122,116,0],[159,51,48,0],[166,4,4,0]],
  sleeve: [[-180,96,102,0],[-95,110,108,0],[-88,99,104,0],[0,114,116,0],
    [9,103,112,0],[123,121,126,0],[163,100,112,0]],
  guard: [[-151,79,75,0],[-132,84,80,0],[-112,72,70,0],[49,97,103,0],
    [121,102,108,0],[145,115,117,0],[164,109,111,0]],
  fangs: [[-78,262,198,-22],[-59,272,205,-22],[57,272,205,-22],[76,262,198,-22]],
  greave: [[-267,80,82,0],[-224,77,79,0],[-49,97,109,-4],[81,114,113,-4],
    [141,107,109,0],[164,119,126,5],[221,125,122,4],[265,83,91,0]],
  hood: [[-175,96,110,-12],[-99,126,139,-12],[-45,142,158,-12],
    [35,143,148,-14],[46,155,164,-12],[100,146,164,-13],[158,99,125,-15],[184,52,82,-14],[202,3,3,0]],
};

export function forgeRegalia(grain, flush, sheetParts, seedPart,style) {
  if(style && style!=='reed')throw Error('Unknown regalia style '+style);
  const reed=style==='reed';
  const result = {};
  for (const [id,rows] of Object.entries(profiles)) {
    if (sheetParts.includes(id)) continue;
    seedPart(id);
    if(reed && id==='hood'){
      // The woven brim, crown and mask share one head socket.
      sweepMold((p,n,c,r)=>{
        const a=Math.atan2(p[0],p[2]),d=Math.hypot(p[0],p[2]);
        const rib=Math.cos(32*a)>.89 || d>384 || d<54;
        const k=.85+.15*Math.sin(d*.53+4*a);
        grain(p,n,rib?[108,53,20]:[217*k,165*k,83*k],r,rib?1:3);
      },[[62,391,391,0],[76,395,395,0],[134,240,240,0],[252,55,55,0],[262,4,4,0]]);
    }
    const sections=reed && id==='bell'
      ? [[-142,182,180,0],[-127,186,181,0],[-55,154,155,0],[-49,177,174,0],[39,148,144,0],[44,161,157,0],[98,114,117,0],[128,4,4,0]]
      : rows;
    sweepMold((p,n,color,r,tag) => {
      if(reed && tag===0){
        const seam=(p[1]+400)%64;
        const k=color[0]/130;
        color=[26*k,117*k,99*k];
        if(seam<8 && (id==='bell'||id==='breast'||id==='guard')){
          grain(p.map((x,i)=>x+5*n[i]),n,[211,145,60],r,1);
          return;
        }
      }
      // A dark slit cut into the front of the steel helm.
      if (id === 'hood' && p[2] > 40 && Math.abs(p[1] - .27*Math.abs(p[0]) - 6) < 17) {
        grain(p,n,[12,14,18],r,3);
      } else grain(p,n,color,r,tag);
    },sections,{steel:true});
    result[id] = flush();
  }
  for (const id of sheetParts) if (!Object.hasOwn(profiles,id)) throw Error('Unknown sheet plate '+id);
  return result;
}
