import { it, expect } from 'vitest';
import * as THREE from '../../../../../public/vendor/three/three.core.min.js';
import { mountDecks } from './deck-view.js';
import { layoutSideMap } from '../../../gameworld/side-map/layout.js';
import { openingSideMap } from '../../../gameworld/side-map/opening.js';
import { sideMapPlay } from '../../../gameworld/side-map/play.js';
import { readSideMap } from '../../../gameworld/side-map/zones.js';
import { readFeel } from '../../../gameworld/feel/lower.js';
import { reachOf } from '../../../gameworld/feel/reach.js';

const reach = reachOf(readFeel({pole:'galaxy-boy',takes:true}));
const play = map=>sideMapPlay(layoutSideMap(map,{reach,stature:1.67}),{stature:1.67});
it('keeps every traversal surface and camera bound unchanged',()=>{
  const map=openingSideMap(), original=play(map);
  for(const z of map.zones) delete z.deckProfile;
  for(const zone of original.camera.zones) {
    expect(zone.deck.spans.length).toBeGreaterThan(0);
    delete zone.deck;
  }
  expect(play(map)).toEqual(original);
  map.zones[0].deckProfile='bad';
  expect(()=>readSideMap(map)).toThrow(/deckProfile/);
});
it('batches finite decoration without changing the world or adding ground hits',()=>{
  const rule=play(openingSideMap()).camera;
  const scene=new THREE.Scene(), world={camera:{rule},byId:{},time:0};
  const before=JSON.stringify(world);
  const tick=mountDecks(THREE,scene,world);
  tick();
  expect(JSON.stringify(world)).toEqual(before);
  expect(scene.children.length).toBeLessThanOrEqual(rule.zones.length+4);
  for(const mesh of scene.children) {
    expect(mesh.geometry.attributes.position.array.every(Number.isFinite)).toBe(true);
    expect(mesh.raycast).not.toBe(THREE.Mesh.prototype.raycast);
  }
  const rotor=scene.getObjectByName('machinery-reactor');
  world.time=2;
  tick();
  expect(rotor.rotation.x).not.toBe(0);
});
it('clips contact shadows at gaps and hides them when airborne',()=>{
  const scene=new THREE.Scene(), pilot={grounded:true,transform:{pos:[0,1.9,1]}};
  const deck={profile:'roof',spans:[[0,2,-2,1],[4,6,-2,1]]};
  const tick=mountDecks(THREE,scene,{camera:{rule:{zones:[{deck}]}},byId:{p:pilot},pilotId:'p',time:0});
  const shadow=scene.getObjectByName('pilot-contact');
  tick();
  expect(shadow.visible).toBe(true);
  expect(shadow.position.y+shadow.scale.y).toBeCloseTo(2);
  pilot.transform.pos[1]=3;
  tick();
  expect(shadow.visible).toBe(false);
  pilot.transform.pos[1]=5;
  pilot.grounded=false;
  tick();
  expect(shadow.visible).toBe(false);
});

import {deckWake} from './deck-wake.js';
import {mountWake} from '../../../rupa/wake.js';
import {vayoEnvelope} from '../../../rupa/vayo.js';
it('batches nearby deck responses with no simulation or collider writes',()=>{
  const scene=new THREE.Scene();
  const world={camera:{rule:{zones:[{deck:{spans:[[0,6,-1,0]]}}]}},pilotId:'p',
    byId:{p:{transform:{pos:[0,3,0]}}},time:0};
  const state=JSON.stringify(world), fx=deckWake(THREE,scene,world,mountWake,vayoEnvelope);
  fx.draw();
  expect(scene.children).toHaveLength(1);
  const geo=scene.children[0].geometry,n=geo.drawRange.count;
  fx.pulse([0,3,.2],1);
  world.time=.3;fx.draw();
  expect(geo.drawRange.count).toBeGreaterThan(n);
  expect(geo.attributes.position.array.every(Number.isFinite)).toBe(true);
  world.time=3;fx.draw();
  expect(geo.drawRange.count).toBe(n);
  world.time=0;expect(JSON.stringify(world)).toEqual(state);
});
