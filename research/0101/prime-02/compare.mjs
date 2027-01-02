// Compare the two checked receipts, or give paths to freshly generated ones.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=(file)=>JSON.parse(readFileSync(file,'utf8'));
const local=name=>new URL(name,import.meta.url);
const rain=read(process.argv[2]??local('rain.json'));
const control=read(process.argv[3]??local('unchanged.json'));
for(const [a,history] of [[rain,['rain']],[control,[]]]){
  assert.deepEqual(a.soil.applied,history);
  assert.deepEqual(a.settings.history,history);
  assert.equal(a.floor,2);

  const r=a.recording, p=a.play;
  assert.equal(r.takeoff+r.sample,r.tick);
  assert.equal(r.pose[3],1);
  assert(r.bothEnds[0].landed && !r.bothEnds[1].landed);
  assert(r.reviewContainsTrace);
  assert(r.pose[1]>=r.target[0][1] && r.pose[1]<a.soil.edge);
  assert.equal(a.soil.independentContacts,3);
  assert.equal(p.marksAtLanding,0);
  assert.equal(p.marksAtEnd,0);
  assert(p.firstContact.tick>=p.recordingTicks && p.firstContact.state[1]>=a.soil.contact);
  assert(p.marksAfterContinuing>0);
  assert(a.painting.visible>0);
  assert.notEqual(a.painting.marked,a.painting.plain);
  assert.equal(a.painting.hidden,a.painting.plain);
  console.log(a.arm,'first mark',p.firstContact.tick,'depth (mm)',p.firstContact.depth);
}
assert.equal(rain.visit.length,6);
assert.equal(rain.return.length,1);
assert.equal(rain.unchangedRecords,4);
const {replyContainsTrace,...review}=rain.recording;
assert.equal(replyContainsTrace,false);
// V8 can count resumptions inside async functions. Only use presence here.
const turns=[...rain.visit,...rain.return];
const replay=turns.filter(t=>t.calls?.withCoursePage && t.calls?.compareDecision);
assert.deepEqual(replay.map(t=>t.study),['decision','painting','painting','painting']);
assert.equal(rain.levelWithoutMatter,control.levelWithoutMatter);
assert.notEqual(rain.levelRevision,control.levelRevision);
assert.deepEqual(review,control.recording);
assert.deepEqual(rain.painting,control.painting);
assert.equal(control.soil.changed.wetterOverPoint01M2,0);
assert(rain.soil.changed.wetterOverPoint01M2>0);
console.log('Same recorded crossing and illustration. Distance to patch (m)',
  (rain.soil.edge-rain.recording.pose[1]).toFixed(4));

// Historical comparisons. These visits used different commissions and builds.
const visits=read(local('../../1231/11/results.json')).visits.slice(0,10);
const sum=(items,value)=>items.reduce((n,x)=>n+value(x),0);
assert(visits.every(v=>v.route.length===6));
console.log('Orientation 11, first five pairs, probes used / cold',sum(visits,v=>v.probes),sum(visits,v=>v.full));
const routing=read(local('../../1231/21/results.json'));
for(const task of ['world','scene']){
  for(const arm of ['base','focus']){
    const calls=routing.filter(v=>v.arm===arm&&v.task===task).flatMap(v=>v.calls);
    console.log('Orientation 21',task,arm,'combined calls and characters',calls.length,sum(calls,c=>c.characters));
  }
}
const harbour=read(local('../06/results.json'));
for(const seat of ['firstSuccessor','finalSuccessor']){
  const editors=['east','west'].map(side=>harbour[side][seat]);
  console.log('0101 / 06',seat,'calls and exports',sum(editors,e=>e.calls.length),sum(editors,e=>e.pages.length));
}
