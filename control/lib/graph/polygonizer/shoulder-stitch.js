import { bridge } from './hip-stitch.js';

const ramp = t => { const x = Math.max(0,Math.min(1,t)); return x*x*(3-2*x); };

// Keep the rib side of the axilla below the rotating arm.
export function fitShoulders(recipe) {
  const t=recipe.parts.torso;
  if (!t?.bind?.blend || !t.slots || !recipe.rig.folds?.shoulderFoldR) return recipe;
  const blend={...t.bind.blend};
  const sockets={};
  // Torso rows run from the lower chest up to the collar. Remove the
  // inner half of the proximal arm, leaving its outer deltoid intact.
  for (const side of ['R','L']) {
    const arm=recipe.parts['upperArm'+side], joint=recipe.rig.joints['shoulder'+side]?.at;
    if (!arm?.slots || !joint?.[0] || !recipe.rig.folds['shoulderFold'+side]) continue;
    const start=t.stations.findIndex(s=>s.id==='st2'), end=t.stations.findIndex(s=>s.id==='st3');
    const bottom=arm.stations.findIndex(s=>s.id==='st1');
    if (start<0 || end-start<5 || bottom<4 || !t.stations[end+2] || arm.slots.length%4) continue;
    const mid=t.slots.length/4, half=Math.round(mid*.43);
    if (!Number.isInteger(mid) || half<3) continue;
    sockets[side]={start:start+1,end:end+2,bottom:Math.round(bottom*2/3),mid,half};
  }
  if (!Object.keys(sockets).length) return recipe;
  const stations=t.stations.map(row=>{
    const points={...row.points};
    for (const slot of t.slots) {
      const p=points[slot], side=p[0]>0?'R':'L', sock=sockets[side];
      if (!sock) continue;
      const joint=recipe.rig.joints['shoulder'+side].at, span=Math.abs(joint[0]);
      const x=Math.abs(p[0])/span, down=(joint[2]-p[2])/span;
      const local=row.id+'.'+slot, arm='upperArm'+side;
      const w=blend[local];
      if (w?.[arm]) {
        const take=w[arm];
        const fold='shoulderFold'+side;
        const share=take*ramp((.95-down)/.6)*.38;
        blend[local]={...w,[fold]:(w[fold]??0)+share,torso:(w.torso??0)+take-share};
        delete blend[local][arm];
        const weights=blend[local];
        if (Object.keys(weights).length>4) {
          const least=Object.keys(weights).filter(k=>k!=='torso').sort((a,b)=>weights[a]-weights[b])[0];
          weights.torso+=weights[least];
          delete weights[least];
        }
      }
      const inset=ramp((x-.56)/.4)*ramp((down-.06)/.35)*ramp((1.04-down)/.47);
      if (inset) points[slot]=[p[0]-Math.sign(p[0])*span*.295*inset,p[1],p[2]];
    }
    return {...row,points};
  });
  return {...recipe,parts:{...recipe.parts,torso:{...t,stations,bind:{...t.bind,blend},sockets}}};
}

