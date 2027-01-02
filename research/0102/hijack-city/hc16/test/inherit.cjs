const fs=require('node:fs'),assert=require('node:assert/strict')
function host(file){
 const script=fs.readFileSync('run.cjs','utf8').replace('HC16.html',file)
  .replace('const script=html',`const script=html.replace('function frame(){','function frame(){return;').replace(' district(r,g)',' ').replace('function rezone(draw,key){','function rezone(draw,key){return;')`)
 const out={exports:{}}
 new Function('module','require',script)(out,require)
 const r=out.exports
 r.open=text=>{r.m.reopen(text);r.refresh()}
 r.record=()=>JSON.parse(r.m.snapshot()).data
 r.click=id=>r.elements['hc3'+id].listeners.click()
 return r
}
const old=host('HC15.html'),now=host('HC16.html')
function same(){assert.deepEqual(now.record(),old.record())}
function compare(){
 same()
 const a=old.m.snapshot(),b=now.m.snapshot()
 now.open(a);old.open(b);same()
 assert.deepEqual(old.record(),JSON.parse(a).data)
}
for(const name of ['HC09-Cafe','HC10-Satchel','HC11-Dispatch','HC12-Partial','HC12-Tower','HC15-Southbank']){
 const saved=fs.readFileSync(name+'.json','utf8')
 for(const r of [old,now])r.open(saved)
 compare()
 console.log(name,'matched, including cross-import')
}
const k='mojulo/hijack-city/',prior=k+'hc15/slot',current=k+'hc16/slot'
const original=fs.readFileSync('HC15-Southbank.json','utf8'),slots=new Map([[prior,original]])
now.window.localStorage={getItem:id=>slots.get(id)??null,setItem:(id,v)=>slots.set(id,v)}
now.start()
now.click('load');now.click('openSave');now.refresh()
same()
for(const r of [old,now]){r.press('g');r.click('visit');r.run(4)}
compare()
now.click('save');assert.equal(slots.get(prior),original);assert.equal(slots.size,2)
old.open(slots.get(current));same()
for(const r of [old,now]){r.run(13);assert(r.state.foot.z< -18)}
compare()
console.log('HC16 read the prior slot, saved separately and HC15 resumed the same walk.')
for(const r of [old,now]){r.start();r.press('e');r.press('e');r.press('f');r.run(3.5)}
compare()
for(const r of [old,now]){r.run(12);assert.equal(r.m.actionName(),'Drop off Mira');r.press('e')}
compare()
console.log('Mid-fare route and drop-off matched in both directions.')
