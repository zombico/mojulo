// Final fitting on the realistic lofts. Preserve the authored cuts and station IDs.
const smooth = t => { const u = Math.min(1,Math.max(0,t)); return u*u*(3-2*u); };

function average(weights) {
  const w = {};
  for (const row of weights) for (const [id,x] of Object.entries(row)) w[id]=(w[id]||0)+x;
  const entries=Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,4);
  const total=entries.reduce((s,[,x])=>s+x,0);
  return Object.fromEntries(entries.map(([id,x])=>[id,x/total]));
}

// Collar caps close their own ring. The enclosing garment's default bone
// can be the pelvis, a long way from the collar when the spine flexes.
function collar(part) {
  const blend={...part.bind.blend};
  for (const [key,row] of [['back',part.stations[0]],['tip',part.stations.at(-1)]]) {
    if (blend[key] || !part.caps?.[key]) continue;
    const near=part.slots.map(s=>blend[row.id+'.'+s]??blend[row.id]).filter(Boolean);
    if (near.length) blend[key]=average(near);
  }
  return {...part,bind:{...part.bind,blend}};
}

// The front panel spans both legs. Keep the waistband on the pelvis,
// crossfade at the centre and let the back panel trail the seat.
function followThighs(part,hip) {
  const blend={...part.bind.blend};
  const span=Math.abs(hip[0]);
  for (const row of part.stations) {
    if (!/^stSkirt/.test(row.id)) continue;
    for (const slot of part.slots) {
      const [x,y,z]=row.points[slot];
      const right=smooth(.5+x/(2*span));
      const front=smooth(.5+(y-hip[1])/(2*span));
      const t=smooth((hip[2]+.9*span-z)/(1.85*span));
      const thigh=t*(.68+.32*front);
      blend[row.id+'.'+slot]={pelvis:1-thigh,thighR:right*thigh,thighL:(1-right)*thigh};
    }
  }
  return {...part,bind:{...part.bind,blend}};
}

export function fitRealisticLayers(parts,rig) {
  const out={...parts};
  for (const [id,p] of Object.entries(parts)) {
    if (/Collar(Fall)?_neck$/.test(id) && p.garment && p.bind?.blend) out[id]=collar(p);
  }
  const skirt=parts.skirt_pelvis, hip=rig.joints.hipR?.at;
  if (hip?.[0] && skirt?.closure==='closed' && !skirt.fronts && skirt.bind?.blend &&
      ['thighR','thighL','pelvis'].every(id=>rig.bones.some(b=>b.id===id))) out.skirt_pelvis=followThighs(skirt,hip);
  const jacket=parts.outer_torso;
  if (jacket?.closure==="closed" && !jacket.fronts && parts.top_body?.garment && jacket.painted?.includes(parts.top_body.group)) {
    out.top_body=nest(parts.top_body,jacket);
    for (const side of ["L","R"]) {
      const id="top_upperArm"+side, sleeve=parts["outer_arm"+side];
      if (parts[id]?.garment && sleeve?.garment) out[id]=nest(parts[id],sleeve,true);
    }
  }
  return out;
}
// An uncut jacket can paint its opening on the outer shell. Seat the
// shirt just inside that shell and share its motion across the overlap.
function nest(inner,outer,sleeve=false) {
  const rows=outer.stations, blend={...inner.bind.blend};
  if (!inner.slots.every(s=>outer.slots.includes(s))) return inner;
  const centre=new Map(rows.map(row=>[row,[0,1,2].map(k=>outer.slots.reduce((sum,s)=>sum+row.points[s][k],0)/outer.slots.length)]));
  const scale=(w,f)=>Object.fromEntries(Object.entries(w).map(([id,x])=>[id,x*f]));
  const weight=(row,s)=>outer.bind.blend?.[row.id+'.'+s]??outer.bind.blend?.[row.id]??{[outer.bind.bone]:1};
  const stations=inner.stations.map(row=>{
    const points={};
    for (const slot of inner.slots) {
      const p=row.points[slot], key=row.id+'.'+slot;
      // Project onto a station interval so dense shirt rows don't snap
      // to a single ring of a coarser jacket.
      let best=Infinity, lo, hi, u;
      for (let i=1; i<rows.length; i++) {
        const a=rows[i-1].points[slot], b=rows[i].points[slot];
        let dot=0, len=0;
        for (let j=0; j<3; j++) {
          dot+=(p[j]-a[j])*(b[j]-a[j]);
          len+=(b[j]-a[j])**2;
        }
        const f=len ? Math.max(0,Math.min(1,dot/len)) : 0;
        const dist=Math.hypot(...p.map((v,j)=>v-a[j]-f*(b[j]-a[j])));
        if (dist<best) { best=dist; lo=rows[i-1]; hi=rows[i]; u=f; }
      }
      const coverage=sleeve ? 1 : smooth((p[2]-centre.get(rows[0])[2]-.005)/.045);
      const t=coverage*smooth((.062-best)/.038);
      if (t) {
        const mix=(a,b)=>a.map((x,j)=>x+u*(b[j]-x));
        const c=mix(centre.get(lo),centre.get(hi)), q=mix(lo.points[slot],hi.points[slot]);
        const own=blend[key]??blend[row.id]??{[inner.bind.bone]:1};
        blend[key]=average([scale(own,1-t),scale(weight(lo,slot),t*(1-u)),scale(weight(hi,slot),t*u)]);
        points[slot]=p.map((v,j)=>v+t*(.7*(q[j]-v)+(sleeve ? .24 : .14)*(c[j]-q[j])));
      } else points[slot]=p;
    }
    return {...row,points};
  });
  return {...inner,stations,bind:{...inner.bind,blend}};
}
