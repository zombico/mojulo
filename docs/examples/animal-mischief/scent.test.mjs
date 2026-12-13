import test from 'node:test';
import assert from 'node:assert/strict';
import {routines} from './evening.mjs';
import {markers,relative,trailStart,waypoints} from './scent.mjs';
import {bins} from './pack.mjs';

test('the trail ends within range on the dial side of the porch bin',()=>{
 const [x,y]=waypoints.at(-1);
 assert.ok(Math.abs(bins[0].x-x)<.88 && bins[0].y-y>.55 && bins[0].y-y<1.77);
});

test('map points ahead stay up at arbitrary headings',()=>{
 for(const h of [0,Math.PI/2,Math.PI,1.7,-.8]){
  const [u,v]=relative(Math.sin(h),Math.cos(h),h);
  assert.ok(Math.abs(u)<1e-8 && Math.abs(v+1)<1e-8);
 }
});

test('approaching can precede sight and survives changes to the clock',()=>{
 const local=t=>markers(routines(t),...trailStart,0,[]);
 assert.equal(local(28).length,1);
 assert.ok(local(28)[0].closing && !local(28)[0].watching);
 assert.ok(local(29)[0].watching);
 assert.ok(!local(12)[0].closing);
 assert.deepEqual(local(360),[]);
 assert.equal(local(28)[0].name,'Neighbour');
});

test('a fence blocks sight but not scent, and indoor residents leave the map',()=>{
 const resident={x:0,y:2,angle:0,task:'walk'};
 const nearby=markers([resident],0,0,0,[[0,1,2,.1]]);
 assert.ok(nearby[0].closing && !nearby[0].watching);
 assert.ok(markers([resident],0,0,0,[])[0].watching);
 assert.equal(markers(routines(9),16,18,0,[])[0].name,'Cook');
 assert.deepEqual(markers(routines(23),16,18,0,[]),[]);
});
