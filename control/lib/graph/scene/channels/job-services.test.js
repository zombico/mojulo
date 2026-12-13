import { it, expect } from 'vitest';
import * as THREE from '../../../../public/vendor/three/three.module.min.js';
import { jobStopsOf, jobStopsScript } from './job-stops.js';

it('shows real service levels on the street, including the matching roof and changing queues', () => {
  const shift = (service,mode,x,params) => ({ kind:'shift', id: service, service, mode, cabs:[service],
    stops:[{ at:[x,0,0], riders:0 }], ...params });
  const jobs = [
    shift('courier','route',20,{ marker:'parcel' }),
    shift('bus','route',40,{ stops:[{ at:[40,0,0], riders:2 }] }),
    shift('garbage','collect',60,{ load:1 }),
    shift('heavy','haul',80,{ site:{ frame:{ id:'site', at:[80,0,12], width:16, depth:12, floor:3 } } }),
  ];
  const scene = new THREE.Scene(), vars = { 'service-bus-1':2, 'service-garbage-1':1 };
  const bus = { id:'bus', transform:{ pos:[40,0,0], heading:0 } };
  const state = { vars, log:[] }, win = { __mojBus:{ state }, __mojCtrl:{ world:{ byId:{ bus }, pilotId:'bus' } } };
  const doc = { createElement:()=>({style:{}}), body:{ appendChild() {} } };
  let frame, t=1;
  new Function('window','document','THREE','scene','performance','requestAnimationFrame','addEventListener',
    jobStopsScript(jobStopsOf({game:{ mechanics:jobs }})))(win,doc,THREE,scene,{now:()=>t*1000}, f=>{frame=f;},()=>{});
  const layers = x => scene.children.filter(g=>g.position.x === x && g.visible);
  const count = x => layers(x)[0].children.filter(m=>m.visible).length;
  expect(layers(80)).toHaveLength(0);
  expect(count(60)).toBe(1);
  expect(count(18.85)).toBe(1); // empty pallet
  expect(win.__mojJobStops.waiting).toBe(2);
  Object.assign(vars,{ 'service-heavy-1':3, 'service-courier-1':3, 'service-bus-1':5, 'service-garbage-1':4 });
  frame();
  expect(count(60)).toBe(4);
  expect(count(18.85)).toBe(4);
  expect(win.__mojJobStops.waiting).toBe(5);
  expect(layers(80)).toHaveLength(3);
  expect(new THREE.Box3().setFromObject(layers(80)[2]).max.z).toBeCloseTo(18);
  Object.assign(vars,{ 'service-bus-1':0, 'riding-bus':5, 'flag-stop-garbage-1':1 });
  state.log.push({type:'flag:stop-bus-1'});
  frame(); t+=7; frame();
  expect(layers(60)).toHaveLength(0);
  expect(win.__mojJobStops.waiting).toBe(0);
  vars['service-bus-1']=1; frame();
  expect(win.__mojJobStops.waiting).toBe(1);
});
