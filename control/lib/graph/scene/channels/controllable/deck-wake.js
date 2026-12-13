// Render-only deck dressing. One dynamic triangle batch including airborne grit.
export function deckWake(THREE,scene,world,solve,envelope,reduced) {
  const props=[], colliders=[];
  for(const zone of world.camera.rule.zones||[]) {
    const d=zone.deck;
    if(!d) continue;
    for(const [a,b,lo,hi] of [...d.spans,...(d.walls||[])])
      colliders.push({min:[-2,a,lo],max:[2,b,hi]});
    for(const [a,b,,z] of d.spans) {
      for(let i=0;i<Math.floor((b-a)*4);i++) {
        const y=a+.12+i*.25, seed=Math.sin(y*237)*.5+.5;
        props.push({pos:[.68,y,z+.06],left:a,right:b,kind:i%7===2?'loose':'dust',mass:.56+.6*seed,seed});
      }
      // A narrow striped survey ribbon behind the running lane.
      if(b-a>3) props.push({pos:[-1.32,b-.32,z+.66],kind:'cloth',mass:.6});
    }
  }
  if (!props.length) return {pulse(){},draw(){}};
  const field=solve(envelope,props,{colliders,n:12});
  const geo=new THREE.BufferGeometry(), capacity=4096;
  const xyz=new THREE.BufferAttribute(new Float32Array(capacity*3),3);
  const rgb=new THREE.BufferAttribute(new Float32Array(capacity*3),3);
  geo.setAttribute('position',xyz); geo.setAttribute('color',rgb);
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.name='deck-wake';scene.add(mesh);
  const color=new THREE.Color();
  let n=0;
  function quad(x,a,b,c,d,tint) {
    if(n+6>capacity) return;
    color.setHex(tint);
    for(const v of [a,b,c,a,c,d]) {
      xyz.setXYZ(n,x,v[0],v[1]);rgb.setXYZ(n++,color.r,color.g,color.b);
    }
  }
  function pulse(at,q) {
    const p=world.byId[world.pilotId];
    if (!p || Math.abs(p.transform.pos[1]-at[1])>22 || q<.09) return;
    field.emit(at,q*(reduced?.matches ? .3 : 1),world.time);
  }
  function draw() {
    n=0;
    const pilot=world.byId[world.pilotId];
    field.advance(world.time);
    if(pilot) for(const r of props) {
      const [x,y,z]=r.pos;
      if(Math.abs(y-pilot.transform.pos[1])>16) continue;
      const v=field.sample(r,world.time);
      if(r.kind==='cloth') {
        quad(x,[y-.018,z-.62],[y+.018,z-.62],[y+.018,z+.2],[y-.018,z+.2],0x536d88);
        let a=[y,z+.15],b=[y,z+.03];
        for(let i=1;i<=6;i++) {
          const u=i/6, Y=y-.53*u+v.y*u*.24, Z=z+.15-.15*u*u+(v.y+.52*v.x)*u*u*.78;
          const c=[Y,Z], d=[Y,Z-.12+.04*u];
          quad(x+.02,a,b,d,c,i===2||i===5?0xffebb7:0xd66133);
          a=c;b=d;
        }
      } else {
        const dust=r.kind==='dust';
        if(dust && v.z<.008) continue;
        const Y=Math.max(r.left+.05,Math.min(r.right-.05,y+v.y)),Z=z+v.z,w=dust?Math.min(.026,v.z*.27):.047;
        quad(x,[Y-w,Z],[Y,Z-w*.64],[Y+w,Z],[Y+w*.35,Z+w*.73],
          dust?(r.seed>.5?0xb9d3d9:0x8599ac):0x607d96);
      }
    }
    geo.setDrawRange(0,n); xyz.needsUpdate=rgb.needsUpdate=true;mesh.visible=n>0;
  }
  return {pulse,draw};
}
