import { expect, it } from 'vitest';
import * as THREE from '../../../../../public/vendor/three/three.core.min.js';
import { bladeContact, sparkFan, mountSparks } from './spark-view.js';

const slabs=[[3,4,0,2],[1,2,0,2]];
const point=(y,z)=>new THREE.Vector3(.1,y,z);
it('picks the nearest entering metal face and leaves air gaps clear',()=>{
  expect(bladeContact(point(0,1),point(4,1),slabs)).toMatchObject({y:1,ny:-1,t:.25});
  expect(bladeContact(point(5,1),point(0,1),slabs)).toMatchObject({y:4,ny:1});
  expect(bladeContact(point(1.5,3),point(1.5,1),slabs)).toMatchObject({z:2,nz:1});
  expect(bladeContact(point(1.5,-1),point(1.5,1),slabs)).toMatchObject({z:0,nz:-1});
  expect(bladeContact(point(2.5,3),point(2.5,-1),slabs)).toBeNull();
});
it('clips during hitstop without emitting additional fans or changing simulation',()=>{
  const p={id:'p',transform:{pos:[0,0,0]}};
  const world={camera:{rule:{zones:[{deck:{spans:slabs}}]}},pilotId:'p',byId:{p},time:1};
  const before=JSON.stringify(world), calls=[];
  const fx=mountSparks(world,()=>{},bladeContact,(...args)=>calls.push(args.at(-1)));
  for(let i=0;i<3;i++) {
    const tip=point(1.7,1);
    fx.blade(p,point(0,1),tip);
    expect(tip.y).toBeCloseTo(1);
  }
  fx.draw([[2,42,0]]);
  expect(calls).toEqual(['scrape']);
  expect(JSON.stringify(world)).toBe(before);
  world.time=1.4;
  fx.draw([]);
  expect(calls).toHaveLength(1);
});
it('shares stable, finite, time-limited paths across all spark sources',()=>{
  for(const style of ['wire','scrape','hit','fault']) {
    const draw=t=>{
      const paths=[];
      sparkFan((...a)=>paths.push(a),0,0,0,1,t,42,style);
      return paths;
    };
    expect(draw(.07).length).toBeGreaterThan(0);
    expect(draw(.07).flat().every(Number.isFinite)).toBe(true);
    expect(draw(.07)).toEqual(draw(.07));
    expect(draw(-.2)).toEqual([]);
    expect(draw(.4)).toEqual([]);
  }
});

import {contactMatter,contactResponse,sampleContact} from '../../../rupa/contact.js';
it('uses the nearest surface matter, clips only the displayed tip and respects pause',()=>{
  const pilot={id:'p',transform:{pos:[0,0,0]}};
  const world={camera:{rule:{zones:[{deck:{spans:[[1,2,0,2,'pine']]}}]}},pilotId:'p',byId:{p:pilot},time:1};
  const calls=[],fx=mountSparks(world,(...args)=>calls.push(args),bladeContact,sparkFan,
    {table:contactMatter,solve:contactResponse,sample:sampleContact});
  const before=JSON.stringify(world);
  for(let i=0;i<2;i++) {
    const end=point(2,1);
    fx.blade(pilot,point(0,1),end);
    expect(end.y).toBeCloseTo(1);
  }
  fx.draw([]);
  expect(calls.length).toBe(contactResponse(contactMatter.pine,{closing:12}).count);
  expect(calls.every(a=>[0xb97b43,0xffd08a].includes(a[6]))).toBe(true);
  expect(JSON.stringify(world)).toEqual(before);
});
