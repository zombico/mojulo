import { it, expect } from 'vitest';
import { MeshPhysicalMaterial } from '../../../public/vendor/three/three.core.min.js';
import { vehicleLamp } from './radiance.js';

it('boosts only authored lamps and restores the exact original state',()=>{
  const m=new MeshPhysicalMaterial({emissive:0x45edff,emissiveIntensity:2.1});
  for(const name of ['lens','paint','hull','stencil']) expect(vehicleLamp(m,name)).toBeNull();
  for(const name of ['glow','sensor','drive']){
    const set=vehicleLamp(m,name);
    set(true);
    const value=m.emissiveIntensity;
    expect(value).toBeGreaterThan(2.1);
    expect(m.toneMapped).toBe(false);
    set(true);
    expect(m.emissiveIntensity).toBe(value);
    set(false);
    expect(m.emissiveIntensity).toBe(2.1);
    expect(m.toneMapped).toBe(true);
  }
  m.emissive.setHex(0);
  expect(vehicleLamp(m,'glow')).toBeNull();
  m.dispose();
});
