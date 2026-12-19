// Deliberately imports only functions present at commit 47029ff.
import {barrier,flow,fluidVolume} from '../lib/graph/rupa/fluid.js';
import assert from 'node:assert/strict';

const nx=48,ny=32,cell=.125,column=13,thick=.036,height=.22;
const strip=column*cell+cell/2;
const blank={nx,ny,cell,origin:[0,0],h:Array(nx*ny).fill(0),rock:Array(nx*ny).fill(0)};
const box={min:[strip-thick/2,0,0],max:[strip+thick/2,ny*cell,height]};
const cases={
  fresh:{},sea:{liquid:'seawater'},bonded:{liquid:'seawater',bond:3e6},
  reinforced:{liquid:'seawater',is:'reinforced-concrete'},
  strengthOnly:{liquid:'seawater',compressive:60e6},
  extraHead:{depth:.1465},
  throughOpenings:{porosity:.1,bond:3e6}
};
function trial({liquid='water',is='concrete',bond=0,compressive=30e6,porosity=0,depth=.1265}){
  const f=barrier(blank,{box,matter:{is,bond,compressive},porosity,thick});
  f.fluid.matter=liquid;
  for(let k=0;k<nx*ny;k++)if(k%nx<column)f.fluid.d[k]=depth;
  const initial=fluidVolume(f);
  const {field,events}=flow(f,{seconds:6,maxDt:1/60});
  const across=field.fluid.d.reduce((s,d,k)=>s+(k%nx>column?d:0),0)*cell**2;
  assert(Math.abs(fluidVolume(field)-initial)<1e-10);
  return {panels:events.length,mode:events[0]?.how??'held',loadedL:initial*1000,acrossL:across*1000};
}
const report=Object.fromEntries(Object.entries(cases).map(([k,v])=>[k,trial(v)]));
assert.deepEqual(report.sea,report.strengthOnly);
assert.equal(report.fresh.panels,0);
assert.equal(report.sea.panels,ny);
assert.equal(report.bonded.panels,0);
assert.equal(report.reinforced.panels,0);
assert(report.throughOpenings.acrossL>0 && report.throughOpenings.panels===0);
console.log(JSON.stringify(report,null,2));
