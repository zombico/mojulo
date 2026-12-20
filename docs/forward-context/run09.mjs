import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {cases} from './cases09.mjs';
import {tree,replay,split} from './intent09.mjs';
import {digest} from './trials.mjs';
import {compile07} from './fixture07.mjs';
import {simulator} from './simulator.mjs';

const read=path=>readFileSync(path,'utf8');
const file=process.argv[2];
const data=file.endsWith('.json')?JSON.parse(read(file)):compile07(simulator(file));
assert.equal(digest(data),JSON.parse(read('study08.json')).fixture);
const groups=cases(read('../catalyst-studies-33-36.md'),data);
const csv=['domain,world,intent,policy,questions,action'];
const summary={};
for(const [domain,list] of Map.groupBy(groups,g=>g.domain)) {
  const results=summary[domain]={};
  const fields=list[0].keys;
  function measure(label,mode,{budget,known,binary,fixed}={}) {
    const scores=results[label]={n:0,solved:0,edits:0,noOption:0,later:0,questions:0,hist:[],roots:{}};
    const keys=binary?['transfer','impression','either','strong','preserve']:fields;
    for(const {world,rows} of list) {
      for(const part of known?split(rows,known).values():[rows]) {
        const plan=tree(part,keys,mode,budget,fixed);
        const root=plan.key??'stop';
        scores.roots[root]=(scores.roots[root]??0)+part.length;
        let solved=0,total=0;
        for(const r of part) {
          const {path,action}=replay(plan,k=>r.answers[k]);
          const n=path.length;
          assert.ok(n<=(budget??keys.length));
          assert.ok(!path.includes(known));
          const left=part.filter(x=>path.every(k=>x.answers[k]===r.answers[k]));
          if(action!==null) {
            assert.ok(left.every(x=>x.allowed.includes(action)));
            if(mode==='identity') assert.equal(left.length,1);
            if(mode==='first') assert.equal(action,r.allowed[0]);
            solved++;
            if(action!==r.allowed[0]) scores.later++;
            if(action===-1) scores.noOption++; else scores.edits++;
          }
          total+=n;
          scores.n++;
          scores.hist[n]=(scores.hist[n]??0)+1;
          csv.push([domain,world,r.id,label,path.join('|'),action??'pending'].join(','));
        }
        assert.equal(total,plan.total);
        assert.equal(solved,plan.solved);
        scores.solved+=solved;
        scores.questions+=total;
      }
    }
    if(budget===undefined) assert.equal(scores.solved,scores.n);
  }
  for(const mode of ['identity','first','safe']) measure(mode,mode);
  measure('fixed','safe',{fixed:true});
  for(let budget=0;budget<=fields.length;budget++) measure('cap'+budget,'safe',{budget});
  for(const known of fields) measure('given-'+known,'safe',{known});
  if(fields.length===3) for(const mode of ['identity','safe']) measure('binary-'+mode,mode,{binary:true});
}
// Give the eight-goal tree coherent answers from omitted combinations.
const robust=summary.expandedOnOriginal={n:0,questions:0,hist:[0,0,0,0],wrong:0};
const transfer=summary.omitted={n:0,correct:0,wrong:0,pending:0};
for(const g of groups.filter(g=>g.domain==='Mandala')) {
  const plan=tree(g.rows,g.keys);
  const test=groups.find(x=>x.domain==='Expanded'&&x.world===g.world);
  const broad=tree(test.rows,test.keys);
  for(const r of g.rows) {
    const {action,path}=replay(broad,k=>r.answers[k]);
    robust.n++;
    robust.questions+=path.length;
    robust.hist[path.length]++;
    if(!r.allowed.includes(action)) robust.wrong++;
    csv.push(['Original',g.world,r.id,'expandedPolicy',path.join('|'),action??'pending'].join(','));
  }
  for(const r of test.rows) {
    if(g.rows.some(x=>g.keys.every(k=>x.answers[k]===r.answers[k]))) continue;
    const {action,path}=replay(plan,k=>r.answers[k]);
    transfer.n++;
    transfer[action===null?'pending':r.allowed.includes(action)?'correct':'wrong']++;
    csv.push(['Omitted',g.world,r.id,r.allowed.includes(action)?'transfer':'error',path.join('|'),action??'pending'].join(','));
  }
}
assert.equal(robust.wrong,0);
for(const domain of ['Sunset','Survey','Mandala','Expanded'])
  for(const s of Object.values(summary[domain])) s.hist=Array.from(s.hist,x=>x??0);
if(process.env.CSV) writeFileSync(process.env.CSV,csv.join('\n')+'\n');
console.log(JSON.stringify(summary,null,2));
