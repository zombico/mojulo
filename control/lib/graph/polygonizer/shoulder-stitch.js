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
  const remove=new Set(), extra=[], openings=[];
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
    // Fitted tanks share the torso grid above the extra hem rows.
    // Leave enough room above the socket for the rotating deltoid.
    const shirt = parts.top_body;
    if (shirt?.fittedArmholes && shirt.slots.length === t.slots.length) {
      const offset = shirt.stations.length - t.stations.length;
      const low=start-2, high=end+3, left=mid-half-1, right=mid+half+1;
      if (offset >= 0 && low >= 0 && high < t.stations.length && left >= 3) {
        const patch = new Set(), match = new Map(), band = new Map();
        for (let i=Math.max(0,low-3);i<=Math.min(t.stations.length-1,high+3);i++) {
          for (let j=left-3;j<=right+3;j++) {
            const v = point('top_body',shirt,i+offset,sign*j);
            const source=point('torso',t,i,sign*j);
            if (i>=low && i<=high && j>=left && j<=right) {
              patch.add(v);
              match.set(v,source);
            } else if (v!==undefined && source!==undefined) band.set(v,source);
          }
        }
        const cut = !patch.has(undefined) && rim(patch,point('top_body',shirt,high+offset,sign*mid));
        if (cut && cut.loop.length === 2*(high-low+right-left)) openings.push({cut,match,band,sign});
      }
    }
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
  const groups=mesh.groups.filter(keep).concat(extra.map(e=>e.group));
  const faceIds=mesh.faceIds.filter(keep).concat(extra.map(e=>e.id));
  const result = {...mesh,faces,vertices,socketLinks,groups,faceIds};
  if (!openings.length) return result;
  const armholePins = [], omitted = new Set();
  const pointIds = mesh.pointIds.slice(), provenance = mesh.provenance.slice();
  for (const {cut,match,band,sign} of openings) {
    const group = mesh.groups[cut.cut[0]];
    for (const i of cut.cut) omitted.add(mesh.faceIds[i]);
    const loop = cut.loop, inner = [];
    const span = Math.max(...loop.map(v=>Math.abs(vertices[match.get(v)][0])));
    const center = vertices[match.get(loop[0])];
    // Follow the skin across the strap and ease into the original lat taper.
    for (const [v,source] of band) {
      armholePins.push([v,source]);
      const p=vertices[source];
      const f=ramp((Math.abs(p[0])/span-.50)*2.5)*ramp(1.05+(p[2]-center[2])/span);
      const goal=[p[0]+sign*.06*span,p[1]+(p[1]-center[1])*.09,p[2]+.04*span];
      vertices[v]=vertices[v].map((x,k)=>x+f*(goal[k]-x));
    }
    // Turn the fabric back under the edge to hide the gap to the skin.
    for (const v of loop) {
      const source = match.get(v), p=vertices[source];
      const delta = [sign*.045*span, (p[1] - center[1])*.125, (p[2]-center[2]+span*.34)*.09];
      const old=vertices[v];
      const lower=ramp((center[2]-p[2])/span*2-.25);
      vertices[v] = p.map((x,k)=>x+delta[k]+.92*lower*(old[k]-x-delta[k]));
      const w=vertices.length, id=pointIds[v]+'_turn';
      inner.push(w);
      vertices.push(p.map((x,k)=>x-.5*delta[k]));
      pointIds.push(id);
      provenance.push({...provenance[v],id,anchor:pointIds[v],mix:[source]});
      armholePins.push([v,source],[w,source]);
    }
    for (let pass=0;pass<22;pass++) {
      const next=loop.map((v,i)=>vertices[v].map((x,k)=>.5*x+.25*(vertices[loop[(i+1)%loop.length]][k]+vertices[loop[(i+loop.length-1)%loop.length]][k])));
      loop.forEach((v,i)=>{vertices[v]=next[i];});
    }
    loop.forEach((v,i)=>{
      const j=(i+1)%loop.length;
      faces.push([v,loop[j],inner[i]],[inner[i],loop[j],inner[j]]);
      groups.push(group,group);
      faceIds.push(pointIds[v]+'_edgeA',pointIds[v]+'_edgeB');
    });
  }
  const retain = (_,i)=>!omitted.has(faceIds[i]);
  return {...result,pointIds,provenance,armholePins,faces:faces.filter(retain),groups:groups.filter(retain),faceIds:faceIds.filter(retain)};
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

