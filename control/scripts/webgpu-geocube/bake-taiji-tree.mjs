// Run next to taiji-cascade.html to refresh its standalone plant data.
import {expandPlant} from '../../lib/graph/polygonizer/plant.js';
import {readFileSync,writeFileSync} from 'node:fs';
const spec={form:'tree',base:{x:0,y:0,z:0},tip:{x:0,y:1,z:0},depth:4,branches:2,foliage:false};
const limbs=expandPlant(spec);
const tree=[null];
function fork(i,depth){
  const {yin,yang,radius,twist}=limbs.shift();
  tree[i]=[yang.x-yin.x,yang.y-yin.y,yang.z-yin.z,radius,twist].map(x=>+x.toFixed(5));
  if(depth) {fork(i*2,depth-1);fork(i*2+1,depth-1)}
}
fork(1,spec.depth);
if(limbs.length || tree.length!==32) throw Error('Unexpected plant topology');
const url=new URL('taiji-cascade.html',import.meta.url);
const src=readFileSync(url,'utf8');
if(!/^const limbs=.*;$/m.test(src))throw Error('Missing plant data');
writeFileSync(url,src.replace(/^const limbs=.*;$/m,'const limbs='+JSON.stringify(tree)+';'));
