import {mountScenery} from './scenery-wake.js';
import {mountWake} from '../../rupa/wake.js';
import {vayoEnvelope} from '../../rupa/vayo.js';
import {powerWake} from '../../effects/power-wake.js';
import {it, expect, vi} from 'vitest';
import * as THREE from '../../../../public/vendor/three/three.core.min.js';
import {readLook} from '../../playscape/elements/elements.js';
import {statusScript} from './status-channel.js';

it('layers a wake over an aura without changing existing looks',()=>{
  const look=readLook({aura:'power-up',wake:'gather'},'test');
  expect(look.aura).toBeTruthy();
  expect(look.wake).toMatchObject({dust:144,leaves:0,mode:'gather'});
  expect(statusScript({old:readLook('power-up','test')})).not.toContain('__statusWake');
  for(const wake of ['oops',{mode:'burst',dust:1.1},{mode:'twin',spin:0},{mode:'spiral',leaves:-1}])
    expect(()=>readLook({wake},'test')).toThrow(/wake/);
});

it.each([0,12])('plays once at the feet, then cleans up (%i leaves)',leaves=>{
  const look=readLook({wake:{mode:'gather',hold:4,leaves}},'test');
  const scene=new THREE.Scene(), emit=vi.fn();
  const e={id:'one',transform:{pos:[2,1,1]},rule:{eye:1},statuses:{charged:{t0:0}}};
  const world={time:0,entities:[e],byId:{one:e}};
  const host={__mojCtrl:{world,bodies:{}},__mojWake:{emit}};
  const ctx={createRadialGradient:()=>({addColorStop(){}}),beginPath(){},arc(){},fill(){}};
  const step=new Function('window','THREE','scene','document','location',statusScript({charged:look})+';return __stepStatus')(
    host,THREE,scene,{createElement:()=>({getContext:()=>ctx})},{search:''});
  step();world.time=3;step();
  expect(emit).toHaveBeenCalledTimes(1);
  expect(emit).toHaveBeenCalledWith([2,1,0],1,expect.objectContaining({life:8}),0);
  expect(scene.getObjectByName('power-wake-dust').geometry.drawRange.count).toBeGreaterThan(0);
  expect(!!scene.getObjectByName('power-wake-leaf')).toBe(!!leaves);
  world.time=9;step();
  expect(scene.getObjectByName('power-wake-dust')).toBeUndefined();
  world.time=1;step();
  expect(emit).toHaveBeenCalledTimes(2);
});

it('keeps a long charge alive alongside a short scenery impulse',()=>{
  const fx=mountScenery(THREE,mountWake,vayoEnvelope,{plant:true});
  const profile=powerWake(readLook({wake:{mode:'gather',hold:4}},'test').wake);
  fx.emit([0,0,0],1,profile,0);
  fx.emit([1,0,0],1);
  fx.tick(.1,{});
  fx.tick(3,{});
  expect(fx.uniforms.uWakeBox.value.filter(box=>box.w)).toHaveLength(1);
  const i=4*((2*29+14)*29+16);
  const data=fx.uniforms.uWakeMap.value.image.data;
  expect(data[i]).toBeLessThan(128);
  fx.tick(4.25,{});
  expect(data[i]).toBeGreaterThan(128);
  fx.tick(8,{});
  expect(fx.uniforms.uWakeBox.value.some(box=>box.w)).toBe(false);
});

it('reverses an off-axis dust orbit without pulling in leaves',()=>{
  const dust={kind:'dust',pos:[1.1,.7,.035],mass:.6},leaf={...dust,kind:'leaf'};
  function turn(spin){
    const f=mountWake(vayoEnvelope,[dust,leaf],{});
    f.emit([0,0,0],1,0,powerWake(readLook({wake:{mode:'spiral',spin}},'test').wake));
    expect(f.sample(leaf,1)).toEqual({x:0,y:0,z:0});
    const v=f.sample(dust,1);
    return dust.pos[0]*v.y-dust.pos[1]*v.x;
  }
  expect(turn(1)).toBeGreaterThan(0);
  expect(turn(-1)).toBeCloseTo(-turn(1),10);
});