// The original shoulder volume correctives push a closed garment over the
// arm. A cut armhole already travels with the shared shoulder socket.
export function shoulderOffsets(mesh,target,offsets,rig) {
  if (!mesh.armholePins || !/^(pauldron|shoulder)/.test(target.id)) return offsets;
  const out = {...offsets};
  if (/^pauldron(Bag|Deltoid|Cap)/.test(target.id)) {
    for (const [id,d] of Object.entries(out)) out[id]=d.map(x=>x*.12);
  }
  for (const [v,source] of mesh.armholePins) {
    const id=mesh.pointIds[v], delta=out[mesh.pointIds[source]];
    if (delta) out[id]=delta;
    else delete out[id];
  }
  return liftSocket(mesh,rig,target,out);
}

// The lower socket stays with the ribs while the upper rim travels with the arm.
export function supportAxilla(mesh, per, R, topFour, finish=false) {
  // Keep the shaft on the humerus. Fade out the half-angle fold and rib
  // influence by distance down the bone, leaving the elbow blend intact.
  if (finish && mesh.socketLinks) {
    for (const side of ['L','R']) {
      const part='upperArm'+side, arm=R.boneIndex[part];
      const a=R.joints['shoulder'+side], b=R.joints['elbow'+side];
      if (arm===undefined || !a || !b || R.boneIndex['shoulderFold'+side]===undefined) continue;
      const axis=b.map((v,k)=>v-a[k]), length2=axis.reduce((s,v)=>s+v*v,0);
      if (!length2) continue;
      for (let i=0;i<mesh.vertices.length;i++) {
        if (mesh.provenance[i].part!==part || !per[i]) continue;
        const t=axis.reduce((s,v,k)=>s+v*(mesh.vertices[i][k]-a[k]),0)/length2;
        const share=per[i].find(([j])=>j===arm)?.[1]??0;
        // Preserve the outer deltoid contour when the arm turns overhead.
        const outer=ramp((Math.abs(mesh.vertices[i][0])-Math.abs(a[0]))/Math.sqrt(length2)*6+.65);
        const f=.84*(1-.88*outer)*ramp((share-.5)/.46)*ramp((t-.15)/.14)*ramp((.54-t)/.12);
        if (!f) continue;
        const w=Object.fromEntries(per[i].map(([j,v])=>[j,v*(1-f)]));
        w[arm]=(w[arm]??0)+f;
        per[i]=topFour(w);
      }
    }
  }
  const torso=R.boneIndex.torso;
  if (torso===undefined) return;
  for (let i=0; i<mesh.vertices.length; i++) {
    const part=mesh.provenance[i].part;
    if (part!=='torso' && part!=='top_body') continue;
    const p=mesh.vertices[i], side=p[0]>0?'R':'L', center=R.joints['shoulder'+side];
    if (!center?.[0] || !per[i]) continue;
    const span=Math.abs(center[0]);
    const f=(finish ? .58 : .96)*ramp(((center[2]-p[2])/span+.27)/.54)*ramp((Math.abs(p[0])/span-.25)*2.8);
    if (!f) continue;
    const w=Object.fromEntries(per[i]);
    for (const name of ['shoulderFold','scapula']) {
      const bone=R.boneIndex[name+side];
      if (!w[bone]) continue;
      w[torso]=(w[torso]??0)+f*w[bone];
      w[bone]*=1-f;
    }
    per[i]=topFour(w);
  }
}

// Build the rib lift into the existing level and overhead targets once
// at garment creation. Both the live solver and packed clips read them.
function liftSocket(mesh,rig,target,offsets) {
  if (!/^shoulder(Level|Overhead)[RL]$/.test(target.id)) return offsets;
  const side=target.id.slice(-1), sign=side==='R'?1:-1;
  const center=rig?.joints['shoulder'+side]?.at;
  if (!center?.[0]) return offsets;
  const span=Math.abs(center[0]);
  const out=Object.fromEntries(Object.entries(offsets).map(([id,d])=>[id,d.map(x=>x*.12)]));
  const bell=t=>Math.max(0,1-t*t)**2;
  for(let i=0;i<mesh.vertices.length;i++) {
    const part=mesh.provenance[i].part;
    if (part!=='torso' && part!=='top_body') continue;
    const [x,,z]=mesh.vertices[i], u=x*sign/span, h=(center[2]-z)/span;
    const w=ramp((u-.35)/.44)*bell((h-.48)/.94);
    if(!w) continue;
    const id=mesh.pointIds[i], d=out[id]??[0,0,0];
    const travel=span*w*(target.id.startsWith('shoulderLevel')?1:.65);
    const inward = .071*travel*bell((h-.54)/.83);
    const lift = (.080+.058*ramp((u-.59)/.22))*travel;
    out[id]=[d[0]-sign*inward,d[1],d[2]+lift].map(x=>Math.round(x*1e6)/1e6);
  }
  return out;
}
