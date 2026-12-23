import {hand,conditions as tasks,solve,touch} from './hand.mjs'
import {readCue} from './body.mjs'
import {seal,verifyFiction} from './fiction.mjs'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const shelf={id:'shelf',a:[0,170,0],b:[110,190,90]}
const shorter=structuredClone(hand);shorter.fingers.I.reach=65
const cases={ordinary:{},noPractice:{practice:false},indexBusy:{busy:['I']},shorter:{},shelf:{boxes:[shelf],revision:1},partial:{complete:false}}
const run=(h,state)=>Object.fromEntries(Object.entries(tasks).map(([k,t])=>[k,solve(h,t,state)]))
const data=Object.fromEntries(Object.entries(cases).map(([k,v])=>[k,run(k==='shorter'?shorter:hand,v)]))
const pick=(r)=>r.preferred.map(a=>a.digits.join('')).join('/')
const summarize=row=>Object.values(row).map(pick)
for(let [k,row] of Object.entries(data)) console.log(k,summarize(row))
const wetState=touch({},tasks.water,data.ordinary.water.preferred[0])
const wet=wetState.wet
const otherWater=data.ordinary.water.choices.find(x=>x.digits[0]==='M')
const otherPage=solve(hand,tasks.page,touch({},tasks.water,otherWater))
assert.equal(pick(otherPage),'TI')
const withoutDryRule=solve(hand,{...tasks.page,dry:false},wetState)
assert.equal(pick(withoutDryRule),'TI')
assert.equal(pick(solve(hand,tasks.page,{wet:Object.keys(hand.fingers)})),'')
assert.equal(wetState.evidence[0].temperature,'cold')
assert.equal(pick(solve(hand,tasks.page,touch({}, {...tasks.water,cold:false},data.ordinary.water.preferred[0]))),'TM')
const afterWater=run(hand,{wet}),afterDrying=run(hand,{wet:[]})
console.log('wet',summarize(afterWater))
assert.deepEqual(summarize(data.ordinary),['TIM','TIM','I','TI','TIMRL'])
assert.deepEqual(summarize(data.shorter),['TIM','TMR','M','TI','TIMRL'])
assert.equal(pick(afterWater.page),'TM')
assert.deepEqual(afterDrying,data.ordinary)
assert.equal(data.partial.choir.clearance.status,'unknown')
assert.equal(data.shelf.choir.clearance.status,'occupied')
assert.equal(data.shelf.choir.choices.length,0)
for(const key in tasks)assert.deepEqual(data.noPractice[key].choices,data.ordinary[key].choices)
const cue={region:data.ordinary.choir.clearance.region,boxes:[],coverage:true,revision:0,ready:true,performed:true,intent:'wait',access:true,noticed:true,reading:null}
const readings=[{}, {intent:null},{reading:'enter'},{access:false,noticed:false}].map(change=>readCue({...cue,...change}))
assert.deepEqual(readings[0].witness,readings[1].witness)
assert.equal(readings[3].witness,null)
assert.throws(()=>readCue({...cue,boxes:[shelf]}))
const sweep=[]
for(let reach=45;reach<=80;reach++){
 let h=structuredClone(hand);h.fingers.I.reach=reach
 sweep.push({reach,preferred:summarize(run(h,{}))})
}
const changes=sweep.filter((r,i)=>!i||String(r.preferred)!==String(sweep[i-1].preferred))
console.log(changes)
const record=seal({hand,tasks,cases,shorter,data,wetState,otherPage,withoutDryRule,wet,afterWater,afterDrying,cue,readings,sweep,changes},['Iva','Jean'].map(id=>({id,origin:'procedural-fiction',realPersonBasis:false,identifiableOutput:false})))
verifyFiction(record)
writeFileSync('results.json',JSON.stringify(record,null,2))
