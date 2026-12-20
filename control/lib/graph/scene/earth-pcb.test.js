import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {prepareApron} from '../rupa/apron.js';
import {worldDefinition,runWorld} from './world-clock.js';

const pcb=JSON.parse(readFileSync(new URL('../../../../docs/Engine-4-PCB.json',import.meta.url)));
it('keeps Sky upstream of physical evolution and WebGPU downstream of it',()=>{
  const sections=new Map(pcb.sections.map(s=>[s.id,s]));
  expect(sections.get('S').phase).toBe('authoring');
  expect(sections.get('C').track).toBe('Earth');
  expect(sections.get('G').target).toBe('WebGPU');
  for(const {source,destination,access} of pcb.connections){
    const [a,out]=source.split('.'),[b,input]=destination.split('.');
    expect(sections.get(a).outputs).toContain(out);
    expect(sections.get(b).inputs).toContain(input);
    expect(a).not.toBe('G');
    if(b==='G')expect(access).toBe('read-only');
  }
  expect(pcb.connections.map(e=>e.source+'>'+e.destination)).toEqual(expect.arrayContaining([
    'S.world_spec>C.world_spec','S.preservation_tests>C.preservation_tests',
    'S.accepted_art_direction>G.accepted_art_direction','C.next_world>C.world','C.next_world>G.next_world'
  ]));
});

it('repainting a packed liquid cannot change a breach, but changing its physical load can',()=>{
  const apron=prepareApron({nx:48,ny:32,cell:.125,west:-2.9375,north:-.9375,
    column:13,height:.22,thickness:.036,head:.1265});
  apron.panels=apron.materials[0].bars.map((_,i)=>({box:[-1.33,-1.29,-5,-.875],rows:[2+i]}));
  const scene={participants:[{id:'A',role:'pilot',support:'floor',at:[0,-5.95,0],rows:[0],heading:0}],
    participantWorld:{apron,gate:{box:[2,3,4,5],rows:[1],lift:4,top:4},
      height:1.85,radius:.32,bounds:[-7,7,-8,8],blocks:[],pool:[1,2,3,4]}};
  const painted=structuredClone(scene);
  for(const l of painted.participantWorld.apron.liquids)l.look={pigment:[1,0,1]};
  expect(painted).not.toEqual(scene);
  expect(worldDefinition(painted)).toEqual(worldDefinition(scene));
  function observe(input,depth){
    const clock=runWorld(input);
    clock.restart({depth});
    return [60,180,120].map(n=>{
      clock.advance(n,t=>({y:t>=150?1:0}));
      return clock.read(true);
    });
  }
  const flood=observe(scene,.1272);
  expect(observe(painted,.1272)).toEqual(flood);
  expect(flood.at(-1).report.failed).toBeGreaterThan(0);
  expect(observe(painted,0).at(-1).report.failed).toBe(0);
});
