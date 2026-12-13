import test from 'node:test';
import assert from 'node:assert/strict';
import {lookInput} from '../../../control/lib/graph/gameworld/animal-mischief/look.js';

test('hold to look, pan and release without moving the follow camera',()=>{
 const keys=new Set(['KeyQ','ArrowRight','ArrowDown']);
 assert.deepEqual(lookInput(keys),{active:true,pan:1,tilt:-1});
 keys.delete('KeyQ');
 assert.equal(lookInput(keys).active,false);
 keys.add('KeyL');
 assert.equal(lookInput(keys).active,true);
});

test('L1 accepts standard pads only and ignores small right stick drift',()=>{
 const keys=new Set();
 const pad={mapping:'standard',buttons:[{},{},{},{},{pressed:true}],axes:[0,0,-.14,.17]};
 assert.deepEqual(lookInput(keys,pad),{active:true,pan:0,tilt:0});
 pad.axes=[0,0,-1,-1];
 const input=lookInput(keys,pad);
 assert.ok(input.pan<-.99&&input.tilt>.99);
 pad.buttons[4].pressed=false;
 assert.deepEqual(lookInput(keys,pad),{active:false,pan:0,tilt:0});
 pad.buttons[4].pressed=true;
 pad.mapping='';
 assert.equal(lookInput(keys,pad).active,false);
});
