// Gather a zipped shell into its own rib band. The two pieces are sampled
// at different heights and the shell has extra fold rows between body rows.
const mix=(a,b,t)=>a.map((x,k)=>x+(b[k]-x)*t);
const smooth=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t)};
export function fitJacket(mesh,{parts}) {
  const {outer_torso:coat,outerRib_waist:rib,outerZipTape:tape,outerZipTeeth:teeth,torso}=parts;
  if(!coat?.fronts || !rib?.fronts || !tape || !teeth || mesh.jacketFit ||
     !['R','L'].every(side=>mesh.sleeveJoins?.some(j=>j.trunk==='outer_torso' && j.side===side))) return mesh;
  const slots=coat.slots, edge=slots.indexOf(coat.fronts[0]), n=slots.length;
  if(edge<6 || n!==4*edge-2 || rib.slots.length!==n ||
     !coat.fronts.every((s,i)=>s===rib.fronts[i])) return mesh;
  if(rib.slots.some((slot,i)=>slot!==slots[i]) || !torso ||
     tape.slots.length!==4 || teeth.slots.length!==4) return mesh;
  const names=new Set(torso.stations.map(s=>s.id));
  const rows=coat.stations.flatMap((s,i)=>names.has(s.id)?[i]:[]);
  if(rows.length!==tape.stations.length || rows.length!==teeth.stations.length || rows.length<3) return mesh;
  const start=rows[0], stop=rows.find(i=>coat.stations[i].id==='st2');
  if(!start || !(stop>start+1)) return mesh;
  const band=rib.stations.findIndex(s=>s.id==='st3');
  if(band<0) return mesh;

  const ids=new Map(mesh.pointIds.map((s,i)=>[s,i]));
  const id=(name,r,c)=>ids.get(name+'/'+parts[name].stations[r].id+'.'+parts[name].slots[c]);
  const at=(r,c)=>id('outer_torso',r,c);
  const P=mesh.vertices, vertices=P.slice(), clothPins=[...(mesh.clothPins??[])];
  // The folded band's slot numbers no longer match its original tube.
  // Share the centre-front spine blend across each horizontal ring.
  for(let r=0;r<rib.stations.length;r++) {
    const center=id('outerRib_waist',r,edge);
    for(let c=0;c<n;c++) if(c!==edge)
      clothPins.push([id('outerRib_waist',r,c),[center],[1]]);
  }
  for(let c=0;c<n;c++) {
    const anchor=id('outerRib_waist',band,c);
    const base=P[anchor], high=P[at(stop,c)];
    if(!base || !high || high[2]<=base[2]) return mesh;
    for(let r=0;r<stop;r++) {
      const i=at(r,c), t=Math.max(0,(r-start)/(stop-start));
      const target=mix(base,high,t);
      // Keep the turn inside the band and fade into the authored chest.
      if(r<start) {
        vertices[i]=mix(P[i],base,r/start);
        vertices[i][2]=base[2]-.002*(start-r)/start;
      } else {
        const v=mix(target,P[i],smooth(t)*.65);
        // Allow the fabric to round over the base layer above the cinch.
        const ease=.065*Math.sin(Math.PI*t);
        v[0]+=ease*(v[0]-P[at(r,edge)][0]*Math.sign(v[0]));
        v[1]+=ease*v[1];
        v[2]=target[2];
        vertices[i]=v;
      }
      // Retain the underarm lift at the sides as the cloth leaves the band.
      const w=smooth(t);
      clothPins.push([i,[anchor,i],[1-w,w]]);
    }
  }
  // The original tape was cut before gathering. Re-seat both strips at
  // the new opening and carry nearby cloth with the same centre weights.
  for(const [j,r] of rows.entries()) {
    const mid=mix(vertices[at(r,edge)],vertices[at(r,n-edge)],.5);
    for(const name of ['outerZipTape','outerZipTeeth']) {
      const part=parts[name];
      const origin=part.stations[j].points[part.slots[0]];
      const delta=[0,mid[1]-origin[1]-(name==='outerZipTape' ? .0033 : .0029),mid[2]-origin[2]];
      for(const slot of part.slots) {
        const i=ids.get(name+'/'+part.stations[j].id+'.'+slot);
        vertices[i]=P[i].map((v,k)=>v+delta[k]);
        if(j===0) clothPins.push([i,[id('outerRib_waist',band,edge)],[1]]);
      }
      if(j===0) {
        const i=ids.get(name+'/back');
        vertices[i]=P[i].map((v,k)=>v+delta[k]);
      }
    }
  }
  for(let r=start;r<=rows.at(-1);r++) {
    const j=rows.findIndex(k=>k>=r);
    const anchor=id('outerZipTape',j,0);
    for(const sign of [1,-1]) for(let k=0;k<edge*.4;k++) {
      const w=1-smooth((k-2)/(edge*.4-2));
      for(const col of [edge+k,edge-1-k]) {
        const i=at(r,(n+sign*col)%n);
        clothPins.push([i,[anchor,i],[w,1-w]]);
      }
    }
  }
  // Fixed, closed outfit only, like visibleSleeves. Retain a shirt overlap
  // inside the rib band and its original vertices for rig and pin indices.
  const waist=P[id('outerRib_waist',band,edge)][2];
  const lower=P[id('outerRib_waist',1,edge)][2];
  const cut=(waist+lower)/2;
  // The rib has a narrow centre opening below the last tooth.
  const halfTape=Math.abs(P[id('outerZipTape',0,0)][0]);
  const keep=mesh.faces.map(f=>!f.every(i=>{
    if(mesh.provenance[i].part!=='top_body') return false;
    const [x,y,z]=P[i];
    return z>(y>0 && Math.abs(x)<halfTape ? waist : cut);
  }));
  const visible=(_,i)=>keep[i];
  return {...mesh,vertices,clothPins,jacketFit:true,faces:mesh.faces.filter(visible),
    faceIds:mesh.faceIds.filter(visible),groups:mesh.groups.filter(visible)};
}
