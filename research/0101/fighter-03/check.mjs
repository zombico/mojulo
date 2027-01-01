import {lib} from '../fighter-02/setup.mjs'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const source=process.argv[2]||'/tmp/road2', out=process.argv[3]||'/tmp/road3'
mkdirSync(out,{recursive:true})
const {versusArenaData}=await lib('versus/versus-page')
const {compileFighter}=await lib('versus/versus-compile')
const {composeFight,withFightFormats,FIGHT_AXES}=await lib('versus/versus-format')
const {playExchange,rehearseExchange,sparringPartner}=await lib('versus/exchange')
const {newVersus,stepVersus,readRules}=await lib('versus/versus-core')
const {runVersus}=await lib('versus/versus-match')
const roster=JSON.parse(readFileSync(source+'/roster.json'))
const arena=withFightFormats(versusArenaData({roster,half:7.5})), {builds,limbs}=arena.formats
const sets=[arena.roster.map(r=>r.recipe),limbs].map(set=>set.map(f=>compileFighter(f)))
const [a,b]=sets[0]
function trial(from,pads,mirror=false){
  const {rules,choices}=composeFight({from})
  const f=choices.attacks==='limbs'?sets[1]:sets[0]
  return playExchange([f[0],mirror?f[0]:f[1]],{gap:600,...pads},null,rules)
}
const light='L 5*9 M 5*9 H'
const touch=trial('duel',{a:light})
assert.equal(touch.verdict.w,0)
assert.equal(trial('duel',{a:'L',b:'4*30'}).verdict,undefined)
assert.equal(trial('duel',{a:'L',b:'L'},true).verdict.w,-1)
assert.equal(trial('road',{a:light}).verdict,undefined)
assert.equal(trial('grip',{a:light}).verdict,undefined)
assert.equal(trial('grip',{a:'T'}).verdict.w,0)
assert.equal(trial('grip',{a:'T',b:'T'}).verdict,undefined)
assert.equal(trial('grip',{a:'T',frames:6}).verdict,undefined)
assert.equal(trial('ring',{a:'4*50'}).verdict.w,1)
assert.equal(trial('ring',{a:'4*50',b:'4*50'},true).verdict,undefined) // camera span stops equal retreat
assert.equal(trial('rush',{a:light}).moves.length,3)
assert.equal(trial('road',{a:light}).moves.length,1)
assert.equal(trial('iron',{a:light}).moves[0][2],'stand.1')
assert.ok(trial('rush',{a:'8*9 5*2 8'}).events.some(e=>e[1]==='airjump'))
assert.ok(trial('iron',{a:'8 5*10'}).events.some(e=>e[1]==='sidestep'))
const ctx={fighters:[a,b]}, idle=[{x:0,y:0,b:0},{x:0,y:0,b:0}]
let s=stepVersus(newVersus(ctx,{rules:{intro:1,finish:'ring'}}),idle,ctx)
s.p[0].x=-1850;s.p[0].y=400;s.p[0].st='air';s.p[0].vy=-5
assert.ok(!stepVersus(s,idle,ctx).verdict)
s.p[0].vx=100
for(let i=0;i<15;i++)s=stepVersus(s,idle,ctx)
assert.ok(!s.verdict)
for(const bad of [{from:'unknown'},{motion:'flight'},{defense:'always'},{attacks:'auto'},{finish:'unknown'},{timer:0},{rounds:100},{attack:'limbs'}])assert.throws(()=>composeFight(bad))
assert.throws(()=>readRules({finish:'unknown'}))
const sweep=rehearseExchange({versus:{fighter:sparringPartner,format:{from:'rush',finish:'ring',attacks:'limbs'}},trials:[{gap:950,a:'4*60'}]})
assert.equal(sweep.trials[0].verdict.w,1)
assert.equal(sweep.format.rules.airActions,2)
assert.ok(sweep.cards[0].moves['stand.1'])
console.log('matched inputs',JSON.stringify({duel:touch,classic:trial('road',{a:light}),rush:trial('rush',{a:light})}))
const count=Object.values(FIGHT_AXES).reduce((n,axis)=>n*Object.keys(axis).length,1)
assert.equal(new Set(builds.map(r=>JSON.stringify(r.choices))).size,count)
const records=[]
for(const [i,{choices,rules}] of builds.entries()){
  assert.deepEqual(composeFight(choices).rules,rules)
  const fighters=sets[+(choices.attacks==='limbs')]
  // Swap seats on the same pair. Use the Rome lane and the full match clock.
  for(const seats of [[0,1],[1,0]]){
    const pair=seats.map(k=>fighters[k])
    const args={fighters:pair,rules:{...rules,half:7500}}
    const match=runVersus({...args,log:true,seed:1})
    assert.equal(match.state.phase,'matchEnd')
    const replay=runVersus({...args,players:[0,1].map(i=>({pads:match.pads.map(f=>f[i])}))})
    assert.deepEqual(replay.state,match.state)
    records.push({choices,seats,winner:match.winner,rounds:match.rounds,wins:match.wins,frames:match.frames,hash:match.hash,last:match.state.verdict?.why??(match.state.timer?'ko':'time')})
  }
  if((i+1)%18===0)console.log('matches',records.length)
}
console.log('final round',Object.groupBy?Object.fromEntries(Object.entries(Object.groupBy(records,r=>r.last)).map(([k,v])=>[k,v.length])):records.length)
writeFileSync(out+'/matches.json',JSON.stringify(records,null,2))
