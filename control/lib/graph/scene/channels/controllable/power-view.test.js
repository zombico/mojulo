import { expect, it } from 'vitest';
import { mountPower } from './power-view.js';
import { combatViewScript } from './combat-view.js';

// Exercise the actual vertex writer without requiring a browser or WebGL.
class Attribute {
  constructor(array, size) { this.array=array; this.size=size; }
  setXYZ(i,...v) { this.array.set(v,i*this.size); }
  setXYZW(i,...v) { this.array.set(v,i*this.size); }
}
const stub={
  BufferGeometry:class {
    setAttribute(k,a) { this[k]=a; }
    setDrawRange(_,n) { this.n=n; }
  },
  Mesh:class { constructor(geometry) { this.geometry=geometry; } },
  Color:class { setHex(h) { this.r=h>>16; this.g=h>>8 & 255; this.b=h & 255; } },
  BufferAttribute:Attribute, MeshBasicMaterial:class {},
};
const pilot=()=>({id:'p',pilotable:true,rule:{crush:{seconds:1.6,beat:.45}},transform:{pos:[0,1,0],heading:Math.PI/2}});
function render(e) {
  const world={time:2,entities:[e],camera:{rule:{screen:[23,13]}}};
  let mesh;
  const tick=mountPower(stub,{add:m=>{mesh=m;}},world);
  return () => {
    const state=JSON.stringify(world);
    tick(e);
    expect(JSON.stringify(world)).toBe(state);
    if (!mesh.visible) return [];
    const g=mesh.geometry, vertices=g.position.array.slice(0,g.n*3);
    expect(vertices.every(Number.isFinite)).toBe(true);
    expect(g.n).toBeLessThan(g.position.array.length/3);
    return vertices;
  };
}
it('keeps the power renderer out of unpowered pages',()=>{
  expect(combatViewScript()).not.toContain('powered-motion');
  expect(combatViewScript(true)).toContain('powered-motion');
});
it('adds bands at charge thresholds and clears them on release',()=>{
  const e=pilot(), draw=render(e);
  e.rule.buster={levels:[{color:1},{color:2},{color:3}]};
  e.busterOn=true;
  let count=0;
  for (const level of [1,2,3]) {
    e.chargeLevel=level;
    const next=draw().length;
    expect(next).toBeGreaterThan(count);
    count=next;
  }
  e.busterOn=false;
  expect(draw()).toHaveLength(0);
});
it('draws separate supers on the same clock and resets on exit',()=>{
  const e=pilot(), draw=render(e);
  e.crush={on:true,at:[0,1,0],t:.6,burst:false};
  const infall=draw();
  e.rule.starSaber={};
  const seal=draw();
  expect(seal.length).toBeGreaterThan(infall.length);
  e.crush.t=.74; e.crush.burst=true;
  expect(draw()).not.toEqual(seal);
  e.crush.on=false;
  expect(draw()).toHaveLength(0);
});
