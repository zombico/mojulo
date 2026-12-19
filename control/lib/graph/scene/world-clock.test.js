import {it,expect} from 'vitest';
import {prepareApron} from '../rupa/apron.js';
import {tickClock,runWorld,worldDefinition} from './world-clock.js';
import {observeWorld} from './world-attachment.js';
import {bindPose} from './participant-world.js';

function fixture(){
  const apron=prepareApron({nx:48,ny:32,cell:.125,west:-2.9375,north:-.9375,
    column:13,height:.22,thickness:.036,head:.1265});
  apron.panels=apron.materials[0].bars.map((_,i)=>({box:[-1.33,-1.29,-5,-.875],rows:[2+i]}));
  return {participants:[{id:'A',role:'pilot',support:'floor',at:[0,-5.95,0],rows:[0],heading:0,yawOffset:0}],
    participantWorld:{apron,gate:{box:[2,3,4,5],rows:[1],lift:4,top:4},
      height:1.85,radius:.32,bounds:[-7,7,-8,8],blocks:[],pool:[1,2,3,4]}};
}
const walk=i=>({y:i>=150?1:0});

it('runs solely on physical data and projects an already broken barrier on first attach',()=>{
  const scene=fixture(),definition=worldDefinition(scene);
  expect(JSON.stringify(definition)).not.toMatch(/"rows"|"look"|"proxyRows"/);
  const clock=runWorld(definition);
  clock.restart({sea:true});
  clock.advance(300,walk);
  const before=clock.read(true);
  const rows=new Float32Array(34*12),draw=bindPose(scene,rows);
  const a=observeWorld(clock);
  draw(a.revision);
  expect(rows[26]).toBeLessThan(0);
  expect(rows[1]).toBeCloseTo(before.people[0].transform.pos[1]);
  a.swap();
  a.revision.people[0].transform.pos[1]=100;
  a.revision.depth.fill(-1);
  a.revision.marks.length=0;
  expect(clock.read(true)).toEqual(before);
  const b=observeWorld(clock);
  b.walkTo(360);
  expect(b.marks).toHaveLength(7);
  expect(b.revision.report.plants).toBe(7);
  expect(scene.participantWorld.apron.panels[0].down).toBeUndefined();
  b.restart({});
  draw(b.revision);
  expect(rows[26]).toBe(0);
  expect(b.marks).toHaveLength(0);
});

it('retains fractional time across attachment, catches up and only resets explicitly',()=>{
  const w=runWorld(fixture());
  w.elapsed(1/120);
  const view=observeWorld(w);
  view.step(1/120,0,0);
  expect(w.tick).toBe(1);
  view.step(.5,0,0);
  expect(w.tick).toBe(31);
  w.elapsed(1/120);
  w.restart({});
  w.elapsed(1/120);
  expect(w.tick).toBe(0);
  expect(()=>w.elapsed(NaN)).toThrow();
  expect(()=>w.advance(-1)).toThrow();
});

it('uses the same input tick sequence at every cadence',()=>{
  for(const hz of [24,30,60,90,120,144]){
    const moves=[];
    const c=tickClock({step:(dt,x,y)=>moves.push([dt,y])});
    for(let f=0;f<6*hz;f++)c.elapsed(1/hz,walk);
    expect(moves).toEqual(Array.from({length:360},(_,i)=>[1/60,i>=150?1:0]));
  }
});

it('a drain preserves wet soles and existing marks, then ordinary time expires them',()=>{
  const clock=runWorld(fixture());
  clock.restart({depth:.1272});
  clock.advance(240,walk);
  expect(clock.read().report.plants).toBeGreaterThan(0);
  expect(clock.read().marks.length).toBe(0);
  clock.advance(120,i=>({...walk(i),drainTray:i===240?true:undefined}));
  const r=clock.read();
  expect(r.report.volume).toBe(0);
  expect(r.marks.length).toBeGreaterThan(0);
  expect(r.marks.every(m=>m.born>4)).toBe(true);
  clock.advance(1,()=>({drainTray:true}));
  expect(clock.read().marks).toEqual(r.marks);
  clock.advance(600);
  expect(clock.read().marks).toEqual([]);
  expect(clock.read().report.failed).toBe(32);
});

it('rejects an ambiguous fill and drain without changing the revision',()=>{
  const clock=runWorld(fixture());
  const before=clock.read(true);
  expect(()=>clock.advance(1,()=>({drainTray:true,addDepth:.01}))).toThrow('Invalid tray drain');
  expect(clock.read(true)).toEqual(before);
});
