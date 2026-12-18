import assert from 'node:assert/strict';
import {profile,measure} from './profile.mjs';
const {area,volume,radius,sphere}=measure();
assert.ok(profile(0)[1]<profile(Math.PI/4)[1]);
assert.ok(Math.abs(profile(Math.PI)[0])<1e-12);
for(let i=0;i<100;i++){
 const t=i*Math.PI/100,[x,y]=profile(t),[r,z]=profile(Math.PI-t);
 assert.ok(Math.abs(x-r)+Math.abs(y+z)<1e-12);
}
assert.ok(Math.abs(volume-4*Math.PI*radius**3/3)<1e-10);
assert.ok(area>sphere);
const fine=measure(8192);
for(const key of ['area','volume','sphere'])assert.ok(Math.abs(fine[key]-measure()[key])<.00001);
console.log('Disc symmetry, hollow, volume matching and convergence passed.');
