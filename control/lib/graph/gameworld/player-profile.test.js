import {it,expect} from 'vitest';
import {readGameworld} from './world.js';
import {infiltrationCast,readInfiltration} from './infiltration-level.js';
import {readPlayer} from './player-profile.js';
const yard={ground:{half:16},start:[0,-13],exit:{at:[0,14],text:'Go'},guards:[{id:'one',kind:'post',at:[5,5],facing:[0,5],wears:'sentry'}],tasks:[{take:[10,-2],text:'Read'}]};
const world={id:'patrol',feel:'steel-serpents',levels:{gate:{infiltration:yard}}};
function make(player){
  const G=readGameworld({...world,player});
  return infiltrationCast(G,readInfiltration(yard),{refs:{hero:'sk_actor'}});
}
it('connects the authored hero, clips and guard through the gameworld reader',()=>{
  const c=make({movement:'stealth-operative',guards:{sentry:'sk_guard'},clips:{climb:'climbUp',vault:'speedVault'}});
  expect(c.camera.tactical).toBeTruthy();
  expect(c.entities[0].rule).toMatchObject({speed:4.6,takedown:{paired:true},freeRun:{clearance:true}});
  expect(c.figures['guard-sentry'].heroRef).toBe('sk_guard');
});
it('keeps departments independent',()=>{
  expect(make({camera:'tactical-follow'}).entities[0].rule.fistActing).toBeUndefined();
  expect(make({movement:'stealth-operative',camera:'default'}).camera.tactical).toBeUndefined();
  expect(()=>readPlayer({movement:'invalid'})).toThrow(/movement/);
  expect(()=>readPlayer({clips:{crouch:{idle:'a'}}})).toThrow(/walk/);
});
it('carries the profile into the build order and invalidates the level when the camera changes',async()=>{
  const {runSteps}=await import('./runner.js');
  const step=camera=>runSteps({...world,player:{camera}},{ref:'sk_patrol'}).find(x=>x.key.startsWith('level-'));
  const tactical=step('tactical-follow');
  expect(JSON.stringify(tactical.order)).toContain('"tactical"');
  expect(tactical.print).not.toEqual(step('default').print);
});
