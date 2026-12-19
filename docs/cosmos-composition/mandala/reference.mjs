// Independent examiner. Only this process has access to Mojulo.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { flow, fluidVolume } from '../../../control/lib/graph/rupa/fluid.js';
import { makeSoil } from '../../../control/scripts/webgpu-geocube/soil.mjs';

const {before, after, pour, contacts} = JSON.parse(readFileSync(0, 'utf8'));
const {n, l, h, d, q, W} = before.grid;
const area = l * l, dt = .05, ticks = after.tick - before.tick;
assert.ok(ticks > 0);
assert.equal(n, 96);
assert.equal(l, .5);
assert.deepEqual(after.grid.h, h);
assert.deepEqual(after.pavilion, before.pavilion);
assert.deepEqual(after.regions, before.regions);
const at = (x,z) => Math.floor((z+24)/l)*n + Math.floor((x+24)/l);
let field = {nx:n, ny:n, cell:l, h, rock:h, fluid:{matter:'water',d,q}};
const start = fluidVolume(field);
if(pour) d[at(pour.x,pour.z)] += pour.volume/area;
const rain = h.map((_,i) => {
  const x=(i%n+.5)*l-24, z=(Math.floor(i/n)+.5)*l-24;
  const underRoof=Math.abs(x-before.pavilion.x)<3 && Math.abs(z-before.pavilion.z)<2.5;
  return !underRoof && before.regions[z<0?'inland':'coast'].rain;
});
const input = rain.filter(Boolean).length * .003 * dt * ticks * area;
for(let t=0; t<ticks; t++){
  for(let i=0; i<h.length; i++){
    W[i]=rain[i]?Math.min(.95,W[i]+.48*dt):Math.max(0,W[i]-dt/24);
    if(rain[i]) field.fluid.d[i] += .003*dt;
  }
  field=flow(field,{seconds:dt}).field;
}
const errors={};
for(const [name, expected] of Object.entries({W, d:field.fluid.d, q:field.fluid.q})){
  const actual=after.grid[name];
  assert.equal(actual.length,expected.length);
  let worst=0;
  for(let i=0;i<expected.length;i++){
    assert.ok(Number.isFinite(actual[i]) && actual[i]>=0, name+' invalid @'+i);
    worst=Math.max(worst,Math.abs(actual[i]-expected[i]));
  }
  errors[name]=worst;
  assert.ok(worst<1e-8, name+' diverged by '+worst);
}
const end=after.grid.d.reduce((s,v)=>s+v,0)*area;
const residual=Math.abs(end-start-input-(pour?.volume??0));
assert.ok(residual<1e-8);
const report={ticks, rainingCells:rain.filter(Boolean).length, start, input, pour:pour?.volume||0, end, residual, maxError:errors};

// Global reference wetness is applicable to exposed cells on one weather clock.
if(contacts){
  const soil=makeSoil();
  for(const action of contacts){
    if(action.ticks){
      soil.weather(action.weather);
      for(let t=0;t<action.ticks;t++) soil.tick(dt);
    }else{
      const sample=()=>action;
      soil.walk(null,0,sample);
      soil.walk([0,0,0],.2,sample);
      soil.walk([.6,0,0],.2,sample);
    }
  }
  assert.equal(after.marks.length,soil.marks.length);
  for(const [i,m] of soil.marks.entries()){
    assert.equal(after.marks[i].transfer,m.transfer);
    for(const key of ['strength','life','left'])
      assert.ok(Math.abs(m[key]-after.marks[i][key])<1e-8,'contact '+i+' '+key);
  }
  report.referenceMarks=soil.marks.map(({strength,left,transfer})=>({strength,left,transfer}));
}
console.log(JSON.stringify(report));
