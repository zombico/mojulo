import { partsIndex, placements } from './parts.js';

export function bedLimits({bed, margin=5, gap=4}) {
  if (!Array.isArray(bed) || bed.length!==3 || !bed.every(v=>Number.isFinite(v)&&v>0)
    || ![margin,gap].every(v=>Number.isFinite(v)&&v>=0) || Math.min(...bed.slice(0,2))<=2*margin)
    throw Error('Expected a positive XYZ bed and valid margin and gap in mm');
  return {bed,margin,gap,width:bed[0]-2*margin,depth:bed[1]-2*margin};
}

const cmp=(a,b)=>{for(let i=0;i<a.length;i++) if(a[i]!==b[i])return a[i]-b[i];return 0;};
const apart=(a,b,g)=>a.x+a.w+g<=b.x||b.x+b.w+g<=a.x||a.y+a.d+g<=b.y||b.y+b.d+g<=a.y;

// Deterministic bottom-left packing with quarter turns. Bounding rectangles
// intentionally reserve holes and concavities. No rescaling or automatic tilt.
export function packBed(design,bodies,options) {
  const index=partsIndex(design);
  const {bed,margin,gap,width,depth}=bedLimits(options);
  const pieces=design.instances.map(({id,part})=>{
    const body=bodies.get(part);
    if(!body||body.isEmpty())throw Error('Missing body '+part);
    const {min,max}=body.boundingBox();
    const [w,d,h]=max.map((v,i)=>v-min[i]);
    if(h>bed[2] || !((w<=width&&d<=depth)||(d<=width&&w<=depth)))throw Error(id+' exceeds usable bed');
    return {id,part,w,d,h,min,max};
  });
  function pack(order,axis) {
    const plates=[];
    for(const p of order) {
      let best;
      for(let k=0;k<=plates.length;k++){
        const others=plates[k]||[];
        const xs=new Set([0,...others.map(o=>o.x+o.w+gap)]);
        const ys=new Set([0,...others.map(o=>o.y+o.d+gap)]);
        for(const yaw of [0,90])for(const x of xs)for(const y of ys){
          const w=yaw?p.d:p.w,d=yaw?p.w:p.d;
          const v={id:p.id,part:p.part,x,y,w,d,yaw};
          if(x+w>width||y+d>depth||!others.every(o=>apart(o,v,gap)))continue;
          const rank=axis?[x+w,y+d,yaw]:[y+d,x+w,yaw];
          if(!best||cmp(rank,best.rank)<0)best={k,rank,v};
        }
        if(best)break;
      }
      const {k,v}=best;
      v.at=[margin+v.x+(v.yaw?p.max[1]:-p.min[0]),margin+v.y-(v.yaw?p.min[0]:p.min[1]),-p.min[2]];
      v.bounds=[margin+v.x,margin+v.y,margin+v.x+v.w,margin+v.y+v.d];
      (plates[k]??=[]).push(v);
    }
    return plates;
  }
  const candidates=[];
  for(const score of [p=>p.w*p.d,p=>Math.max(p.w,p.d),p=>p.d]){
    const order=[...pieces].sort((a,b)=>score(b)-score(a));
    for(const axis of [0,1])candidates.push(pack(order,axis));
  }
  const plates=candidates.sort((a,b)=>a.length-b.length)[0];
  const rows=plates.flatMap((ps,i)=>ps.map(({id,part,at,yaw,bounds})=>({id,part,at,yaw,bounds,plate:i+1})));
  placements(index,rows);
  return {bed,margin,gap,plateCount:plates.length,placements:rows};
}

// Reuse assembly or print transforms without altering the source solids.
export function composeParts(design,bodies,layout) {
  const rows=placements(partsIndex(design),layout.placements);
  return rows.map(({id,part,at,yaw})=>({id,part,body:bodies.get(part).rotate([0,0,yaw]).translate(at)}));
}
