import assert from 'node:assert/strict';
import test from 'node:test';
import {grove,home,detailed,visible,submitCrown,sprayFrustum} from './grove.js';

test('walking beyond draw range, switching detail and reloading preserve the same damaged attachments',()=>{
  const g=grove(),p=home();
  assert.equal(g.trees.length,48);
  assert.ok(g.cast(p,'burst'));
  assert.throws(()=>g.save());
  const drops=g.event.run.drops;
  assert.ok(drops.length);
  const ids=g.event.refs;
  g.step(8);
  assert.equal(g.litter.length,drops.length);
  const far={...p,y:54};
  for(const d of drops){
    const {tree,i}=ids[d.i],spray=tree.sprays[i];
    assert.ok(!visible(tree,far,1.5));
    assert.ok(!detailed(spray,far,'auto'));
    assert.ok(detailed(spray,p,'leaves'));
    assert.ok(!detailed(spray,p,'svg'));
    assert.equal(spray[7],1<<d.j);
  }
  const copy=grove(JSON.parse(JSON.stringify(g.save())));
  assert.deepEqual(copy.save(),g.save());
  for(const t of copy.trees)assert.deepEqual(t.sprays,g.trees[t.id].sprays);
  for(const mode of ['gust','spiral','burst']){
    for(const w of [g,copy]){
      w.cast(p,mode);w.step(1);w.step(7);
    }
    assert.deepEqual(copy.save(),g.save());
    console.log(mode,copy.litter.length);
  }
});
test('same-view foliage triangle counts at 1100 by 720',()=>{
  const g=grove(),p=home(),trees=g.trees.filter(t=>visible(t,p,1100/720));
  const counts=['leaves','auto','svg'].map(mode=>{
    let n=0;
    const batch=cost=>({add(){n+=cost;}});
    for(const t of trees)submitCrown(t,p,mode,batch(28),batch(2),sprayFrustum(p,1100/720));
    return n;
  });
  console.log(trees.length,counts);
  assert.ok(counts[2]<counts[1]&&counts[1]<counts[0]);
});
test('detail radius changes representation without replacing or relocating a crown',()=>{
  const g=grove(),p=home(),snapshot=g.save();
  for(const y of [-5,-3,-1,1,3,5,7,9,11,13,15]){
    p.y=y;
    const view=sprayFrustum(p,1.5);
    const expected=new Set(g.trees.filter(t=>visible(t,p,1.5)).flatMap(t=>t.sprays.filter(view)));
    let last=0;
    for(const radius of [4,9,16]){
      const seen=new Set(),record=v=>{assert.ok(expected.has(v)&&!seen.has(v));seen.add(v);};
      let count=0;
      for(const tree of g.trees)if(visible(tree,p,1.5)){
        submitCrown(tree,p,'auto',{add:v=>{record(v);count++;}},{add:record},view,radius);
      }
      assert.equal(seen.size,expected.size);
      assert.ok(count>=last);last=count;
    }
  }
  assert.deepEqual(g.save(),snapshot);
});
