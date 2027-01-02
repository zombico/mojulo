// Apply the executable preflight to every authored Prime 04 rejection.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {preparePainting} from '../../../control/lib/graph/visual-development/limits.js';

const read=p=>JSON.parse(readFileSync(new URL('../prime-04/'+p,import.meta.url)));
const results=read('results.json');
const receipts=[];
for(const [seat,{operations}] of Object.entries(results)){
  const requests=read('requests/'+seat+'.json');
  for(const op of operations){
    if(!op.exit||!op.operation.endsWith('/ painting'))continue;
    const msg=JSON.parse(requests[op.request].at(-1));
    const q=(msg.args??msg).rehearse.painting;
    const original=JSON.stringify(q);
    const {check}=preparePainting(q);
    assert(!check.ok);
    const fit=preparePainting({...q,fit:true});
    assert.equal(JSON.stringify(q),original);
    if(seat==='82'){
      assert(!fit.check.ok);
      assert(check.problems.some(p=>p.includes('parts')));
    }else{
      assert(fit.check.ok);
      assert(fit.check.work<=fit.check.limit);
      assert.equal(fit.check.marks,op.cost.marks);
      assert.deepEqual(fit.spec.layers.map(l=>l.id),q.layers.map(l=>l.id));
      assert.deepEqual(fit.check.size,check.suggested);
      assert.deepEqual(preparePainting(fit.spec).spec,fit.spec);
    }
    receipts.push({seat,call:op.n,check,fit:fit.check});
  }
}
assert.equal(receipts.length,9);
assert.equal(receipts.filter(s=>s.fit.ok).length,8);
console.log(JSON.stringify(receipts,null,2));
