// Add loops to the existing belt. Each end follows the belt's own rig
// and the cloth shares the trouser print. Tuck is optional for inspection.
export function fitTrousers(mesh,recipe,{tuck=false}={}) {
  const belt=recipe.parts.belt_bottom;
  if(mesh.tailoring || !belt || !recipe.parts.bottom_pelvis || !recipe.parts.bottom_legR || !recipe.parts.bottom_legL || belt.stations.length<4) return mesh;
  const ids=new Map(mesh.pointIds.map((id,i)=>[id,i]));
  const n=belt.slots.length;
  const at=(row,j)=>ids.get('belt_bottom/'+belt.stations.at(row).id+'.'+belt.slots[(j+n)%n]);
  const vertices=mesh.vertices.slice(),provenance=mesh.provenance.slice(),pointIds=mesh.pointIds.slice();
  const faces=mesh.faces.slice(),groups=mesh.groups.slice(),faceIds=mesh.faceIds.slice();
  const clothPins=[...(mesh.clothPins??[])];
  const low=vertices[at(0,0)][2],high=vertices[at(-1,0)][2];
  const width=vertices[at(2,Math.round(n/4))][0];
  const top=recipe.parts.top_body;
  if(tuck && top?.slots.length===n) {
    for(const row of top.stations) top.slots.forEach((slot,j)=>{
      const i=ids.get('top_body/'+row.id+'.'+slot);
      if(i==null) return;
      const p=vertices[i], source=at(-2,j), q=vertices[source];
      const t=Math.min(1,Math.max(0,(high+.043-p[2])/.049));
      if(!t) return;
      const blend=t*t*(3-2*t);
      const radius=.934-.20*Math.min(1,Math.max(0,(high-p[2])/(high-low)));
      vertices[i]=[p[0]+(radius*q[0]-p[0])*blend,p[1]+(radius*q[1]-p[1])*blend,p[2]];
      clothPins.push([i,[source,i],[blend,1-blend]]);
    });
  }
  const start=faces.length;
  for(const fraction of [4,11,17,24,31,37,44]) {
    const j=Math.round(n*fraction/48);
    const a=vertices[at(2,j-1)],b=vertices[at(2,j+1)];
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const dx=(b[0]-a[0])/len,dy=(b[1]-a[1])/len;
    let prev;
    for(const [row,dz,lift] of [[0,-.008,-.006],[0,-.004,.002],[2,0,.003],[-3,0,.003],[-1,.003,.002],[-1,.006,-.006]]) {
      const source=at(row,j),[x,y,z]=vertices[source];
      const next=[-1,0,1].map(side=>{
        const v=vertices.length,id='bottom_pelvis/loop.'+v;
        const w=side*.007, d=lift+(side===0?.001:0);
        vertices.push([x+w*dx-d*dy,y+w*dy+d*dx,z+dz]);
        pointIds.push(id);
        provenance.push({id,part:'bottom_pelvis',mix:[source],layer:1,anchor:id});
        clothPins.push([v,[source],[1]]);
        return v;
      });
      if(prev) for(let k=0;k<2;k++) {
        faces.push([prev[k],next[k],prev[k+1]],[prev[k+1],next[k],next[k+1]]);
        groups.push('Bottom','Bottom');
        faceIds.push('loop/'+faces.length+'.a','loop/'+faces.length+'.b');
      }
      prev=next;
    }
  }
  return {...mesh,vertices,provenance,pointIds,faces,groups,faceIds,clothPins,
    tailoring:{low:low*1000,width:width*1000,loopIndices:(faces.length-start)*3}};
}
