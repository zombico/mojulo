import {cat,open} from './providers.mjs';
import {plan,execute,certify,evidence} from './route.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const goal={core:cat.core,revision:cat.revision,fact:'minimum.over.complete.window',count:120,threshold:90,budget:2048};
const trace=Array(120).fill(97);trace[52]=72;
const results={};
for(const [id,options] of Object.entries({summary:{summary:true},records:{records:true},both:{summary:true,records:true},last:{},falseOffer:{summary:true,lie:true},wrongClock:{records:true,tickMs:25}})){
 const ask=open(trace,options)(),p=plan(ask({op:'DESCRIBE'}),goal),result=execute(ask,p);
 const verdict=p.selected?evidence(p,[certify(p,result,trace)]):'unverified';
 results[id]={...p,result,verdict};
 console.log(id,p.selected?.id,result,verdict);
}
assert.equal(results.falseOffer.verdict,'failed');
assert.equal(results.last.result.bound,false);
assert.equal(results.wrongClock.result.bound,false);
assert.equal(results.both.selected.id,'summary');
assert.equal(results.records.result.meets,false);
writeFileSync('Study-21-Traces.json',JSON.stringify(results,null,2)+'\n');