export function stitchShoulders(mesh,parts) {
  const t=parts.torso, ids=new Map(mesh.pointIds.map((id,i)=>[id,i]));
  const remove=new Set(), extra=[];
  for (const [side,{start,end,bottom,mid,half}] of Object.entries(t.sockets)) {
    const name='upperArm'+side, arm=parts[name];
    if (!arm) continue;
    const sign=side==='R'?1:-1;
    const point=(key,p,i,j)=>ids.get(key+'/'+p.stations[i].id+'.'+p.slots[(j+p.slots.length)%p.slots.length]);
    const torso=new Set(), cap=new Set([ids.get(name+'/back')]);
    for (let i=start;i<=end;i++) for (let j=mid-half;j<=mid+half;j++) torso.add(point('torso',t,i,sign*j));
    for (let i=0;i<=bottom;i++) for (let j=0;j<=arm.slots.length/2;j++) cap.add(point(name,arm,i,-sign*j));
    if (torso.has(undefined)||cap.has(undefined)) continue;
    // Read the directed rim from the actual triangles so mirrored parts
    // and opposite loft windings get consistent outward-facing bridges.
    function rim(set,first) {
      const edges=new Map(), cut=[];
      mesh.faces.forEach((tri,i)=>{
        if (!tri.every(v=>set.has(v))) return;
        cut.push(i);
        tri.forEach((a,k)=>{
          const b=tri[(k+1)%3], rev=b+'/'+a;
          if (edges.has(rev)) edges.delete(rev);
          else edges.set(a+'/'+b,[a,b]);
        });
      });
      const next=new Map(edges.values()), loop=[first];
      while (loop.length<=edges.size && next.has(loop.at(-1))) {
        const v=next.get(loop.at(-1));
        if (v===first) return loop.length===edges.size ? {loop,cut} : null;
        loop.push(v);
      }
      return null;
    }
    const a=rim(torso,point('torso',t,end,sign*mid)), b=rim(cap,ids.get(name+'/back'));
    if (!a || !b) continue;
    for (const i of [...a.cut,...b.cut]) remove.add(i);
    const tris=bridge(mesh.vertices,a.loop,[b.loop[0],...b.loop.slice(1).reverse()]);
    tris.forEach((face,i)=>extra.push({face,id:'torso/shoulder'+side+'.'+i,group:mesh.groups[a.cut[0]]}));
  }
  const keep=(_,i)=>!remove.has(i);
  if (!extra.length) return mesh;
  const faces=mesh.faces.filter(keep).concat(extra.map(e=>e.face));
  // Relax the seam and two neighboring rows, fading toward the original surface.
  const links=new Map(), rim=new Set(extra.flatMap(e=>e.face));
  const band=new Set(rim);
  for (const tri of faces) if (tri.some(v=>rim.has(v))) for (const v of tri) band.add(v);
  const near=new Set(band);
  for (const tri of faces) if (tri.some(v=>near.has(v))) for (const v of tri) band.add(v);
  for (const tri of faces) for (const v of tri) {
    if (!band.has(v)) continue;
    if (!links.has(v)) links.set(v,new Set());
    for (const j of tri) if (j!==v) links.get(v).add(j);
  }
  const socketLinks=Array.from(links,([i,row])=>[i,[...row],rim.has(i) ? .56 : near.has(i) ? .36 : .15]);
  const vertices=mesh.vertices.slice();
  for (let pass=0;pass<4;pass++) {
    const next=socketLinks.map(([i,row,f])=>vertices[i].map((v,k)=>
      v*(1-f)+f*row.reduce((s,j)=>s+vertices[j][k],0)/row.length));
    socketLinks.forEach(([i],k)=>{ vertices[i]=next[k]; });
  }
  // Nearly touching rows should travel together in a full reach.
  for (const link of socketLinks) {
    const [i,row]=link;
    const dist=row.map(j=>Math.hypot(...vertices[i].map((v,k)=>v-vertices[j][k])));
    const mean=dist.reduce((a,b)=>a+b,0)/dist.length;
    link.push(dist.map(d=>Math.min(16,(mean/Math.max(d,.0001))**2)));
  }
  return {...mesh,faces,vertices,socketLinks,
    groups:mesh.groups.filter(keep).concat(extra.map(e=>e.group)),
    faceIds:mesh.faceIds.filter(keep).concat(extra.map(e=>e.id))};
}

export function smoothSocketWeights(links,per,topFour,vertices,R) {
  // In the posterior axillary fold, pass part of the humeral rotation
  // through the existing half-angle bone before smoothing the seam.
  for (const [i] of links) {
    const p=vertices[i], side=p[0]>0?'R':'L', center=R.joints['shoulder'+side];
    const arm=R.boneIndex['upperArm'+side], fold=R.boneIndex['shoulderFold'+side];
    if (fold===undefined || !center) continue;
    const scale=Math.abs(center[0]), w=Object.fromEntries(per[i]);
    const back=ramp((center[1]-p[1])/(.29*scale));
    const under=ramp((center[2]-p[2]+.06*scale)/(.38*scale));
    const carry=(w[arm]??0)*.58*back*under;
    if (carry) {
      w[arm]-=carry;
      w[fold]=(w[fold]??0)+carry;
      per[i]=topFour(w);
    }
  }
  // Bound inverse-distance weighting on both ends. A short crease must
  // not isolate the adjacent long edge when the arm rotates overhead.
  for (let pass=0;pass<10;pass++) {
    const next=links.map(([i,row,f,d])=>{
      const weights=Object.fromEntries(per[i]);
      row.forEach((j,k)=>{
        const share=f*Math.max(1.6,Math.min(5,d[k]))/((1-f)*row.length);
        for (const [bone,w] of per[j]) weights[bone]=(weights[bone]??0)+w*share;
      });
      return topFour(weights);
    });
    links.forEach(([i],k)=>{ per[i]=next[k]; });
  }
}
