// Horizontal rays through the actual worn triangles. A wrap would bridge
// intentional openings and the hollow between the two sides of a lapel.
function surface(mesh,parts) {
  const bins=new Map(),bin=z=>Math.floor(z*100);
  for(const face of mesh.faces) {
    if(!face.every(i=>parts.has(mesh.provenance[i].part))) continue;
    const tri=face.map(i=>mesh.vertices[i]).sort((a,b)=>a[2]-b[2]);
    for(let k=bin(tri[0][2]);k<=bin(tri[2][2]);k++) {
      if(!bins.has(k)) bins.set(k,[]);
      bins.get(k).push(tri);
    }
  }
  return (u,v,z)=>{
    let radius=0;
    for(const [a,b,c] of bins.get(bin(z))??[]) {
      if(z<a[2] || z>=c[2]) continue;
      const [d,e]=z<b[2]?[a,b]:[b,c];
      const t=(z-a[2])/(c[2]-a[2]),s=(z-d[2])/(e[2]-d[2]);
      const x=a[0]+t*(c[0]-a[0]),y=a[1]+t*(c[1]-a[1]);
      const dx=d[0]+s*(e[0]-d[0])-x,dy=d[1]+s*(e[1]-d[1])-y;
      const det=u*dy-v*dx;
      if(Math.abs(det)<1e-10) continue;
      const f=(v*x-u*y)/det;
      if(f>=-1e-8 && f<=1+1e-8) radius=Math.max(radius,(x*dy-y*dx)/det);
    }
    return radius;
  };
}

const smooth=x=>{const t=Math.min(1,Math.max(0,x));return t*t*(3-2*t)};
// The waistcoat represents an armhole with a shirt-coloured patch.
// With two stitched jacket sleeves the shirt already exists underneath.
// Omit only disconnected side patches, preserving the centre V.
function openArmholes(mesh,vest,outer,shirtGroup) {
  if(new Set(mesh.sleeveJoins?.filter(j=>j.trunk===outer).map(j=>j.side)).size!==2) return mesh;
  const faces=new Set(),byPoint=new Map();
  mesh.faces.forEach((f,j)=>{
    if(mesh.groups[j]!==shirtGroup || !f.every(i=>mesh.provenance[i].part===vest)) return;
    faces.add(j);
    for(const i of f) {
      if(!byPoint.has(i)) byPoint.set(i,[]);
      byPoint.get(i).push(j);
    }
  });
  const omit=new Set();
  for(const start of faces) {
    const patch=new Set([start]);
    let side=true;
    for(const j of patch) {
      faces.delete(j);
      for(const i of mesh.faces[j]) {
        if(Math.abs(mesh.vertices[i][0])<.055) side=false;
        for(const k of byPoint.get(i)) patch.add(k);
      }
    }
    if(side) for(const j of patch) omit.add(j);
  }
  if(!omit.size) return mesh;
  const keep=(_,j)=>!omit.has(j);
  return {...mesh,faces:mesh.faces.filter(keep),groups:mesh.groups.filter(keep),faceIds:mesh.faceIds.filter(keep)};
}

// A sleeveless base has no join of its own. Match its station names to
// the covered shoulder socket, including columns skipped by a coarser coat.
function coverTank(mesh,parts,shirt,outer) {
  const {torso}=parts,top=parts[shirt];
  if(!torso?.sockets || !top.slots.every((s,i)=>torso.slots[i]===s) ||
    top.slots.length!==torso.slots.length || mesh.sleeveJoins?.some(j=>j.trunk===shirt)) return mesh;
  const ids=new Map(mesh.pointIds.map((id,i)=>[id,i])),hidden=new Set();
  for(const [side,{start,end,mid,half}] of Object.entries(torso.sockets)) {
    if(!mesh.sleeveJoins?.some(j=>j.trunk===outer && j.side===side)) continue;
    for(let r=start-4;r<=end+4;r++) for(let j=mid-half-2;j<=mid+half+4;j++) {
      const slot=top.slots[side==='R'?j:top.slots.length-j];
      const key='/'+torso.stations[r]?.id+'.'+slot;
      if(torso.stations[r] && slot && ids.has(shirt+key))
        hidden.add(ids.get(shirt+key));
    }
  }
  if(!hidden.size) return mesh;
  const keep=(_,j)=>!mesh.faces[j].every(i=>hidden.has(i));
  return {...mesh,faces:mesh.faces.filter(keep),groups:mesh.groups.filter(keep),faceIds:mesh.faceIds.filter(keep)};
}

