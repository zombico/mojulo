import { add, sub, scl, cross, unit, dot } from '../../lib/graph/polygonizer/body-relational-vec.js';
// Copy the body's shared hip topology onto the trouser boundaries. The
// trouser leg loft runs through the knee and has independent station names.
export function joinTrouserSeat(mesh,recipe,prefix='bottom') {
  const seat=prefix+'_pelvis',right=prefix+'_legR',left=prefix+'_legL';
  const parts=recipe.parts;
  if(!mesh.hipRings || !parts[right] || !parts[left] || !parts[seat] || mesh.seatJoin) return mesh;
  const ids=new Map(mesh.pointIds.map((id,i)=>[id,i]));
  const at=(name,r,j)=>ids.get(name+'/'+parts[name].stations[r].id+'.'+parts[name].slots[j]);
  const bridge=mesh.faces.filter(f=>f.some(i=>mesh.pointIds[i].startsWith('pelvis/bridge')));
  if(!bridge.length) return mesh;
  const waist=parts.pelvis.stations.findIndex((_,r)=>bridge.some(f=>f.includes(at('pelvis',r,1))));
  const leg=parts.thighR.stations.findIndex((_,r)=>mesh.hipRings.R.includes(at('thighR',r,0)));
  if(waist<1 || leg<1) return mesh;
  const cloth=new Map(), remove=new Set(), fade=new Map(), rims=[];
  for(const [body,panel,row] of [['pelvis',seat,waist],['thighR',right,leg],['thighL',left,leg]]) {
    const p=parts[panel], b=parts[body];
    const cut=body==='pelvis'?p.stations.findIndex(s=>s.id===b.stations[row].id):row;
    if(cut<1 || p.slots.length!==b.slots.length || cut+5>=p.stations.length || row+5>=b.stations.length) return mesh;
    remove.add(ids.get(panel+'/back'));
    for(let r=0;r<cut;r++) for(let j=0;j<p.slots.length;j++) remove.add(at(panel,r,j));
    for(let r=0;r<=5;r++) for(let j=0;j<p.slots.length;j++) {
      const v=at(panel,cut+r,j);
      cloth.set(at(body,row+r,j),v);
      fade.set(v,1-r/6);
    }
    rims.push([panel,at(panel,cut,0),at(panel,cut,1)]);
  }
  const vertices=mesh.vertices.slice(),pointIds=mesh.pointIds.slice(),provenance=mesh.provenance.slice();
  const clothPins=[...mesh.clothPins],start=vertices.length;
  const cap=vertices[ids.get(seat+'/back')];
  const span=Math.abs(recipe.rig.joints.hipR.at[0]);
  const attach=i=>{
    if(cloth.has(i)) return cloth.get(i);
    const p=vertices[i],mix=provenance[i].mix;
    let point;
    if(pointIds[i].startsWith('pelvis/bridge')) {
      const [a,b]=mix.map(attach);
      point=vertices[a].map((v,k)=>(v+vertices[b][k])/2);
    } else {
      // The two inner seams meet along one continuous centre fold.
      point=[0,p[1],Math.max(cap[2],p[2]-span*.22)];
    }
    const v=vertices.length;
    vertices.push(point);
    pointIds.push(seat+'/seat.'+v);
    provenance.push({part:seat,id:pointIds[v],layer:1,anchor:pointIds[v],mix:[i]});
    cloth.set(i,v); fade.set(v,1);
    return v;
  };
  const strip=bridge.map(f=>f.map(attach));
  const flips=new Set();
  const directed=(faces,a,b)=>{
    const tri=faces.find(f=>f.includes(a)&&f.includes(b)&&!f.some(i=>remove.has(i)));
    if(!tri) throw Error('Missing trouser boundary');
    return tri[(tri.indexOf(a)+1)%3]===b;
  };
  for(const [name,a,b] of rims) if(directed(strip,a,b)===directed(mesh.faces,a,b)) flips.add(name);
  // Carry the covered region across mixed thigh/shank triangles.
  // Stop halfway down the calf to leave the cuff and ankle intact.
  const midCalf=(recipe.rig.joints.ankleR.at[2]+recipe.rig.joints.kneeR.at[2])*.5;
  const faces=[],groups=[],faceIds=[];
  mesh.faces.forEach((f,k)=>{
    if(f.some(i=>remove.has(i))) return;
    // Fixed long trousers only. Keep the underlying rig vertices for
    // deformation but omit covered skin faces in the wardrobe export.
    if(mesh.groups[k]==='Skin' && f.every(i=>/^(thigh|shank)[LR]$/.test(provenance[i].part)
      && vertices[i][2]>midCalf)) return;
    if(mesh.groups[k]==='Skin' && f.every(i=>/^(pelvis|thigh[LR])$/.test(provenance[i].part)
      && vertices[i][2]<recipe.rig.joints.hipR.at[2]+span)) return;
    // The covered boot shaft otherwise pierces the calf at full flexion.
    if(f.every(i=>/^boots_shank[LR]$/.test(provenance[i].part)
      && vertices[i][2]>recipe.rig.joints.ankleR.at[2]+span*1.2)) return;
    faces.push(flips.has(provenance[f[0]].part)?[...f].reverse():f);
    groups.push(mesh.groups[k]);faceIds.push(mesh.faceIds[k]);
  });
  strip.forEach((f,k)=>{faces.push(f);groups.push('Bottom');faceIds.push(seat+'/seat.'+k)});
  // Require two oppositely oriented triangles on every join edge.
  const edges=new Map();
  const key=(a,b)=>Math.min(a,b)+"/"+Math.max(a,b);
  for(const f of strip) for(let k=0;k<3;k++) edges.set(key(f[k],f[(k+1)%3]),{count:0,sum:0});
  for(const f of faces) if(f.some(i=>fade.has(i))) for(let k=0;k<3;k++) {
    const a=f[k],b=f[(k+1)%3],edge=edges.get(key(a,b));
    if(edge) { edge.count++; edge.sum+=Math.sign(a-b); }
  }
  for(const [id,e] of edges) if(e.count!==2 || e.sum) throw Error('Open or reversed trouser seam '+id);
  const neighbors=new Map();
  for(const f of faces) for(const i of f) if(fade.has(i)) {
    if(!neighbors.has(i)) neighbors.set(i,new Set());
    for(const j of f) if(j!==i) neighbors.get(i).add(j);
  }
  // Spread the skin attachments across connected fabric, never jumping
  // between close but unrelated surfaces on the two inner thighs.
  const bodyAt=new Map([...cloth].map(([i,j])=>[j,i]));
  for(const [i,j] of cloth) {
    const w=fade.get(j), ring=new Set([j]);
    let front=[j];
    for(let pass=0;pass<3;pass++) {
      const next=[];
      for(const v of front) for(const k of neighbors.get(v)??[]) {
        if(bodyAt.has(k) && !ring.has(k)) {ring.add(k);next.push(k)}
      }
      front=next;
    }
    const sources=[...ring], radius=span*.29;
    const weights=sources.map(v=>{
      const d=sub(vertices[v],vertices[j]);
      return Math.exp(-dot(d,d)/(radius*radius));
    });
    const total=weights.reduce((s,x)=>s+x,0);
    clothPins.push([j,[...sources.map(v=>bodyAt.get(v)),j],[...weights.map(x=>w*x/total),1-w]]);
  }
  const normals=new Map();
  for(const f of mesh.faces) {
    if(!f.some(i=>cloth.has(i))) continue;
    const [a,b,c]=f.map(i=>vertices[i]);
    const normal=cross(sub(b,a),sub(c,a));
    for(const i of f) if(cloth.has(i)) normals.set(i,add(normals.get(i)??[0,0,0],normal));
  }
  const contacts=new Map();
  for(const [i,n] of normals) contacts.set(cloth.get(i),[vertices[i],unit(n)]);
  for(let pass=0;pass<10;pass++) {
    const next=new Map();
    for(const [i,ring] of neighbors) {
      const avg=[0,0,0];
      for(const j of ring) for(let k=0;k<3;k++) avg[k]+=vertices[j][k]/ring.size;
      let p=vertices[i].map((v,k)=>v+.5*fade.get(i)*(avg[k]-v));
      if(contacts.has(i)) {
        const [body,normal]=contacts.get(i);
        const gap=dot(sub(p,body),normal);
        p=add(p,scl(normal,Math.max(0,span*.068*fade.get(i)-gap)));
      }
      next.set(i,p);
    }
    for(const [i,p] of next) vertices[i]=p;
  }
  return {...mesh,vertices,faces,groups,pointIds,faceIds,provenance,clothPins,
    seatJoin:{start,count:strip.length}};
}
