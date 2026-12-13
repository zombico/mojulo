import test from 'node:test';
import assert from 'node:assert/strict';
import {backpack, collect, eat, nextNight, menu, souvenirs, bins} from './pack.mjs';

test('finding dinner is separate from tasting it and keepsakes cannot be eaten',()=>{
 const p=backpack();
 assert.equal(collect(p,-1),null);
 assert.equal(eat(p,'pizza'),false);
 assert.deepEqual(collect(p,0),{food:'chicken',extra:'token'});
 assert.deepEqual(p.eaten,[]);
 assert.equal(collect(p,0),null);
 assert.equal(nextNight(p),false);
 assert.equal(eat(p,'token'),false);
 assert.equal(eat(p,'chicken'),true);
 assert.equal(eat(p,'chicken'),false);
 assert.deepEqual(p.kept,['token']);
 assert.deepEqual(p.eaten,['chicken']);
});

test('three nights complete both lists regardless of route, with no duplicate credit',()=>{
 let p=backpack();
 for(let night=1;night<=6;night++){
  assert.equal(p.night,night);
  for(const index of [2,0,1]){
   collect(p,index);
   p=backpack(JSON.stringify(p));
   assert.equal(collect(p,index),null);
  }
  if(night===3 || night===6){
   assert.deepEqual(p.kept,Object.keys(souvenirs));
   for(const id of Object.keys(menu)){
    assert.equal(p.food[id],1);
    assert.ok(eat(p,id));
   }
   assert.deepEqual(p.eaten,Object.keys(menu));
  }
  assert.ok(nextNight(p));
  assert.deepEqual(p.searched,[]);
 }
});

test('malformed saves cannot grant unknown items or duplicate progress',()=>{
 assert.deepEqual(backpack('{'),backpack());
 const p=backpack(JSON.stringify({night:-2,food:{chicken:-1},eaten:['apple','apple','token'],
  searched:[0,0,bins.length],kept:['pizza','button','button']}));
 assert.deepEqual(p,{...backpack(),eaten:['apple'],kept:['button'],searched:[0]});
});
