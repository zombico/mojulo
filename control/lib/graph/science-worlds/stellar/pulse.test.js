import { expect,it } from 'vitest';
import { alignment } from './pulse.js';
import { planPulsarScene, PULSAR_SCENARIOS } from '../../views/science/pulsar-view.js';

it.each(PULSAR_SCENARIOS)('matches the original two-pole shader geometry for %s',scenario=>{
  const {uObliquity:t}=planPulsarScene({scenario}).raymarch.customUniforms;
  for(const yaw of [-1,0,.8])for(const i of [0,.61,1.3])for(let p=0;p<6.3;p+=.1){
    const axis=[Math.sin(t)*Math.cos(p),Math.cos(t),Math.sin(t)*Math.sin(p)];
    const camera=[Math.sin(i)*Math.sin(yaw),Math.cos(i),Math.sin(i)*Math.cos(yaw)];
    const dot=axis.reduce((v,x,j)=>v+x*camera[j],0);
    expect(alignment(p,t,i,yaw)).toBeCloseTo(Math.abs(dot),12);
  }
});
it('gives both observers the same pole at a fixed phase',()=>{
  const at=i=>alignment(Math.PI/2,.6,i*Math.PI/180,0);
  expect(at(35)).toBeGreaterThan(.999);
  expect(at(74)).toBeLessThan(.78);
});
