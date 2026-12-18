// Final rest-mesh pass for the fitted wardrobe. Dimensions relative to
// half the shoulder span, with +y facing the front.
export function fitNeckline(mesh,recipe,style) {
  const [span,,base]=recipe.rig.joints.shoulderR.at;
  const trunk=recipe.parts.top_body?'top_body':'top_torso';
  const suit=style==='suit', dress=style==='sundress', blouse=style==='blouse';
  const vertices=mesh.vertices.slice(), pointIds=mesh.pointIds.slice();
  const provenance=mesh.provenance.slice(), clothPins=[...mesh.clothPins];
  const faces=[], groups=[], faceIds=[], rim=new Map();
  const panels=[];
  function add(p,mix,w) {
    const i=vertices.length, part=provenance[mix[0]].part, id=part+'/neckline.'+i;
    vertices.push(p);
    pointIds.push(id);
    provenance.push({id,layer:1,part,mix,anchor:id});
    clothPins.push([i,mix,w]);
    return i;
  }
  function face(f,g,id) {
    faces.push(f); groups.push(g); faceIds.push(id??'neckline/'+faces.length);
  }
  function clearance(i) {
    const [x,y,h]=vertices[i], z=(h-base)/span, u=Math.abs(x)/span;
    const outer=provenance[i].part==='outer_body';
    const back=(outer ? .42 : suit ? .32 : .41)-z;
    if(y<=0) return back;
    const neck=dress ? -.32+1.76*u*u : blouse ? -.24+1.55*u : suit ? .07+.75*u : -.01+2.35*u*u;
    const front=outer ? Math.min((u-.16)*2.75-.56,neck+.05) : neck;
    return Math.min(back,front-z);
  }
  // Match the loft grids from the shoulder down. The hem may add rows
  // below the torso, so align from the top. Leave the placket and lower
  // lapels at their authored depth to keep the studs seated.
  const contact=new Map(), rimTargets=new Map();
  const ramp=x=>Math.max(0,Math.min(1,x));
  const torso=recipe.parts.torso;
  if(torso) {
    const ids=new Map(pointIds.map((id,i)=>[id,i]));
    for(const name of [trunk,'outer_body']) {
      const panel=recipe.parts[name];
      if(panel?.slots.length!==torso.slots.length) continue;
      const gap=span*(name==='outer_body' ? .068 : suit ? .027 : .031);
      for(let row=1;row<=Math.min(torso.stations.length,panel.stations.length);row++) {
        torso.slots.forEach((slot,j)=>{
          const skin=ids.get('torso/'+torso.stations.at(-row).id+'.'+slot);
          const i=ids.get(name+'/'+panel.stations.at(-row).id+'.'+panel.slots[j]);
          if(skin==null || i==null) return;
          const p=vertices[i], q=vertices[skin];
          const distance=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
          const height=ramp(((p[2]-base)/span+.23)/.5);
          const flank=p[1]>0 ? ramp((Math.abs(p[0])/span-.12)/.23) : 1;
          const t=height*(suit?height:1)*flank*ramp((1.02-Math.abs(p[0])/span)/.35);
          if(!t || distance<gap) return;
          const blend=t*(1-gap/distance);
          vertices[i]=p.map((v,k)=>v+(q[k]-v)*blend);
          clothPins.push([i,[skin,i],[blend,1-blend]]);
          contact.set(i,{skin,t});
        });
      }
    }
  }
  const cut=new Map();
  function crossing(a,b) {
    if(a>b) return crossing(b,a);
    const key=a+'/'+b;
    if(cut.has(key)) return cut.get(key);
    const t=clearance(a)/(clearance(a)-clearance(b));
    const i=add(vertices[a].map((v,k)=>v+t*(vertices[b][k]-v)),[a,b],[1-t,t]);
    if(!suit && contact.has(a) && contact.has(b)){
      const ca=contact.get(a), cb=contact.get(b);
      const A=vertices[ca.skin],B=vertices[cb.skin];
      const fade=Math.min(ca.t,cb.t);
      rimTargets.set(i,{target:A.map((v,k)=>v+(B[k]-v)*t),fade});
    }
    cut.set(key,i);
    return i;
  }
  function turn(i) {
    if(rim.has(i)) return rim.get(i);
    const [x,y,z]=vertices[i], outer=provenance[i].part==='outer_body';
    const t=outer ? .94 : .91;
    const inside=[x*t,y*t,z-span*.045];
    const roll=rimTargets.get(i);
    if(roll) for(let k=0;k<3;k++) inside[k]+=(roll.target[k]-inside[k])*roll.fade;
    const j=add(inside,[i],[1]);
    rim.set(i,j);
    return j;
  }
  // Remove a whole stud if its upper edge would be above the opening.
  const unsupported=new Set();
  for(let i=0;i<mesh.vertices.length;i++) {
    const part=provenance[i].part;
    if(part.startsWith('stud.'+trunk+'.') && clearance(i)<.02) unsupported.add(part);
  }
  mesh.faces.forEach((f,k)=>{
    const part=provenance[f[0]].part;
    if(unsupported.has(part)) return;
    if(/^(topRib|topCollarFall|topCollar|outerCollar)_neck$/.test(part)) return;
    const outer=part==='outer_body';
    if((part!==trunk&&!outer)||!f.every(i=>provenance[i].part===part))
      return face(f,mesh.groups[k],mesh.faceIds[k]);
    if(f.some(i=>pointIds[i]===part+'/tip')) return;
    if(suit && outer && f.every(i=>vertices[i][1]>0)) {
      panels.push(f);
    }
    const poly=[], ends=[];
    for(let n=0;n<3;n++) {
      const a=f[n], b=f[(n+1)%3], keep=clearance(a)>=0;
      if(keep) poly.push(a);
      if(keep!==(clearance(b)>=0)) {
        const v=crossing(a,b);
        poly.push(v); ends[keep?0:1]=v;
      }
    }
    // The crew tee's turned bottom edge is self fabric.
    const selfHem=style==='casual' && mesh.groups[k]==='Trim';
    const group=outer?'Outer':selfHem?'Top':mesh.groups[k];
    for(let j=2;j<poly.length;j++)
      face([poly[0],poly[j-1],poly[j]],group,mesh.faceIds[k]+(j>2?'.cut':''));
    if(ends.length) {
      const [a,b]=ends;
      face([b,a,turn(a)],group);
      face([b,turn(a),turn(b)],group);
    }
  });

  // Project a folded strip onto the original front triangles. The same
  // barycentric blend drives both skeletal weights and pose corrections.
  function anchor(part,x,z,lift) {
    const X=x*span,Z=base+z*span;
    let hit;
    for(const f of panels) {
      const [a,b,c]=f.map(i=>vertices[i]);
      const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
      if(Math.abs(d)<1e-12) continue;
      const u=((b[2]-c[2])*(X-c[0])+(c[0]-b[0])*(Z-c[2]))/d;
      const v=((c[2]-a[2])*(X-c[0])+(a[0]-c[0])*(Z-c[2]))/d;
      const w=1-u-v;
      if(Math.min(u,v,w)<-1e-6) continue;
      const y=u*a[1]+v*b[1]+w*c[1];
      if(!hit || y>hit.y) hit={f,y,weights:[u,v,w]};
    }
    if(!hit) throw Error('Missing collar support '+[part,x,z]);
    return add([X,hit.y+span*lift,Z],hit.f,hit.weights);
  }
  function fold(part,sign,rows) {
    const group=part===trunk?'Collar':'Lapel';
    let prev;
    for(const [x,z,u,h] of rows) {
      const next=[anchor(part,sign*x,z,.021),anchor(part,sign*(x+u)/2,(z+h)/2,.033),anchor(part,sign*u,h,.012)];
      if(prev) for(let j=0;j<2;j++) {
        const a=[prev[j],next[j],prev[j+1]], b=[next[j],next[j+1],prev[j+1]];
        face(sign===-1?a:a.reverse(),group);
        face(sign===-1?b:b.reverse(),group);
      }
      prev=next;
    }
  }
  if(suit) for(const side of [-1,1]) {
    fold('outer_body',side,[
      [.47,.29,.59,.23],[.43,.18,.69,.10],[.40,.11,.56,.065],
      [.39,.08,.69,.04],[.35,-.04,.56,-.15],[.29,-.21,.44,-.32],
      [.21,-.43,.29,-.50],[.15,-.58,.22,-.63],[.066,-.82,.073,-.83],
    ]);
    fold(trunk,side,[[.24,.28,.44,.29],[.15,.17,.43,.18],[.04,.035,.35,-.035],[.23,-.17,.26,-.18]]);
  }
  return {...mesh,vertices,provenance,pointIds,faces,groups,faceIds,clothPins};
}
