const fs=require('node:fs'),assert=require('node:assert/strict'),r=require('./run.cjs')
const {m,run,press,walk,enter}=r
let checks=0,g,o
const data=()=>JSON.parse(m.snapshot()).data
function restore(raw=m.snapshot()){
 const before=JSON.parse(raw),prior=o?.game
 m.reopen(raw);g=r.refresh();o=g.temp
 const actual=data()
 if(before.format.endsWith('09'))delete actual.occupations
 else if(!before.format.endsWith('12'))for(let k of ['office-temp',...(before.format.endsWith('10')?['fire-calls','ambulance-calls']:[])])delete actual.occupations[k]
 assert.deepEqual(actual,before.data,'Round trip '+checks)
 if(before.format.endsWith('12')&&prior&&o.game)assert.deepEqual(prior,o.game,'Deskwork state '+checks)
 checks++
}
for(let k of ['HC09-Cafe','HC10-Satchel','HC11-Dispatch']){
 restore(fs.readFileSync(k+'.json','utf8'));assert(!o.game&&!o.inside&&!o.badge);console.log(k+' imports exactly.')
}
function other(){
 const {haul,collection,transit,inspection,trip,occupations,city}=data()
 delete occupations['office-temp']
 return {haul,collection,transit,inspection,trip,occupations,city}
}
press('x');const keep=other()
press('9');press('f');run(1);restore();run(15);assert.equal(m.actionName(),'Enter tower')
fs.writeFileSync(process.argv[2]||'tower-test.json',m.snapshot())
press('e');restore();assert(o.inside)
press('w');run(.62);r.release('w');assert.equal(m.actionName(),'Collect badge');press('e');assert(o.badge)
press('f');run(.7);restore();run(2);assert.equal(m.actionName(),'Sit down');press('e');restore();assert(o.seated)
press('e');run(2.4);restore();assert(o.screen);assert.equal(o.waiting.length,1)
const pc=m.pcInput
const open=()=>o.game.tickets.find(v=>v.id===o.game.open)
pc('open-1');const code=open().steps[0].answer
pc('answer-'+((code+1)%4));assert.equal(o.game.mistakes,1);restore();assert.equal(o.game.mail.at(-1).from,'Quality Assurance')
press(String(code+1));assert.equal(open().on,1);press('p');assert.equal(o.game.tab,'policies')
press('1');assert.equal(open().on,1);restore()
console.log('Walk, reception, seated pose, active ticket, wrong answer, correct first step and policies reopened.')
const work=o.capture(),current=o.game
press('x');press('x');assert(!o.inside)
press('6');run(5);assert.deepEqual(o.game,current);restore()
press('9');press('e');assert(o.badge);walk();press('e');press('e')
assert(o.screen);assert.deepEqual(o.game,current);assert.deepEqual(other(),keep)
console.log('Paused after step one. Switched to mail. Returned to the same ticket, policy and clock.')
function finish(){
 const types=new Set()
 for(let n=0;n<50&&!o.game.over;n++){
    if(!o.waiting.length){pc('wait');continue}
    let q=o.waiting[0];pc('open-'+q.id);types.add(q.kind)
    pc('answer-'+q.steps[q.on].answer);restore()
 }
 assert(o.game.over);assert.equal(types.size,3)
}
finish()
assert(o.receipt.won);assert.equal(o.pay,70);assert.equal(g.balance,130);restore()
assert.equal(o.pay,70);assert.deepEqual(other(),keep)
const results=m.snapshot()
console.log('Seven tickets completed in all three categories. Full shift paid 70 once. First QA error preceded any points.')
press('x');press('e');press('e');assert(o.screen&&o.game.t===0);run(97);assert(o.game.missed>0);restore()
run(84);assert(o.game.over&&!o.receipt.won);assert.equal(o.pay,70);restore()
console.log('Escalations, failed shift and no duplicate earnings passed.')
press('x');press('e');press('e');run(2.3)
pc('open-1')
while(open()){let q=open();pc('answer-'+q.steps[q.on].answer)}
pc('wait');pc('open-2');pc('answer-'+((open().steps[0].answer+1)%4))
assert.equal(o.game.score,80);restore();finish();assert.equal(o.pay,138);restore()
assert.deepEqual(other(),keep)
console.log('QA deduction on a later shift yielded 68. Earlier career records still match.')
press('x');press('x');enter('8');press('f');run(10);press('e');run(2.1);assert.equal(g.balance,253)
press('x');enter('7');assert.equal(m.actionName(),'Resume hose')
assert.equal(o.pay,138);restore()
console.log('Delivered patient after office play, resumed partial fire. '+checks+' exact round trips.')
