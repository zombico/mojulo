import { expect, it } from 'vitest';
import { heroTape, draftTank, tankGrade } from './hero-sizing.js';

function fixture(scale=1) {
  const vertices = [], faces = [], provenance = [];
  const box = (part,r) => {
    const base = vertices.length;
    for (const z of [.6,1.6]) for (const [x,y] of [[-r,-r],[r,-r],[r,r],[-r,r]]) {
      vertices.push([x*scale,y*scale,z*scale]);
      provenance.push({part});
    }
    for (let i=0;i<4;i++) {
      const a = base+i, b = base+(i+1)%4;
      faces.push([a,b,b+4],[a,b+4,a+4]);
    }
  };
  box('torso',.1);
  box('top_torso',.18);
  box('upperArmR',.25);
  const joints = {navel:[0,0,1.1],hipR:[.08,0,.9],neckHub:[0,0,1.4],
    shoulderL:[-.16,0,1.36],shoulderR:[.16,0,1.36]};
  return [{vertices,faces,provenance}, {joints:Object.fromEntries(Object.entries(joints)
    .map(([k,v])=>[k,{at:v.map(x=>x*scale)}]))}];
}

it('measures the skin under the outfit in cm at either scale',()=>{
  for (const s of [1,1.2]) {
    const tape = heroTape(...fixture(s));
    expect(tape.girth).toEqual({bust:80*s,waist:80*s,hip:80*s});
    expect(tape.crest.half_cm).toBeCloseTo(16*s);
  }
  expect(heroTape(null,null)).toBeNull();
  const [mesh,rig] = fixture();
  mesh.faces = [];
  expect(heroTape(mesh,rig)).toBeNull();
});

it('keeps each grade independent and leaves at least 4 cm of room',()=>{
  const t = heroTape(...fixture());
  expect(tankGrade(t).code).toBe('84-84-84');
  t.girth.hip = 80.1;
  expect(tankGrade(t).code).toBe('84-84-88');
  expect(tankGrade(t).ease.hip).toBe(7.9);
});

it('matches front and back seams',()=>{
  const {front,back,grade} = draftTank(heroTape(...fixture()));
  for (const edge of ['shoulderR','shoulderL','sideR','sideL']) {
    const points = p => p.edges[edge].map(i=>p.outline[i]);
    expect(points(front)).toEqual(points(back));
  }
  expect(grade.finished.hip).toBe(84);
});
