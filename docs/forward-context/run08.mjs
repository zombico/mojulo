import {readFileSync,writeFileSync} from 'node:fs';
import {simulator} from './simulator.mjs';
import {compile07} from './fixture07.mjs';
import {games,contacts,persistence} from './cases08.mjs';
import {sweep} from './study08.mjs';
import {digest} from './trials.mjs';
import assert from 'node:assert/strict';

const read=p=>readFileSync(p,'utf8');
const [html,fixture]=process.argv.slice(2);
const fresh=simulator(html);
const data=fixture?JSON.parse(read(fixture)):compile07(fresh);
const doc=read('../catalyst-studies-33-36.md');
const page=name=>read('../../control/lib/mcp/catalysts/'+name+'.md').trim();
const suggestion=JSON.parse(doc.split('```json\n')[1].split('```')[0]);
const pages={
  Sunset:page('create-level')+'\n'+JSON.stringify(suggestion),
  Survey:page('smart-clone'),
  Mandala:read(html).split('id="handoff">')[1].split('</script>')[0].trim()
};
const excerpts={
  Sunset:suggestion.check,
  Survey:'For a shorter scan check rule, gauge, dialogue and delayed reminders.\nTry immediate success, interruption and delay. Verify the next task, shared state and untouched chapters.',
  Mandala:'T is sole moisture, stride is metres since last step, foot ±1.\nmarks [{x,z,yaw,foot,strength,transfer,life,left}]. Life in seconds, left is a fraction.\nTry a boot in the pool then one on the path for a sole transfer.'
};
const tasks=[...games(doc),...contacts(data)];
const summary={fixture:digest(data),persistence:persistence(fresh)};
const csv=['domain,set,keys,rows,fp,fn,choices,wrong,miss,reads,bytes'];
for(const [domain,page] of Object.entries(pages)) {
  const excerpt=excerpts[domain];
  for(const line of excerpt.split('\n')) assert.ok(page.includes(line),line);
  const group=tasks.filter(t=>t.domain===domain);
  const output=summary[domain]={tasks:group.length,A:Buffer.byteLength(page),B:Buffer.byteLength(excerpt),excerpt};
  for(const stress of domain==='Mandala'?[false]:[false,true]) {
    const set=stress?'augmented':'observed';
    const {subsets,...scores}=sweep(group,stress);
    output[set]=scores;
    assert.equal(scores.full.fp+scores.full.fn+scores.conditional.fp+scores.conditional.fn,0);
    for(const {keep,...row} of subsets) csv.push([domain,set,keep.join('|'),...Object.values(row)].join(','));
  }
}
if(process.env.CSV) writeFileSync(process.env.CSV,csv.join('\n')+'\n');
console.log(JSON.stringify(summary,null,2));
