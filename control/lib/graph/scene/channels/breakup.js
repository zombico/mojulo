// One shared pool for all authored collapses in a scene. Analytic trajectories
// use the runner's clock, so a paused frame never advances the debris.
export function breakupEffects(THREE, scene) {
  let particles, age, count;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 192);
  mesh.name = 'Breakup fragments';
  mesh.visible = mesh.frustumCulled = false;
  mesh.raycast = function () {};
  scene.add(mesh);
  const t = new THREE.Object3D(), color = new THREE.Color();
  return function step(active, seconds, cue) {
    if (!active) { particles = null; mesh.visible = false; return; }
    if (cue) {
      age = 0;
      particles = [];
      let seed = cue.seed >>> 0;
      const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      count = Math.floor(192 / cue.impacts.length);
      cue.impacts.forEach(([x,y,z],i) => {
        for (let j=0; j<count; j++) {
          const a = rnd()*Math.PI*2, v = 1+rnd()*6;
          particles.push({ x, y, z, dx: Math.cos(a)*v, dy: Math.sin(a)*v, dz: 2+rnd()*10,
            start: i*cue.seconds/cue.impacts.length + rnd()*.18, life: 1.15+rnd()*1.35,
            size: j%4 ? .045+rnd()*.14 : .45+rnd()*1.35, turn: rnd()*8-4 });
        }
      });
    }
    if (!particles) return;
    let n = 0;
    for (const p of particles) {
      const u = age-p.start;
      if (u < 0 || u >= p.life) continue;
      t.position.set(p.x+p.dx*u,p.y+p.dy*u,p.z+u*(p.dz-4.905*u));
      t.rotation.set(p.turn*u,u*3,p.turn+u);
      const size = p.size*Math.min(1,(p.life-u)*3);
      t.scale.set(size,size*.46,size*.13);
      t.updateMatrix();
      const heat = Math.max(0,1-u/p.life);
      color.setRGB(.07+heat**3*4,.073+heat**5*1.55,.08+.18*heat);
      mesh.setMatrixAt(n,t.matrix);
      mesh.setColorAt(n++,color);
    }
    mesh.count = n;
    mesh.visible = n > 0;
    if (n) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    age += seconds;
    if (!n && age > particles[particles.length-1].start+3) particles = null;
  };
}
