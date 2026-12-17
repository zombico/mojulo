import { shoulderRim } from './shoulder-stitch.js';
import { bridge } from './hip-stitch.js';
import { add, sub, scl, cross, unit } from './body-relational-vec.js';

const smooth = t => { const u=Math.min(1,Math.max(0,t)); return u*u*(3-2*u); };
const lerp = (a,b,t) => add(a,scl(sub(b,a),t));

// openFront walks the lining from back to zip, then the outside back to
// centre. Resolve the exterior arc independently of either ring density.
export function sleeveGrid(parts,prefix) {
  const trunk=parts[prefix+'_body']?prefix+'_body':prefix+'_torso';
  const shirt=parts[trunk], torso=parts.torso;
  if(!shirt?.garment || !torso?.sockets) return;
  const n=shirt.slots.length, edge=shirt.slots.indexOf(shirt.fronts?.[0]);
  if(edge<0) {
    if(n!==torso.slots.length) return;
    // Long coats start at the neck and continue past the waist into
    // skirt rows. Resolve their sockets by name in descending order.
    if(shirt.stations.some(s=>s.id.startsWith('stSkirt'))) {
      const rows=new Map(shirt.stations.map((s,i)=>[s.id,i]));
      const row=i=>rows.get(torso.stations[i]?.id);
      for(const {start,end} of Object.values(torso.sockets)) {
        for(let i=start;i<=end;i++) if(row(i)==null || row(i)!==row(start)-(i-start)) return;
      }
      return {trunk,row};
    }
    return {trunk,offset:shirt.stations.length-torso.stations.length};
  }
  if(prefix!=='outer' || n!==4*edge-2 || shirt.fronts[1]!==shirt.slots[n-edge]) return;
  const rows=new Map(shirt.stations.map((r,i)=>[r.id,i]));
  // Full body panels use indexed body rows even on subdivided torsos.
  const offset=(parts.top_body?.stations.length??torso.stations.length)-torso.stations.length;
  const row=i=>rows.get(trunk==='outer_body' && parts.top_body?parts.top_body.stations[i+offset]?.id:torso.stations[i]?.id);
  const reversed=shirt.stations.some(s=>s.id.startsWith('stSkirt'));
  for(const {start,end} of Object.values(torso.sockets)) {
    for(let i=start;i<=end;i++) if(row(i)==null || row(i)!==row(start)+(reversed?-1:1)*(i-start)) return;
  }
  return {trunk,edge,row,reversed};
}

