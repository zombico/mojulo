// Quick check of the archived requests against the installed source, no browser or writes.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {paintingDescription,preparePainting} from '../../../control/lib/graph/visual-development/limits.js';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const receipts=read('results.json');
const expected=read('handoff.json').recipe.rehearse.decision;
assert.equal(read('manual.json').entry.description,paintingDescription());
assert.equal(read('manual.json').entry.guide.args.id,'word-painter');
assert.equal(read('previous.json').filter(c=>c.fit.ok).length,8);
for(const seat of ['55','56']){
  const result=receipts[seat];
  const requests=read('requests/'+seat+'.json');
  const pair=result.pairs[0];
  assert.equal(result.manifestsPreserved,4);
  assert(pair.verified && pair.local && pair.changedPixels>0 && pair.outside===0);
  assert.equal(result.operations.length,6);
  assert.equal(requests.length,6);
  const renders=[];
  for(const [i,c] of result.operations.entries()){
    assert.equal(i+1,c.n);
    assert(c.characters<=12000&&!c.recovery);
    if(c.study!=='painting')continue;
    const msg=JSON.parse(requests[i].at(-1));
    const {decision,painting}=(msg.args??msg).rehearse;
    assert.deepEqual(decision,expected);
    const {spec,check}=preparePainting(painting);
    if(c.exit){assert(!check.ok);continue;}
    assert(c.inherited);
    assert.deepEqual(check,c.preflight);
    if(!painting.preflight&&painting.layers?.length)renders.push(spec);
  }
  const [on,off]=renders.slice(-2);
  assert(on.layers.find(l=>l.id===pair.layer).opacity!==0);
  on.layers.find(l=>l.id===pair.layer).opacity=0;
  assert.deepEqual(on,off);
  assert.deepEqual([off.w,off.h],pair.size);
  console.log(result.port,pair.size,pair.layer,pair.changedPixels,'changed, all local');
}
