import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { openPCB } from './pcb.mjs';
import { reader, shelter } from './drivers.mjs';

export const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const size = v => Buffer.byteLength(JSON.stringify(v));

// The host counts every delivered response, including failed attempts.
// The response ceiling is reserved before dispatch so an edit cannot outrun its budget.
export function meter(execute, steps, bytes, ceiling) {
  const record = {steps,bytes,ceiling,spent:0,events:[],stop:'returned'};
  function ask(request) {
    if (record.events.length >= steps || bytes-record.spent < ceiling) {
      record.stop = record.events.length >= steps ? 'steps' : 'bytes';
      return null;
    }
    const reply = execute(structuredClone(request),ceiling);
    const cost = size(reply);
    assert.ok(cost<=ceiling);
    record.spent += cost;
    record.events.push({request:structuredClone(request),cost,reply:digest(reply)});
    return structuredClone(reply);
  }
  return {ask,record};
}

export const prompts = {
  weather:'Bring rain to the valley at dusk',
  geocube:'Shape the landscape of my first level',
  animal:'Make a fox to play as',
  house:'Build a two bedroom cottage',
  interior:'Decorate the living room',
  'audio-beats':'Compose background music for the chase',
  'motion-camera':'Fly a camera around the castle',
  'share-game':'Give my friends a copy of the game',
  'stitch-film':'Join these clips into one movie',
  'diagram-chart':'Plot monthly sales as a bar chart',
  'exhibit-science':'Teach my class about gravity',
  palette:'Choose colours for the harbour'
};

// M0 reads raw edges independently of the search implementation.
function reach(board, start) {
  const distance = new Map([[start,0]]);
  const queue = [start];
  for (const from of queue) {
    for (const to of board[from]) {
      if (distance.has(to)) continue;
      distance.set(to,distance.get(from)+1);
      queue.push(to);
    }
  }
  return distance;
}

export function navigation(board, traces) {
  const links = board.files.map(()=>[]);
  for (const [a,b,k] of board.edges) {
    if (['entry','import','dynamic','re-export'].includes(k) && !/\.test\.[cm]?jsx?$/.test(board.files[a])) links[a].push(b);
  }
  const cards = board.cards.filter(c=>c[3]);
  const goals = [];
  let reachablePairs = 0, deepest = 0;
  const union = new Set();
  let smallest = Infinity;
  for (const [id,key,title,tool] of cards) {
    const dst = board.declarations.find(d=>d[0]===tool)?.[1];
    const distances = reach(links,id);
    smallest=Math.min(smallest,distances.size-1);
    assert.equal(distances.get(board.files.indexOf(dst)),1);
    for (const [i,d] of distances) {
      if (d) { union.add(i); reachablePairs++; deepest=Math.max(deepest,d); }
    }
    goals.push({id,key,tool,brief:title,set:'title'});
    if (Object.hasOwn(prompts,key)) goals.push({id,key,tool,brief:prompts[key],set:'request'});
  }
  const summary = [];
  assert.equal(goals.filter(g=>g.set==='request').length,Object.keys(prompts).length);
  for (const mask of [false,true]) {
    const query = openPCB(mask ? {...board,cards:board.cards.map(([id,k,,t])=>[id,k,'',t])} : board);
    for (const [ceiling,compact] of [[384,false],[1200,false],[384,true]]) {
      for (const set of ['title','request']) {
        const totals = {titles:!mask,ceiling,compact,set,n:0,card:0,tool:0,abstain:0,bytes:0,calls:0};
        for (const goal of goals.filter(g=>g.set===set)) {
          const {ask,record} = meter((q,budget)=>{
            // Same ranked list. The host can project one card into its entry name.
            if (compact && q.op==='inspect') {
              const info=query(q);
              return {card:{tool:info.card?.tool}};
            }
            return query({...q,budget});
          },6,3600,ceiling);
          const pick = reader(goal.brief,ask);
          const exact = pick?.id===goal.id, ok = pick?.tool===goal.tool;
          traces.push({course:'navigation',mask,compact,goal,pick,exact,ok,record});
          totals.n++;
          totals.card+=Number(exact);
          totals.tool+=Number(ok);
          totals.abstain+=Number(!pick);
          totals.bytes+=record.spent;
          totals.calls+=record.events.length;
        }
        summary.push(totals);
      }
    }
  }
  return {m0:{cards:cards.length,reachablePairs,distinctTargets:union.size,smallest,deepest},m1:summary};
}

export function storm(fresh,traces) {
  const results = [];
  const rain = {op:'rain',region:'coast',on:true};
  const move = (x,z) => ({op:'move',id:'pavilion',x,z});
  const wait = {op:'wait',ticks:5};
  // The host owns time and weather. The driver can only choose a listed anchor.
  for (const z of [8,14]) {
    const oracle = fresh(), valid = new Set();
    const initial = digest(oracle.state());
    for (let a=0;a<=12;a++) {
      if (oracle.apply([move(a,z)]).ok) {
        valid.add(a);
        assert.ok(oracle.undo());
      }
      assert.equal(digest(oracle.state()),initial);
    }
    for (let x=2;x<=10;x++) {
      const anchors = [0,-1,1,-2,2].map(d=>x+d);
      const feasible = anchors.filter(a=>valid.has(a));
      for (const steps of [1,3,5]) {
        const w = fresh();
        assert.ok(w.apply([rain]).ok);
        const before = w.state();
        const {ask,record} = meter(action=>{
          assert.ok(action.op==='move' && anchors.includes(action.x) && action.z===z);
          const answer = w.apply([move(action.x,z)]);
          if (!answer.ok) assert.equal(digest(w.state()),digest(before));
          return answer;
        },steps,640,128);
        shelter({x,z,anchors},ask,steps>1);
        const after = w.state();
        assert.deepEqual({...after,pavilion:before.pavilion},before);
        assert.ok(w.apply([wait]).ok);
        const target=w.sample(x,z), control=w.sample(0,z);
        const ok=target.cover && !target.rain && target.wetness===0 && control.rain && control.wetness>0;
        assert.equal(Boolean(ok),feasible.includes(after.pavilion.x) && after.pavilion.z===z);
        const row = {course:'storm',x,z,feasible,steps,ok,record,wetness:target.wetness,
          control:control.wetness,final:digest(w.state())};
        traces.push(row);
        results.push(row);
      }
    }
  }
  return [1,3,5].map(steps=>{
    const r=results.filter(t=>t.steps===steps);
    return {steps,n:r.length,feasible:r.filter(t=>t.feasible.length).length,
      passed:r.filter(t=>t.ok).length,rejections:r.reduce((s,t)=>s+t.record.events.length-Number(t.ok),0),
      actions:r.reduce((s,t)=>s+t.record.events.length,0),bytes:r.reduce((s,t)=>s+t.record.spent,0)};
  });
}
