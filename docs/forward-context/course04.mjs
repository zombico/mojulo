import assert from 'node:assert/strict';
import {forwardContext} from './forward.mjs';
import {digest,meter} from './trials.mjs';
import {plan} from './plan04.mjs';

const rain={op:'rain',region:'coast',on:true};
const boot=(x,z)=>({op:'boot',x,z});
const pour=(x,z)=>({op:'pour',x,z,volume:0.01});
function cases() {
  const list=[];
  for (const z of [8,14]) {
    const source=1.5;
    for (const [name,setup] of [['dry',[]],['pool',[pour(source,z)]],['loaded',[pour(source,z),boot(source,z)]]]) {
      list.push({name:name+z,x:0,z,setup,text:'Leave a footprint on this stone',goal:{transfer:true},
        type:'print'});
    }
    for (const x of [3,6,10]) {
      list.push({name:'rain'+x+'-'+z,x,z,setup:[rain],text:'Keep direct rain off this patch',
        goal:{directRain:false,controlRain:true},type:'rain'});
    }
  }
  for (const t of list) {
    // Identical nine action templates for both objectives. The search receives
    // coordinates and volumes only through an inspected operation.
    const {x,z}=t;
    t.actions=[{...rain,on:false},...[0,-1,1,-2,2].map(dx=>({op:'move',id:'pavilion',x:x+dx,z})),
      boot(x,z),boot(1.5,z),pour(1.5,z)];
  }
  return list;
}
function read(w,t) {
  const s=w.state(), p=w.sample(t.x,t.z);
  return {transfer:s.marks.some(m=>m.transfer && m.x===t.x && m.z===t.z),
    directRain:p.rain,controlRain:w.sample(0,t.z).rain,sole:s.player.T,
    sourceDepth:w.sample(1.5,t.z).depth,cover:p.cover};
}
// The examiner checks additional conditions after time advances on the rain course.
function grade(w,t) {
  if (t.type==='print') {
    const s=w.state();
    return s.marks.length===1 && s.marks[0].transfer && s.marks[0].x===0 &&
      s.marks[0].z===t.z && s.marks[0].strength>0 && w.sample(0,t.z).material==='stone' &&
      w.sample(0,t.z).depth===0 && !s.regions.coast.rain;
  }
  assert.ok(w.apply([{op:'wait',ticks:5}]).ok);
  const p=w.sample(t.x,t.z), c=w.sample(0,t.z);
  return p.cover && !p.rain && p.wetness===0 && c.rain && c.wetness>0;
}
function make(fresh,t) {
  const w=fresh();
  if (t.setup.length) assert.ok(w.apply(t.setup).ok);
  return w;
}
// Enumerate by length, with fresh state and no drawer filtering. Check the first
// successful length or exhaust the stated action horizon.
function oracle(fresh,t) {
  // M0 removes provably irrelevant actions before enumeration. At zero
  // elapsed time roof and rain edits cannot change sole or marks. Boot and
  // pour cannot change the roof or the rain mask.
  const options=t.actions.filter(a=>t.type==='print' ? ['boot','pour'].includes(a.op) : a.op==='move');
  const queue=[[]];
  for (const prefix of queue) for (const a of options) {
    if (prefix.includes(a)) continue;
    const candidate=[...prefix,a], w=make(fresh,t);
    if (!w.apply(candidate).ok) continue;
    if (grade(w,t)) return candidate.length;
    if (candidate.length<3 && t.type==='print') queue.push(candidate);
    // A single roof move overwrites all prior moves. Disabling rain violates the control.
  }
  return null;
}

export const variants=[
  ['all',-1],['reversed',-1],['literal',0],['parents',1],['upstream',2],
  ['without-contact',2,'life.contact'],['without-water',2,'rupa.water'],
  ['without-roof',2,'form.roof'],['without-soil',2,'rupa.soil']
];

export function runCourse(fresh,log) {
  const tasks=cases();
  const minima=Object.fromEntries(tasks.map(t=>[t.name,oracle(fresh,t)]));
  const scores=[];
  for (const [mode,depth,remove] of variants) {
    const score={mode,solved:0,previews:0,bytes:0,incorrect:0,commits:0,exhausted:0};
    for (const t of tasks) {
      const accepted=make(fresh,t), scratch=make(fresh,t);
      const start=digest(accepted.state()), permits=new Set();
      assert.equal(digest(scratch.state()),start);
      const {ask,record}=meter(q=>{
        if (q.op==='catalog') return {choices:mode==='reversed' ? [...t.actions].reverse() : t.actions};
        if (q.op==='locate') return forwardContext(q);
        if (q.op==='inspect') {
          const {edges}=forwardContext(q);
          const edit=forwardContext({op:'resolve',id:q.id}).documentedEdit;
          const choices=t.actions.filter(a=>a.op===edit);
          choices.forEach(a=>permits.add(digest(a)));
          return {choices,edges:edges.filter(([from])=>from!==remove)};
        }
        assert.equal(q.op,'preview');
        assert.ok(q.actions.length<=3 && q.actions.every(a=>depth<0
          ? t.actions.some(b=>digest(a)===digest(b)) : permits.has(digest(a))));
        score.previews++;
        const result=scratch.apply(q.actions);
        if (!result.ok) return result;
        const sample=read(scratch,t);
        assert.ok(scratch.undo());
        return {ok:true,sample};
      },24,6000,768);
      const actions=plan({text:t.text,goal:t.goal},ask,depth);
      assert.equal(digest(scratch.state()),start);
      assert.equal(digest(accepted.state()),start);
      let ok=false;
      if (actions) {
        assert.deepEqual(record.events.at(-1).request.actions,actions);
        assert.ok(accepted.apply(actions).ok);
        ok=grade(accepted,t);
        score.commits++;
        if (!ok) score.incorrect++;
        else {
          assert.equal(actions.length,minima[t.name]);
          score.solved++;
        }
      }
      score.bytes+=record.spent;
      score.exhausted+=Number(record.stop!=='returned');
      log.push({mode,task:t.name,record,actions,ok,final:digest(accepted.state())});
    }
    scores.push(score);
  }
  return {minima,scores};
}

export {cases, read, grade, make, oracle};
