import { safeJson } from '../emit-util.js';

// Draw decoration separately so the controller never treats a lantern, wire or leaf as terrain.
export function mapDecorScript(spec) {
  return `
const stepMapDecor = (() => {
  const { spans, lanterns, leaves, seed } = ${safeJson(spec)};
  if (lanterns && spans.length) {
    const up = new THREE.Vector3(0,1,0);
    const dark = new THREE.MeshBasicMaterial({color:0x513034});
    const light = new THREE.MeshBasicMaterial({color:lanterns});
    const core = new THREE.MeshBasicMaterial({color:0xfff1ae});
    const pole = new THREE.CylinderGeometry(1,1,1,6);
    const ball = new THREE.SphereGeometry(1,10,7);
    // One draw per material across all straight lanes. Each span has 2 poles, 6 wires and 5 hangers.
    const posts = new THREE.InstancedMesh(pole,dark,13*spans.length);
    posts.raycast = function () {};
    const lamps = new THREE.InstancedMesh(ball,light,5*spans.length);
    lamps.raycast = function () {};
    const bands = new THREE.InstancedMesh(ball,core,5*spans.length);
    bands.raycast = function () {};
    const obj = new THREE.Object3D();
    let barIndex=0, lampIndex=0;
    function bar(a,b,w) {
      const dir = b.clone().sub(a);
      obj.position.copy(a).lerp(b,.5);
      obj.scale.set(w,dir.length(),w);
      obj.quaternion.setFromUnitVectors(up,dir.normalize());
      obj.updateMatrix(); posts.setMatrixAt(barIndex++,obj.matrix);
    }
    for (const span of spans) {
      const [a,b] = span.map(p => {
        const foot = new THREE.Vector3(...p), top = foot.clone();
        top.z += 4.1; foot.z -= .35;
        bar(foot,top,.072);
        return top;
      });
      let last = a;
      for(let i=1;i<=6;i++){
        const pt = a.clone().lerp(b,i/6);
        pt.z -= .63*Math.sin(Math.PI*i/6);
        bar(last,pt,.018); last = pt;
        if (i===6) continue;
        const base = pt.clone(); base.z -= .65;
        bar(pt,base,.07);
        obj.quaternion.identity();
        obj.position.copy(pt); obj.position.z -= .35;
        obj.scale.set(.206,.206,.256);
        obj.updateMatrix(); lamps.setMatrixAt(lampIndex,obj.matrix);
        obj.scale.set(.211,.211,.11);
        obj.updateMatrix(); bands.setMatrixAt(lampIndex++,obj.matrix);
      }
    }
    scene.add(posts,lamps,bands);
  }
  if (!leaves) return () => {};
  const shape = new THREE.Shape();
  shape.moveTo(0,-1);
  for(const p of [[-.95,.1],[-.5,.1],[-.62,.65],[-.23,.48],[0,1],[.23,.48],[.62,.65],[.5,.1],[.95,.1],[0,-1]])shape.lineTo(...p);
  const n=230, mesh = new THREE.InstancedMesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({side:THREE.DoubleSide}), n);
  mesh.raycast = function () {};
  let state=seed>>>0;
  const rnd = () => (state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296;
  const parts=Array.from({length:n},(_,i)=>{
    mesh.setColorAt(i,new THREE.Color(leaves[i%leaves.length]));
    return [rnd()*30,rnd()*30,rnd()*13,.52+rnd()*.62,.035+rnd()*.064,rnd()*6.28];
  });
  mesh.frustumCulled=false; scene.add(mesh);
  const obj=new THREE.Object3D(), wrap=(a,d)=>a-d*Math.floor(a/d+.5);
  return ms=>{
    const t=ms*.001, eye=camera.position;
    parts.forEach(([x,y,z,s,r,p],i)=>{
      const u=p+t*s;
      obj.position.set(eye.x+wrap(x-eye.x+.38*t+.65*Math.sin(u),30),eye.y+wrap(y-eye.y+.55*Math.cos(u*1.4),30),eye.z+wrap(z-eye.z-t*s,13));
      obj.rotation.set(u*2.4,.7*Math.sin(u),u*1.6);
      obj.scale.setScalar(r*Math.min(1,Math.max(0,obj.position.distanceTo(eye)-.55)));
      obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;
  };
})();
`;
}
