import {it,expect} from 'vitest';
import {contactFeedback,contactSound,mountFeedback} from './contact-feedback.js';
import {contactMatter,contactResponse} from './contact.js';

const hit={x:1,y:4,z:.8,ny:-1,nz:0,source:'blade',born:1,response:contactResponse(contactMatter.steel,{closing:12})};
it('directs a short kick away from the contact and settles to zero',()=>{
  const p=contactFeedback(hit,1);
  expect(p.dy).toBeLessThan(0);
  expect(p.lamp.pos[1]).toBeLessThan(hit.y);
  expect(contactFeedback(hit,1.04).brace).toBeGreaterThan(0);
  expect(contactFeedback(hit,1.13).lamp).toBeNull();
  expect(contactFeedback(hit,1.22)).toBeNull();
  expect(contactFeedback(hit,.9)).toBeNull();
});
it('reduces flash and removes camera kick without losing the pose',()=>{
  const mild=contactFeedback(hit,1.03,true), full=contactFeedback(hit,1.03);
  expect(mild.lamp.power).toBeLessThan(full.lamp.power);
  expect(Math.hypot(mild.dy,mild.dz)).toBe(0);
  expect(mild.brace).toBe(full.brace);
  expect(contactFeedback({...hit,response:contactResponse(contactMatter.water,{closing:9})},1).lamp).toBeNull();
});
it('produces short, bounded, distinct reproducible transients',()=>{
  const sounds=['glass','steel','concrete','sand','water','timber'].map(id=>{
    const r=contactResponse(contactMatter[id],{closing:8});
    const a=contactSound(r,24000);
    expect(a).toEqual(contactSound(r,24000));
    expect(a.length).toBeLessThan(24000*.4);
    expect(a.every(x=>Math.abs(x)<.4)).toBe(true);
    return a[27];
  });
  expect(new Set(sounds).size).toBe(6);
});
it('routes once per scrape, honors mute and resets after a rewind',()=>{
  const world={time:1,pilotId:'p'};
  let count=0, muted=false;
  const bus={context:{sampleRate:44100,state:'running',createBuffer:()=>({copyToChannel(){}}),
    createBufferSource:()=>({connect(dst){expect(dst).toBe(bus);},start(){count++;}})}};
  const f=mountFeedback(world,contactFeedback,contactSound,()=>muted?null:bus);
  f.accept(hit);f.accept(hit);
  world.time=1.1;
  f.accept({...hit,born:1.1,z:0});
  expect(f.lights()[0].pos[2]).toBe(0);
  expect(count).toBe(1);
  muted=true;world.time=1.5;f.accept({...hit,born:1.5});
  expect(count).toBe(1);
  world.time=.2;
  expect(f.read()).toBeNull();
  muted=false;f.accept({...hit,born:.2});
  expect(count).toBe(2);
  world.pilotId='other';
  expect(f.lights()).toEqual([]);
});
