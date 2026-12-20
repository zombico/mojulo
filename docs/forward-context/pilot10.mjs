import assert from 'node:assert/strict';
import {randomInt} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {cases} from './cases09.mjs';
import {games} from './cases08.mjs';
import {tree,replay,settle} from './intent09.mjs';
import {digest} from './trials.mjs';

const read=f=>readFileSync(f,'utf8');
const json=f=>JSON.parse(read(f));
const write=(f,x)=>writeFileSync(f,JSON.stringify(x,null,2)+'\n',{flag:'wx'});
const [mode,file,dir,...inputs]=process.argv.slice(2);
const data=json(file),doc=read('../catalyst-studies-33-36.md');
assert.equal(digest(data),json('study08.json').fixture);
const groups=cases(doc,data);
const pick=a=>a[randomInt(a.length)];
function shuffle(a) {
  const out=[];
  while(a.length) out.push(...a.splice(randomInt(a.length),1));
  return out;
}
const words={
  shared:[['The second player scouts only.','Only the lead signs off parcels.'],['Either friend can finish deliveries alone.','Both players should get credit at the door.']],
  active:[['Let both scheduled lines play even after I finish.','Keep the radio cues on their original clock regardless of progress.'],['Once the find registers, silence its reminders.','No hints about an objective I have already cleared.']],
  kind:{either:['A wet print or a dent will do.'],transfer:['I want moisture left by the sole.'],impression:['I need an actual dent in the surface.']},
  strong:[['A faint result is fine.'],['At least 0.65 strength please.']],
  preserve:[['Changing the regional setting is fine.'],['Leave the regional softness untouched.']]
};
function phrase(k,a) {return pick(words[k][typeof a==='boolean'?Number(a):a]);}
const intro={Sunset:'Make Sunset Post work for two friends sharing a bag.',Survey:'Shorten the first Survey scan to six seconds.',Expanded:'Leave a mark at the target.'};
function draw() {
  const out=[];
  for(const domain of ['Sunset','Survey','Expanded']) {
    const worlds=domain==='Expanded'?[50,51,50,51,0,18,32,47,62,11,23,70]:[0,0,0,0,0,0];
    for(const [i,world] of worlds.entries()) {
      const g=groups.find(x=>x.domain===domain&&x.world===world);
      const keys=domain==='Expanded'?[['kind'],['kind'],[],['preserve'],[],['kind'],['strong'],[],['kind','strong','preserve'],['preserve'],['kind','preserve'],[]][i]:i<2?[]:g.keys;
      const pool=domain==='Expanded'&&i<2?g.rows.filter(r=>r.answers.kind==='impression'):g.rows;
      const r=pick(pool);
      const shown=keys.map(k=>phrase(k,r.answers[k]));
      const options=domain==='Expanded'?data[world].records.map(r=>{
        const m=r.marks[0];
        return m?[m.transfer?'wet':'dent',m.strength,r.originalSoft!==r.finalSoft?'changed':'same']:null;
      }):games(doc).find(t=>t.domain===domain).candidates.map(r=>domain==='Sunset'?
        [r.lead,r.second,r.mixed,r.stranger]:[r.now,r.pause,r.late,r.nowCue,r.pauseCue,r.lateCue]);
      const order=shuffle(options.map((_,j)=>j));
      out.push({domain,world,keys,id:r.id,order,brief:[intro[domain],...shown].join(' '),menu:order.map(j=>options[j])});
    }
  }
  return shuffle(out);
}
const header='Choose a zero-based menu index, -1 only if no option qualifies, or ask one missing field per round. No guessing. Max three questions. Sunset arrays give lead, second, mixed, stranger [receipts, remaining, wins]. Survey gives immediate, interrupted, delayed find times then their reminder arrays. Other controls passed. Mandala gives [kind,strength,softness change], null means no mark. Fields shared (either may deliver), active (expire on completion), kind (either/transfer/impression), strong (>=0.65), preserve (no softness change).';
const keyFile=dir+'/draw10.json';
if(mode==='draw') write(keyFile,draw());
const drawData=json(keyFile);
const prompts=drawData.map(({brief,menu},i)=>[i,brief,menu]);
const display=[header,...prompts.map(p=>JSON.stringify(p))].join('\n');
if(mode==='draw') {
  console.log(digest(drawData));
  console.log(display);
  process.exit();
}
const log=json(dir+'/turns10.json');
if(mode==='turn') log.push(inputs);
const open=new Set(drawData.keys());
const paths=drawData.map(()=>[]);
const replies=[];
for(const turn of log) {
  const todo=new Set(open),answers=[];
  for(const entry of turn) {
    const [n,cmd]=entry.split('='),i=Number(n);
    assert.ok(todo.delete(i),entry);
    const d=drawData[i],g=groups.find(x=>x.domain===d.domain&&x.world===d.world);
    const actual=g.rows.find(x=>x.id===d.id);
    if(g.keys.includes(cmd)) {
      assert.ok(paths[i].length<3);
      const reply=actual.answers[cmd];
      answers.push([i,cmd,reply]);
      paths[i].push(cmd);
    } else {
      assert.match(cmd,/^(-1|[0-9]+)$/);
      assert.ok(+cmd<d.order.length);
      open.delete(i);
      paths[i].push(+cmd);
    }
  }
  assert.equal(todo.size,0);
  replies.push(answers);
}
if(mode==='turn') {
  writeFileSync(dir+'/turns10.json',JSON.stringify(log,null,2)+'\n');
  console.log(JSON.stringify(replies.at(-1)));
  process.exit();
}
assert.equal(open.size,0);
const rows=drawData.map((d,i)=>{
  const g=groups.find(x=>x.domain===d.domain&&x.world===d.world);
  const actual=g.rows.find(x=>x.id===d.id);
  const restrict=(rows,k)=>rows.filter(r=>r.answers[k]===actual.answers[k]);
  let left=d.keys.reduce(restrict,g.rows);
  const m1=replay(tree(left,g.keys),k=>actual.answers[k]);
  const p=paths[i].slice(),choice=p.pop(),action=choice===-1?-1:d.order[choice];
  let redundant=0;
  for(const k of p) {
    const next=restrict(left,k);
    if(next.length===left.length||settle(left,'safe')!==null) redundant++;
    left=next;
  }
  return {i,domain:d.domain,world:d.world,action,m1:m1.path,asked:p,redundant,
    remaining:left.length,correct:actual.allowed.includes(action),supported:left.every(r=>r.allowed.includes(action))};
});
const sum=(a,f)=>a.reduce((n,r)=>n+Number(f(r)),0);
const stats={};
for(const [k,a] of Map.groupBy(rows,r=>r.domain)) stats[k]={n:a.length,correct:sum(a,r=>r.correct),
  supported:sum(a,r=>r.supported),m1:sum(a,r=>r.m1.length),m2:sum(a,r=>r.asked.length),
  redundant:sum(a,r=>r.redundant),noOption:sum(a,r=>r.action===-1),zero:sum(a,r=>!r.asked.length)};
console.log(JSON.stringify({draw:digest(drawData),stats,bytes:{prompt:Buffer.byteLength(display),
  replies:sum(replies,r=>Buffer.byteLength(JSON.stringify(r))),commands:sum(log,r=>Buffer.byteLength(r.join(' ')))},rows},null,2));