// The torso and arm lofts each start closed. Use the same socket grid as
// the body, even when the shirt has extra hem rows or the sleeve has folds.
export function stitchSleeves(mesh,recipe) {
  const parts=recipe.parts, torso=parts.torso;
  if (!torso?.sockets || mesh.sleeveJoins) return mesh;
  const ids=new Map(mesh.pointIds.map((id,i)=>[id,i]));
  const P=mesh.vertices, vertices=P.slice(), removed=new Set(), extra=[];
  const clothPins=[...(mesh.clothPins ?? mesh.tankPins ?? [])], sleeveJoins=[];
  const normals=new Map(), covered=new Set(), innerAt=new Map();
  for(const f of mesh.faces) {
    if(!f.every(i=>/^(torso|upperArm[LR])$/.test(mesh.provenance[i].part))) continue;
    const [a,b,c]=f.map(i=>P[i]);
    const n=cross(sub(b,a),sub(c,a));
    for(const i of f) normals.set(i,add(normals.get(i)??[0,0,0],n));
  }
  function index(name,row,col) {
    const p=parts[name], slot=p.slots[(col+p.slots.length)%p.slots.length];
    return ids.get(name+'/'+p.stations[row]?.id+'.'+slot);
  }
  for(const prefix of ['top','skinTop','outer']) {
    const grid=sleeveGrid(parts,prefix);
    if(!grid) continue;
    const {trunk,edge}=grid;
    const shirt=parts[trunk];
    const gap=prefix==='outer' ? .016 : (parts.outer_body||parts.outer_torso)?.garment ? .006 : .010;
    for(const [side,{start,end,mid,half,bottom}] of Object.entries(torso.sockets)) {
      const name=prefix+(parts[prefix+'_arm'+side]?'_arm':'_upperArm')+side;
      const sleeve=parts[name], arm='upperArm'+side, sign=side==='R'?1:-1;
      if(!sleeve?.garment || sleeve.slots.length!==parts[arm].slots.length) continue;
      const row=grid.row??(i=>i+grid.offset);
      const scale=edge?(edge-1)/(2*mid):1;
      const center=Math.round(mid*scale), radius=Math.round(half*scale);
      const outside=(i,j)=>index(trunk,row(i),sign*((edge??0)+j));
      const depth=Math.min(bottom,sleeve.stations.length-2);
      if(depth<2 || row(start)<0 || radius<2) continue;
      const patch=new Set(), tip=ids.get(name+'/back'), cap=new Set([tip]);
      for(let i=start;i<=end;i++) for(let j=center-radius;j<=center+radius;j++)
        patch.add(outside(i,j));
      for(let i=0;i<=depth;i++) for(let j=0;j<=sleeve.slots.length/2;j++)
        cap.add(index(name,i,-sign*j));
      if(patch.has(undefined)||cap.has(undefined)) continue;
      const a=shoulderRim(mesh,patch,outside(end,center));
      const b=shoulderRim(mesh,cap,tip);
      if(!a || !b) continue;

      // Give the cloth the same bone weights and corrective displacements
      // as its skin contact. Fade out before the placket and elbow.
      const garmentAt=new Map();
      function seat(i,source,t) {
        const normal=normals.get(source);
        if(!normal || !t || i==null) return;
        garmentAt.set(source,i);
        if(t>.04) {
          // Preserve the skin inside the neck cut, up to the sleeve join.
          const [width,,height]=recipe.rig.joints.shoulderR.at;
          const atNeck=mesh.provenance[source].part==='torso' &&
            P[source][2]>height-width*.34 && Math.abs(P[source][0])<width*(parts.outer_body ? .36 : parts.top_torso ? .62 : .46);
          if(!atNeck) covered.add(source);
          if(prefix!=='outer') innerAt.set(source,i);
          else if(innerAt.has(source) && !(grid.reversed && mesh.provenance[source].part==='torso' &&
            P[source][1]>0 && Math.abs(P[source][0])<width*.89)) covered.add(innerAt.get(source));
        }
        const target=add(P[source],scl(unit(normal),gap));
        vertices[i]=lerp(P[i],target,t);
        clothPins.push([i,[source,i],[t,1-t]]);
      }
      for(let i=Math.max(0,start-5);i<=Math.min(torso.stations.length-1,end+5);i++) {
        if(row(i)==null) continue;
        for(let j=1;j<2*center;j++) {
          const d=Math.max(start-i,i-end,(Math.abs(j-center)-radius)/scale);
          const source=index('torso',i,sign*Math.round(j/scale));
          const t=smooth(1-d/5);
          seat(outside(i,j),source,t);
          if(edge && t && normals.has(source)) {
            const lining=index(trunk,row(i),sign*(edge-1-j));
            vertices[lining]=lerp(P[lining],add(P[source],scl(unit(normals.get(source)),gap-.003)),t);
            clothPins.push([lining,[source,lining],[t,1-t]]);
          }
        }
      }
      // A coarser exterior skips some torso columns. Its joined armhole
      // still covers the whole inner seam, including those skipped columns.
      if(edge) for(let i=start;i<=end;i++) for(let j=mid-half;j<=mid+half;j++) {
        const inner=innerAt.get(index('torso',i,sign*j));
        if(inner!=null) covered.add(inner);
      }
      const short=name.includes('_upperArm');
      const rows=short?sleeve.stations.length-1:Math.min(sleeve.stations.length,depth+6);
      for(let i=0;i<rows;i++) {
        const row=i<=depth ? Math.round(i*bottom/depth) : i;
        for(let j=0;j<sleeve.slots.length;j++)
          seat(index(name,i,j),index(arm,row,j),short?1:smooth((depth+6-i)/6));
      }
      if(short && depth<bottom) {
        // Resampling a shallow cap skips some skin rows inside the sleeve.
        // Include the intervening rows so the deltoid cannot poke through.
        const hem=Math.min(bottom+2,parts[arm].stations.length-1);
        for(let row=0;row<hem;row++) for(let j=0;j<sleeve.slots.length;j++) {
          const source=index(arm,row,j);
          if(source!=null) covered.add(source);
        }
        // Carry the cap past the rotating armpit. Open the end fan so it
        // cannot swing across the elbow-facing side of the fabric.
        for(let j=0;j<sleeve.slots.length;j++) seat(index(name,rows,j),index(arm,hem,j),1);
        const endTip=ids.get(name+'/tip');
        mesh.faces.forEach((f,k)=>{if(f.includes(endTip)) removed.add(k)});
      } else if(short) {
        // This last row is a turned-in hem, not another arm cross section.
        // Keep it just inside the edge and move both with the same skin row.
        for(let j=0;j<sleeve.slots.length;j++) {
          const lip=index(name,rows,j), edge=index(name,rows-1,j);
          const source=index(arm,Math.max(depth,bottom,rows-1),j);
          vertices[lip]=lerp(vertices[edge],P[source],.84);
          clothPins.push([lip,[source],[1]]);
        }
      }
      seat(tip,ids.get(arm+'/back'),1);
      for(const k of [...a.cut,...b.cut]) removed.add(k);
      // Reuse the body's diagonal choices wherever both grids match.
      // Short caps end before the last socket row and need their own zipper.
      const matching=[];
      if(!edge && depth===bottom) mesh.faceIds.forEach((id,k)=>{
        if(id.startsWith('torso/shoulder'+side+'.')) matching.push(mesh.faces[k].map(i=>garmentAt.get(i)));
      });
      const tris=matching.length===a.loop.length+b.loop.length && matching.every(f=>f.every(i=>i!=null))
        ? matching : bridge(vertices,a.loop,[b.loop[0],...b.loop.slice(1).reverse()]);
      tris.forEach((f,k)=>extra.push({f,id:trunk+'/sleeve'+side+'.'+k,group:shirt.group}));
      sleeveJoins.push({trunk,name,side,count:tris.length});
    }
  }
  if(!extra.length) return mesh;
  const keep=(_,k)=>!removed.has(k);
  const joined={...mesh,vertices,clothPins,sleeveJoins,covered,
    faces:mesh.faces.filter(keep).concat(extra.map(e=>e.f)),
    faceIds:mesh.faceIds.filter(keep).concat(extra.map(e=>e.id)),
    groups:mesh.groups.filter(keep).concat(extra.map(e=>e.group))};
  return joined;
}

// For fixed outfits only. Always start from the full mesh if changing a cut.
export function visibleSleeves(mesh) {
  const {covered}=mesh;
  if(!covered) return mesh;
  // This fixed outfit exports only the visible shell. Keep the source
  // vertices for skinning and retain any face crossing the coverage boundary.
  const hidden=mesh.faces.map(f=>f.every(i=>covered.has(i)));
  const keep=(_,k)=>!hidden[k];
  return {...mesh, faces:mesh.faces.filter(keep), faceIds:mesh.faceIds.filter(keep),
    groups:mesh.groups.filter(keep)};
}
