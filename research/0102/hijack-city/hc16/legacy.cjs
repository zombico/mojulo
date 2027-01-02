const r=require('./run.cjs'),{m,press,run,walk,enter}=r,assert=require('node:assert/strict'),fs=require('node:fs')
const html=fs.readFileSync('HC16.html','utf8')
const encode=new Function('fileType','version',html.slice(html.indexOf('function checkText('),html.indexOf('function decode(raw)'))+';return encode')('mojulo/hijack-city/hc12',1)
const data=()=>JSON.parse(m.snapshot()).data
const click=id=>r.elements['hc3'+id].listeners.click()
const slot='mojulo/hijack-city/hc16/slot',map=new Map(),raws=[]
r.window.localStorage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}
for(const file of ['HC09-Cafe.json','HC10-Satchel.json','HC11-Dispatch.json','HC12-Tower.json']){
 const raw=fs.readFileSync(file,'utf8'),record=JSON.parse(raw),key=record.format+'/slot'
 map.set(key,raw);raws.push([key,raw]);map.delete(slot)
 click('load');assert(!r.elements.hc3record.hidden)
 click('openSave');r.refresh()
 const after=data();for(let k in record.data){
  if(k==='occupations')for(let name in record.data[k])assert.deepEqual(after[k][name],record.data[k][name])
  else assert.deepEqual(after[k],record.data[k],k)
 }
 click('save')
 for(const [key,raw] of raws)assert.equal(map.get(key),raw)
 assert.equal(JSON.parse(map.get(slot)).format,'mojulo/hijack-city/hc12')
 console.log(file+' recognized by the fallback reader. HC16 writes to its own key.')
}
click('load');click('tower');click('openSave');r.refresh();press('e');walk();press('e');walk();press('e');press('e');run(2.13)
m.pcInput('open-1');press('1');press('p');press('k');press('l')
assert(!r.elements.hc3record.hidden);assert.match(r.elements.hc3officeSummary.textContent,/02:58 left/)
click('openSave');r.refresh()
assert.equal(m.state().temp.game.open,1);assert.equal(m.state().temp.game.tab,'policies')
const prior=data()
for(let mutate of [
 o=>delete o['office-temp'],o=>o['office-temp'].shift.left=180001,
 o=>o['office-temp'].badge=false,o=>o['office-temp'].seated=false,
 o=>o['office-temp'].shift.log[0][0]=1,o=>o['office-temp'].shift.tab='compliance',
 o=>o['office-temp'].shift.open=6,o=>o['office-temp'].pay=200,
 o=>o['office-temp'].shift.log.push([5555,1,4]),
 o=>delete o['ambulance-calls']
]){
 let x=data();mutate(x.occupations);assert.throws(()=>m.reopen(encode(x)));assert.deepEqual(data(),prior)
}
console.log('Office sample and timed preview reopened. Ten invalid records rejected without altering the current run.')
