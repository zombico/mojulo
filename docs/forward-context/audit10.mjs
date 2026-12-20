import {readFileSync} from 'node:fs';
import {cases} from './cases09.mjs';
import {digest} from './trials.mjs';
import assert from 'node:assert/strict';

const read=p=>readFileSync(p,'utf8');
const json=p=>JSON.parse(read(p));
const data=json(process.argv[2]),draw=json('draw10.json'),scores=json('study10.json');
assert.equal(digest(data),json('study08.json').fixture);
assert.equal(digest(draw),scores.draw);
const groups=cases(read('../catalyst-studies-33-36.md'),data);
const removable=[];
let before=0,after=0,multiple=0,checks=0,necessary=0;
for(const {i,asked,action} of scores.rows) {
  const d=draw[i];
  const {rows}=groups.find(g=>g.domain===d.domain&&g.world===d.world);
  const actual=rows.find(r=>r.id===d.id);
  const compatible=questions=>rows.filter(r=>[...d.keys,...questions].every(k=>r.answers[k]===actual.answers[k]));
  const supported=questions=>compatible(questions).every(r=>r.allowed.includes(action));
  before+=Number(supported([]));
  after+=Number(supported(asked));
  multiple+=Number(compatible(asked).length>1);
  checks+=compatible(asked).length;
  for(const j of asked.keys()) {
    if(supported(asked.filter((_,k)=>k!==j))) removable.push([i,asked[j]]);
    else necessary++;
  }
}
console.log(JSON.stringify({before,after,multiple,checks,necessary,removable},null,2));
