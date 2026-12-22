import {cast,conditions,actions,trials,sites} from './study.mjs'
import {roots} from './core/roots.mjs'
import {verifyFiction,seal} from './core/fiction.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const inhabitants=cast.map(([id,description])=>({id,description,origin:'procedural-fiction',realPersonBasis:false,identifiableOutput:false}))
const names=cast.map(([n])=>n)
assert.equal(roots.fiction.id,'fiction/1')
assert.equal(sites.length,trials.length)
for(let table of trials){
 assert.equal(table.length,8)
 for(let row of table)assert(row.length===4&&[...row].every(c=>c in actions))
}
let fits=[]
const choices=(site,i)=>trials[site].map(r=>r[i])
for(let site=0;site<4;site++)for(let actor=0;actor<4;actor++){
 const query=choices(site,actor)
 const similarity=names.map((_,candidate)=>trials.reduce((n,t,j)=>j===site?n:n+choices(j,candidate).filter((c,k)=>c===query[k]).length,0))
 let winners=names.filter((_,i)=>similarity[i]===Math.max(...similarity))
 fits.push({site:sites[site][0],actor:names[actor],pattern:query.join(''),similarity,winners,verdict:winners.length>1?'abstain':winners[0]===names[actor]?'match':'miss'})
}
const counts=xs=>Object.fromEntries([...new Set(xs)].map(x=>[x,xs.filter(y=>x===y).length]))
let effects={},unique=[],stable=[],collisions=[]
for(const [k,delta] of Object.entries({time:4,helper:2,credit:1})){
 effects[k]=[]
 trials.forEach((t,j)=>t.forEach((row,i)=>{if(!(i&delta)&&row[0]!==t[i+delta][0])effects[k].push([sites[j][0],i+1,i+delta+1,row[0],t[i+delta][0]])}))
}
for(let j=0;j<4;j++)for(let k=0;k<8;k++){
 let r=trials[j][k],row=[sites[j][0],k+1]
 if(!r.slice(1).includes(r[0]))unique.push(row)
 if(new Set(r).size===1)stable.push(row)
 if(r.slice(1).includes(r[0]))collisions.push(row)
}
// Exact shuffle comparison for Leila only. Pin her original gate label.
let shuffle={}
for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++){
 let ids=[0,a,b,c],score=0
 for(let j=0;j<4;j++)for(let k=0;k<j;k++)score+=choices(j,ids[j]).filter((x,z)=>x===choices(k,ids[k])[z]).length
 shuffle[score]=(shuffle[score]||0)+1
 if(!a&&!b&&!c)shuffle.identity=score
}
const stats={counts:counts(trials.flat().map(r=>r[0])),unique,stable,collisionCount:collisions.length,flips:Object.fromEntries(Object.entries(effects).map(([k,v])=>[k,v.length])),overall:counts(fits.map(x=>x.verdict)),leila:fits.filter(x=>x.actor==='Leila'),shuffle}
const bundle=seal({study:'Midgard 04',conditions,sites,actions,columns:names,trials,effects,fits,stats},inhabitants)
assert(verifyFiction(JSON.parse(JSON.stringify(bundle))))
for(let damage of [o=>delete o.fiction,o=>o.fiction.inherited=false,o=>o.inhabitants[0].realPersonBasis=true,o=>o.inhabitants[1].identifiableOutput=true,o=>delete o.inhabitants[2].origin]){
 let clone=structuredClone(bundle);damage(clone);assert.throws(()=>verifyFiction(clone))
}
fs.writeFileSync('readings.json',JSON.stringify(bundle,null,2))
console.log(JSON.stringify(stats))
// How much evidence distinguishes this particular written record?
const cells=trials.flat()
const maskOf=(i)=>cells[i].split('').reduce((m,c,a)=>a&&c!==cells[i][0]?m|(1<<(a-1)):m,0)
const pairs=[]
for(let i=0;i<32;i++)for(let j=i+1;j<32;j++)if((maskOf(i)|maskOf(j))===7)pairs.push([i,j])
const local=trials.map((t,i)=>({site:sites[i][0],indistinguishable:names.slice(1).filter((n,k)=>t.every(r=>r[k+1]===r[0])),pairs:pairs.filter(p=>p.every(j=>Math.floor(j/8)===i)).length}))
const byType=conditions.map((_,k)=>trials.map(t=>t[k][0]).join(''))
const uniform=byType.filter(s=>new Set(s).size===1).length
const histograms=names.map((id,i)=>({id,uniquePatterns:new Set(trials.map(t=>t.map(r=>r[i]).join(''))).size,contextsWithFixedDecision:conditions.filter((_,k)=>new Set(trials.map(t=>t[k][i])).size===1).length}))
const sameSite=pairs.filter(([a,b])=>Math.floor(a/8)===Math.floor(b/8)).length
const summary={pairs,totalPairs:496,sameSite,crossSite:pairs.length-sameSite,local,byType,uniform,histograms}
console.log({count:pairs.length,...summary,pairs:pairs.slice(0,12)})
fs.writeFileSync('distinctions.json',JSON.stringify(seal(summary,inhabitants),null,2))
assert.equal(stats.leila.filter(f=>f.verdict==='match').length,0)
assert.equal(pairs.length,78)
assert.equal(stable.length,12)
assert.equal(new Set(trials.map(x=>x.map(y=>y[0]).join(''))).size,4)
assert.equal(choices(0,0).join(''),choices(0,1).join(''))
assert(pairs.some(([a,b])=>a===2&&b===18))
for(const f of ['readings.json','distinctions.json'])assert(verifyFiction(JSON.parse(fs.readFileSync(f))))
for(const f of ['Midgard-04.md','Mojulo-Fiction.md'])assert(fs.readFileSync(f,'utf8').includes(roots.fiction.notice))
