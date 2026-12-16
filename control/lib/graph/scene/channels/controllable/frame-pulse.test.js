import { it, expect } from 'vitest';
import * as T from '../../../../../public/vendor/three/three.core.min.js';
import { framePulse, driveVector } from './frame-pulse.js';

it('keeps a wake anchor while the pulse cools and clears its history on seek',()=>{
  const holder=new T.Group();
  const j=framePulse(T,{local:[0,0,1],size:.3,len:9},holder);
  expect(j).toMatchObject({kind:'flame',main:true,rad:.3,pulse:true});
  expect(holder.children).toHaveLength(1);
  const u=holder.children[0].material.uniforms;
  j.step(0,0);
  expect(holder.visible).toBe(false);
  j.step(.3,1);
  expect(u.flash.value).toBe(1);
  j.step(.8,1);
  expect(u.flash.value).toBeLessThan(.01);
  j.step(.9,0);
  expect(u.power.value).toBe(0);
  expect(u.heat.value).toBeGreaterThan(0);
  expect(holder.visible).toBe(true);
  j.step(3,0);
  expect(holder.visible).toBe(false);
  j.step(300,1);
  j.step(0,0);
  expect(u.heat.value).toBe(0);
});

it('splits forward, diagonal and lateral burns and reserves violet for assault',()=>{
  const bones=['armUpL','armUpR','thighL','thighR'].map(id=>({id}));
  const rf={fig:{bones},boneMeshes:bones.map(()=>new T.Group())};
  const rig=new T.Group();
  rig.rotation.z=-Math.PI/2;
  rig.add(...rf.boneMeshes);
  const cmd={transform:{heading:0},thrust:1,driveBurn:{x:0,y:-1,z:0,rate:2583,quick:true}};
  const s=driveVector(T,rf,cmd,1,1/60,1);
  const active=()=>s.ports.filter(p=>p.jet.holder.visible);
  expect(s.power).toBe(0);
  expect(active().map(p=>p.side)).toEqual([-1,-1]);
  for(const {jet} of active()){
    const axis=new T.Vector3(0,1,0).applyQuaternion(jet.holder.getWorldQuaternion(new T.Quaternion()));
    expect(axis.y).toBeCloseTo(1);
    expect(jet.holder.children[0].material.uniforms.load.value).toBe(0);
  }
  cmd.driveBurn.x=1;
  driveVector(T,rf,cmd,1.1,1/60,1);
  expect(s.power).toBeGreaterThan(0);
  expect(active()).toHaveLength(2);
  expect(Math.abs(s.dir.y/s.dir.x)).toBeCloseTo(.625);
  cmd.driveBurn.y=0;
  cmd.driveBurn.assault=true;
  driveVector(T,rf,cmd,1.2,1/60,1);
  expect(active()).toHaveLength(0);
  expect(s.assault).toBe(true);
  expect(s.power).toBe(1);
});

it('keeps the plume on the bell lip within 14 degrees of the fixed housing',()=>{
  const mount=new T.Group(),holder=new T.Group();
  mount.add(holder);
  const j=framePulse(T,{size:.3,dir:[0,1,0],local:[0,0,0]},holder);
  const up=new T.Vector3(0,1,0);
  j.step(0,1,new T.Vector3(1,0,0));
  const axis=up.clone().applyQuaternion(holder.quaternion);
  expect(axis.angleTo(up)*180/Math.PI).toBeCloseTo(14);
  expect(holder.position.distanceTo(up.clone().multiplyScalar(.46*.3).addScaledVector(axis,1.46*.3))).toBeLessThan(1e-6);
  j.step(.1,0,new T.Vector3());
  expect(holder.visible).toBe(false);
  expect(up.clone().applyQuaternion(holder.quaternion).angleTo(up)).toBeLessThan(.06);
});