export function fitLayers(mesh,recipe,{language,value}) {
  if(mesh.layerFit || !language.outer || !recipe.rig || mesh.jacketFit) return mesh;
  const {hipR,shoulderR}=recipe.rig.joints;
  const low=hipR.at[2],span=shoulderR.at[2]-low;
  const parts=Object.keys(recipe.parts);
  const trunk=name=>parts.find(p=>p===name+'_body'||p===name+'_torso');
  const shirt=trunk('top')||trunk('skinTop');
  const order=language.waistcoat?['vest','outer']:['outer'];
  if(!shirt || order.some(k=>!trunk(k))) return mesh;
  const original=mesh;
  if(shirt==='skinTop_torso') mesh=coverTank(mesh,recipe.parts,shirt,trunk('outer'));
  if(language.waistcoat) mesh=openArmholes(mesh,trunk('vest'),trunk('outer'),recipe.parts[shirt].group);
  const under=new Set([shirt]),layerFit={},vertices=mesh.vertices.slice();
  for(const name of order) {
    const panel=trunk(name),group=recipe.parts[panel].group;
    const radius=surface({...mesh,vertices},under);
    const locked=new Set(),neighbors=new Map();
    for(let j=0;j<mesh.faces.length;j++) {
      const face=mesh.faces[j];
      const protect=![group,'Trim','Seam'].includes(mesh.groups[j]) ||
        face.some(i=>mesh.provenance[i].part!==panel);
      for(const i of face) {
        if(mesh.provenance[i].part!==panel) continue;
        if(protect) locked.add(i);
        if(!neighbors.has(i)) neighbors.set(i,new Set());
        for(const k of face) if(k!==i) neighbors.get(i).add(k);
      }
    }
    // openFront walks from the inside back to the opening and returns
    // along the outside. Translate each lining / shell pair together.
    const {slots,fronts,stations}=recipe.parts[panel];
    const pairs=new Map();
    if(fronts) {
      const edge=slots.indexOf(fronts[0]),n=slots.length;
      if(edge<4 || n!==4*edge-2 || slots[n-edge]!==fronts[1]) return original;
      const ids=new Map(mesh.pointIds.map((id,i)=>[id,i]));
      for(const st of stations) {
        const at=k=>ids.get(panel+'/'+st.id+'.'+slots[(k+n)%n]);
        for(const sign of [1,-1]) for(let j=0;j<edge-2;j++) {
          const a=at(sign*j),b=at(sign*(n/2-j));
          if(neighbors.has(a)&&neighbors.has(b)&&!locked.has(b)) pairs.set(a,b);
        }
      }
    }
    const target=(name==='vest'?2:language.outer.cloth==='leather'?5:3)+2*(value??.5);
    const samples=new Map();
    for(const i of neighbors.keys()) {
      if(fronts && !pairs.has(i)) continue;
      if(locked.has(i)||/\/(back$|tip$|neckline\.)/.test(mesh.pointIds[i])) continue;
      const [x,y,z]=vertices[i],r=Math.hypot(x,y),h=(z-low)/span;
      if(fronts && recipe.parts.outerPocketR && y>0) continue;
      const weight=smooth((h-.12)/.14)*smooth((1-h)/.16)*(y>0?smooth((Math.abs(x)-.035)/.045):1);
      if(!weight || r<.04) continue;
      const u=x/r,v=y/r,inner=radius(u,v,z);
      if(!inner) continue;
      const gap=(r-inner)*1000;
      samples.set(i,{u,v,gap,weight,shift:Math.min(12,Math.max(0,target-gap))});
    }
    if(!samples.size) return original;
    // Spread corrections along the panel without shrinking the tightest point.
    for(let pass=0;pass<3;pass++) {
      const next=new Map();
      for(const [i,p] of samples) {
        let sum=0;
        for(const k of neighbors.get(i)) sum+=samples.get(k)?.shift??0;
        next.set(i,Math.max(p.shift,sum/neighbors.get(i).size));
      }
      for(const [i,s] of next) samples.get(i).shift=s;
    }
    let before=0,after=0,max=0,moved=0;
    for(const [i,{u,v,gap,weight,shift}] of samples) {
      const mm=shift*weight;
      if(gap<-.01) before++;
      if(gap+mm<-.01) after++;
      if(!mm) continue;
      for(const k of pairs.has(i)?[i,pairs.get(i)]:[i]) {
        const [x,y,z]=vertices[k];
        vertices[k]=[x+u*mm/1000,y+v*mm/1000,z];
      }
      max=Math.max(max,mm);
      moved++;
    }
    layerFit[name]={samples:samples.size,target,moved,before,after,maxMm:Math.round(max*10)/10};
    under.add(panel);
  }
  return {...mesh,vertices,layerFit};
}
