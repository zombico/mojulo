import test from 'node:test';
import assert from 'node:assert/strict';
import {sleeveGrid} from '../../lib/graph/polygonizer/sleeve-stitch.js';

const slots=n=>Array.from({length:n},(_,i)=>'s'+i);
const stations=Array.from({length:49},(_,i)=>({id:'r'+i}));
const torso={slots:slots(64),stations,sockets:{R:{start:25,end:38}}};
const outer={garment:true,slots:slots(98),fronts:['s25','s73'],
  stations:[{id:'hem'},...stations.slice(17),{id:'turn'}]};

test('a turned jacket indexes the exterior from the zip and matches named shoulder rows',()=>{
  const grid=sleeveGrid({torso,outer_torso:outer},'outer');
  assert.equal(grid.edge,25);
  assert.equal(grid.row(25),9);
  assert.equal(grid.row(38),22);
  assert.equal(grid.row(16),undefined);
});
test('reject a malformed lining or a missing shoulder station',()=>{
  for(const patch of [{fronts:['s25','s72']},{stations:outer.stations.filter(s=>s.id!=='r30')},
    {slots:slots(96)},{fronts:undefined}]) {
    assert.equal(sleeveGrid({torso,outer_torso:{...outer,...patch}},'outer'),undefined);
  }
});
test('a cropped second skin retains its shoulder grid and hem offset',()=>{
  const skinTop_torso={garment:true,stations:stations.slice(17),slots:slots(64)};
  assert.equal(sleeveGrid({torso,skinTop_torso},'skinTop').offset,-17);
  assert.equal(sleeveGrid({torso,skinTop_torso},'top'),undefined);
});
