import {readFileSync} from 'node:fs';
import {lowerPlay} from '../playscape/ui/direction.js';
import {it,expect} from 'vitest';
import {taijiRate,taijiOrbit} from './taiji-field.js';
import {powerWake,powerWakeSource} from './power-wake.js';
import {readLook,readLooks} from '../playscape/elements/elements.js';
import {flowLook} from '../rupa/vayo-fx.js';
import {vayoEnvelope,vayoPoints} from '../rupa/vayo.js';
import {statusScript} from '../scene/channels/status-channel.js';
import {playCards} from '../playscape/ui/cards.js';

it('matches the shear study and reverses a signed orbit',()=>{
  for(const [r,n] of [[0,1.98],[.285,1.5],[.6,1.02]]) {
    expect(taijiRate(1.5,r,.32,.285,.18)).toBeCloseTo(n,12);
    expect(taijiRate(-1.5,r,0,.285,.18)).toBe(-1.5);
  }
  expect(taijiOrbit(1,0,Math.PI/2)[1]).toBe(1);
  expect(taijiOrbit(1,0,-Math.PI/2)[1]).toBe(-1);
});

const field={type:'taiji',pattern:'spiral',chirality:'left',shear:.6,radius:5};
it('passes the field through the play vocabulary, status compiler and flow projection',()=>{
  expect(playCards().get('play-elements').body).toContain('chirality');
  const L=readLooks({looks:{rise:{field,aura:'power-up',influence:{grass:0}}}}).rise;
  const flow=flowLook(L);
  expect(flow.wake).toMatchObject({spin:-1,gains:{plant:0},leaves:0,radius:5});
  const code=statusScript({rise:flow});
  expect(code).toContain('E.turnRate');
  expect(code).not.toContain('__vite_ssr_import_');
  expect(()=>new Function(code)).not.toThrow();
  const f=powerWake(L.wake), off=new Function('return '+powerWakeSource())()(L.wake);
  const hit={rx:1,ry:.2,dx:1,dy:0,gain:.4};
  expect(f.sample({kind:'plant'},hit,1)).toEqual({x:0,y:0,z:0});
  expect(off.sample({kind:'dust'},hit,1)).toEqual(f.sample({kind:'dust'},hit,1));
  expect(f.sample({kind:'dust'},hit,1).y).toBeLessThan(0);
});

it('changes Vayo circulation without moving the plume vertically',()=>{
  const env=vayoEnvelope([0,0,0],{size:.5}), spray=flowLook(readLook({aura:'power-up'},'x')).drift[0];
  const before=vayoPoints(spray,env,.33,true);
  const after=vayoPoints(spray,{...env,turnRate:(g,r,c)=>taijiRate(-g,r,.32,c,c*.5)},.33,true);
  expect(before.length).toBeGreaterThan(0);
  expect(before.map(o=>o.p[2])).toEqual(after.map(o=>o.p[2]));
  expect(before[0].p[0]).not.toBe(after[0].p[0]);
});
it('rejects ambiguous fields and bad controls at authoring time',()=>{
  for(const spec of [{field,wake:'burst'},{influence:{}},{field,influence:{grass:2}},
    ...[{radius:0},{shear:1.1},{chirality:'up'},{lift:Infinity},{pattern:'bad'},{extra:true}].map(x=>({field:{...field,...x}}))])
    expect(()=>readLook(spec,'look')).toThrow(/look/);
});

it('lowers the example play block into a named status on the hero',()=>{
  const play=JSON.parse(readFileSync(new URL('../../../scripts/webgpu-geocube/charge/Taiji-Play.json',import.meta.url),'utf8'));
  const ev=lowerPlay({play},{player:'hero'});
  expect(ev.looks.updraft.wake).toMatchObject({mode:'spiral',spin:-1,dust:144,leaves:0,gains:{water:0}});
  expect(statusScript(ev.looks)).toContain('__statusWake.start');
});
