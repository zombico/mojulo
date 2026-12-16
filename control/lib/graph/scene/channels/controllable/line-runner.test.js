import {it,expect} from 'vitest';
import {runnerClock} from './line-runner.js';
import {mountGantries,gantryScript} from './gantry-view.js';
import {composeLive} from '../../../worlds/controllable/compose.js';

const q={seconds:1.65,travel:3,dwell:1.1};
it('stages the signal in the outgoing direction and blanks on arrival',()=>{
  const read=t=>runnerClock(q,t);
  expect([0,.2,.4,1.8,2.25,2.74,2.76,3,3.2,4.98].map(t=>read(t).count)).toEqual([1,2,3,3,0,0,1,2,3,0]);
  expect(read(2.76).dir).toBe(-1);
  expect(read(5.51).dir).toBe(1);
  expect(read(2.21).age).toBeCloseTo(.01);
  expect(read(4.96).dock).toBe(2);
});
it('tracks displacement and rider contact without moving the landing plane',()=>{
  const engine=composeLive(), deck={s0:10,s1:14,top:4,shuttle:q};
  const pilot={transform:{pos:[0,12,4]},grounded:true};
  const world={time:0,byId:{pilot},pilotId:'pilot',camera:{rule:{zones:[{gantry:[deck]}]}}};
  const shell={position:{set(x,y,z){Object.assign(this,{x,y,z})}}};
  let contact;
  const update=mountGantries({}, {add(){}},world,engine,()=>({
    shell,guide:{position:{set(){}}},update(t,d,p,foot){contact=foot}
  }));
  for(let i=0;i<=330;i++){
    world.time=i/60;
    const y=12+engine.shuttleOffset(q,world.time);
    pilot.transform.pos[1]=y+.5;
    update();
    expect(contact).toBeCloseTo(.5);
    expect(shell.position.y).toBeCloseTo(y);
    expect(shell.position.z).toBe(4);
  }
  pilot.grounded=false;update();expect(contact).toBeNull();
  pilot.grounded=true;pilot.transform.pos[2]=.45;update();expect(contact).toBeNull();
  expect(()=>new Function('THREE','scene','__world','__CW',gantryScript())({}, {add(){}},{camera:{rule:{zones:[]}}},engine)).not.toThrow();
});
