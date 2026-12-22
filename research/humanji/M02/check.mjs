import assert from 'node:assert/strict'
import {manifest,base,people} from './now.mjs'
import {focus} from './core/aggregate.mjs'
import fs from 'node:fs'
const ref=manifest()
const delta=(a,b)=>Object.keys(a).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]))
const pairs={
 'Corrected message received':{correctionRead:true},
 'Planter outside passage':{planter:0},
 'Both corrections':{planter:0,correctionRead:true},
 'Closed sash':{windowOpen:false},
 'Upright silent':{pianoSound:false},
 'Wind away from hedge':{plumeEast:false},
 'Fold tucked inside':{fold:false},
 'Order cancelled with clearance restored':{planter:0,agreement:false},
 'One loaf short':{loaves:11},
 'Permission alone revoked':{agreement:false}}
let out={}
for(const [name,p] of Object.entries(pairs)){
 const m=manifest(p)
 out[name]={patch:p,changedFacts:delta(ref.facts,m.facts),changedViews:delta(ref.views,m.views),singleCartHandoffPossible:m.facts.singleCartHandoffPossible}
 assert.throws(()=>focus(m.world,ref.group,'opening'),/stale/)
}
assert.deepEqual(out['Corrected message received'].changedFacts,[])
assert.deepEqual(out['Planter outside passage'].changedViews,[])
assert.deepEqual(out['Closed sash'].changedViews,['ruth'])
assert.deepEqual(out['Upright silent'].changedViews,['dev','ruth','pip'])
assert.deepEqual(out['Wind away from hedge'].changedViews,['patch'])
assert.deepEqual(manifest({fold:false}).views.patch,manifest({plumeEast:false}).views.patch)
assert.deepEqual(manifest({windowOpen:false}).views.ruth,manifest({pianoSound:false}).views.ruth)
assert.deepEqual(manifest({planter:0,agreement:false}).views.leila,manifest({planter:0}).views.leila)
assert.equal(ref.facts.margin,-60)
assert.equal(ref.facts.freeLoaves,0)
assert.equal(ref.views.leila.account[0],'I lack permission')
assert.equal(ref.facts.allowed,true)
assert.equal(focus(ref.world,ref.group,'opening').value.clearance,650)
let cases=0,agree=0,split=0,hidden=0
const bits=[true,false]
for(let planter of [0,209,210,211,270,500])for(let agreement of bits)for(let correctionRead of bits)for(let bakeryKey of bits)for(let windowOpen of bits)for(let pianoSound of bits)for(let fold of bits)for(let plumeEast of bits){
 let m=manifest({planter,agreement,correctionRead,bakeryKey,windowOpen,pianoSound,fold,plumeEast})
 let ok=m.facts.singleCartHandoffPossible
 assert.equal(ok,planter<=210&&agreement&&bakeryKey)
 assert.equal(m.views.patch.evidence.odor,fold&&plumeEast)
 assert.equal(m.views.ruth.evidence.audible,windowOpen&&pianoSound)
 assert.equal(m.views.leila.account[0]==='I have permission',correctionRead&&agreement)
 assert.equal(m.views.june.evidence.ownPassage,planter<=480)
 assert.equal(m.facts.locked,true)
 if(m.views.leila.account[0]==='I have permission'&&ok)agree++
 if(ok&&!correctionRead)hidden++
 if(!ok&&correctionRead&&agreement)split++
 cases++
}
for(let k in people)assert(ref.world.entities[ref.views[k].place])
const results={cases,scope:'synthetic combinations, not probabilities',possibleAndRecognized:agree,possibleWithoutRecognizedPermission:hidden,permissionRecognizedButHandoffBlocked:split,out}
fs.writeFileSync('present.json',JSON.stringify(ref,null,2))
fs.writeFileSync('contrasts.json',JSON.stringify(results,null,2))
console.log(JSON.stringify(results))
