import { it, expect } from 'vitest';
import { composeLive } from './compose.js';
import { infiltrationRoom } from '../../gameworld/infiltration-room.js';
import { fistPhase } from '../../scene/channels/controllable/contact-acting.js';

const C = composeLive();
function rehearsal(distance, rear=true) {
  const {manifest:m}=infiltrationRoom({feel:'steel-serpents'}, {movement:'stealth-operative', refs:{hero:'coral'}});
  const a=m.entities[0], b=m.entities.find(x=>x.rule.type==='ai');
  for(const k of ['gunplay','carry','knife','loadout','aimView']) delete a.rule[k];
  a.rule.strike='melee';
  delete a.weapon; delete b.weapon;
  a.transform={pos:[0,0,0],heading:0};
  b.transform={pos:[distance,0,0],heading:rear?0:Math.PI};
  b.rule={type:'ai',speed:0,eye:0,turnRate:0};
  const w=C.createWorld({entities:[a,b],camera:m.camera});
  w.pilotId=a.id;
  const tick=(input={})=>C.stepWorld(w,input,1/60,{ground:()=>0});
  for(let i=0;i<20;i++) tick();
  return {w,p:w.byId[a.id],g:w.byId[b.id],tick};
}
it('closes the gap once, turns the pair, then releases into a single knockout',()=>{
  const {p,g,tick}=rehearsal(1.15);
  const initial=g.transform.heading;
  for(let i=0;i<30;i++)tick({act:true});
  expect(g.pairedWith).toBe(p.id);
  expect(p.transform.pos[0]).toBeCloseTo(0.51);
  expect(g.ko).toBeFalsy();
  for(let i=0;i<60;i++)tick({act:true});
  expect(g.ko.how).toBe('takedown');
  expect(p.takedowns).toBe(1);
  expect(g.pairedWith).toBeNull();
  expect(g.transform.heading-initial).toBeCloseTo(1.32);
});
it('rejects solid cover and releases an interrupted partner',()=>{
  const {w,p,g,tick}=rehearsal(1.15);
  w.colliders=[{min:[0.4,-1,0],max:[0.6,1,2]}];
  expect(C.takedownTarget(w,p)).toBeNull();
  w.colliders=[];tick({act:true});p.downed=true;tick();
  expect(g.pairedWith).toBeNull();
  expect(g.ko).toBeFalsy();
});
it('accents actual contacts without changing stun or playing a reaction on misses',()=>{
  const {p,g,tick}=rehearsal(0.97,false);
  const moves=new Set();
  for(let i=0;i<70;i++){
    tick({fire:[0,15,33].includes(i)});
    if(g.fistReaction)moves.add(g.fistReaction.move);
    if(i===10)expect(fistPhase(p,p.gaitPhase)).toBeCloseTo(13/24,1);
  }
  expect([...moves]).toEqual(['jab','cross','hook']);
  expect(g.ko.how).toBe('blow');
  const miss=rehearsal(3,false);
  for(let i=0;i<30;i++)miss.tick({fire:i===0});
  expect(miss.g.fistReaction).toBeUndefined();
});
