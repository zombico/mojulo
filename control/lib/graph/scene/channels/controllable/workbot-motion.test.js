import { it, expect } from 'vitest';
import * as THREE from '../../../../../public/vendor/three/three.core.min.js';
import { workbotFigure } from '../../../workbots/index.js';
import { syncWorkbot } from './workbot-motion.js';

function stage(card) {
  const fig=workbotFigure({card});
  const rig={fig,boneMeshes:fig.bones.map(()=>new THREE.Mesh())};
  const rock=card==='drake' ? {lift:1.1,count:3,gap:.5,hold:.5} : {lift:.9,hold:.35};
  const e={rule:{foe:{rock}},body:{scale:1.1},transform:{pos:[0,0,0],heading:-Math.PI/2}};
  function draw(t,n=0){
    e.foeRock=t===undefined ? null : {t,n,lift:rock.lift};
    const before=JSON.stringify(e);
    for(const m of rig.boneMeshes) m.matrix.identity();
    syncWorkbot(THREE,e,rig);
    expect(JSON.stringify(e)).toBe(before);
    return rig.mechanism.meshes;
  }
  return {draw,e};
}
it('rolls the treads with travel, stops while braced and grips with opposing fingers',()=>{
  const {draw,e}=stage('bulwark');
  draw();
  e.transform.pos[1]=-.42*e.body.scale;
  const m=draw(), wheel=m.axle1.matrix.clone();
  expect(wheel.elements[6]).toBeCloseTo(-Math.sin(1));
  draw(.2);
  expect(m.axle1.matrix.equals(wheel)).toBe(true);
  expect(m.armRUpper.matrix.equals(m.armRLower.matrix)).toBe(false);
  expect(m.armLUpper.matrix.equals(m.armRUpper.matrix)).toBe(false);
  draw(.9);
  expect(m.armR.matrix.elements[6]).toBeGreaterThan(.95);
  draw();
  expect(m.armRUpper.matrix.equals(new THREE.Matrix4())).toBe(true);
});
it('chases from the lowest fin to the jaw and pulses at all three shots',()=>{
  const {draw}=stage('drake');
  const m=draw(.42);
  expect(m.fin2.material.color.g).toBeGreaterThan(m.fin1.material.color.g);
  expect(m.fin1.material.color.g).toBeGreaterThan(m.fin0.material.color.g);
  for(let n=1;n<=3;n++){
    const t=1.1+(n-1)*.5;
    draw(t,n);
    const snap=m.jaw.matrix.elements[6];
    draw(t+.23,n);
    expect(snap).toBeLessThan(m.jaw.matrix.elements[6]);
  }
  draw();
  expect(m.fin0.material.color.g).toBe(1);
  expect(m.jaw.matrix.equals(new THREE.Matrix4())).toBe(true);
});
