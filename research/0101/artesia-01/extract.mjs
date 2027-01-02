import {lib,control} from '../fighter-02/setup.mjs'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const base=process.argv[2],out=base+'/AR01',demo=base+'/demo'
mkdirSync(out,{recursive:true})
const json=f=>JSON.parse(read(f,'utf8'))
const built=json(base+'/built.json'),game=json(demo+'/recipe/game.json')
const old=game.levels.map(l=>json(demo+'/recipe/'+l.ref+'.json'))
const {buildBus}=await lib('worlds/event-bus'),{buildGameStoreKernel}=await lib('game/store-kernel')
const {sceneCues,sceneBus,sceneContract}=await lib('playscape/ui/scenes')
const {questView,questProgram}=await lib('playscape/ui/quests')
const {lightCues}=await lib('playscape/ui/lights')
const {lowerCues}=await lib('playscape/ui/cues')
const hero=m=>m.entities.find(e=>e.pilotable).rule
const ev=i=>{
 const s=read(demo+'/levels/'+game.levels[i].ref+'.html','utf8')
 const page=JSON.parse(s.split('const EVENTS = ')[1].split(';\n')[0])
 return Object.fromEntries(['vars','reactions','watches','scenes','quests','grammar','sources'].filter(k=>page[k]).map(k=>[k,page[k]]))
}
const ruins=ev(2),port=ev(1),cave=ev(4),m=built[2],scene=m.play.scenes.find(s=>s.id==='ramba-freed')
const flag=scene.sets[0],guard=hero(m).guardHeld,light=m.play.lights.find(l=>l.joins===flag)
const foes=m.play.cues.filter(c=>c.then.add==='__won_gate_fight')
const group=m.play.cues.find(c=>c.id==='won-gate-fight')
const identities=foes.map(c=>c.when.down)
assert.equal(foes.length,3)
assert.deepEqual(scene,old[2].play.scenes.find(s=>s.id===scene.id))
assert.deepEqual(questProgram(m.play),ruins.quests)
assert.equal(hero(old[4]).guardHeld,undefined)
assert.equal(hero(old[4]).guardTint,undefined)
assert.ok(hero(old[4]).guard)
assert.deepEqual(built.map(l=>l.game.levelRef.replace(/^g-level-/,'')),game.levels.map(l=>l.ref.split('-level-')[1]))
for(const l of built){
 assert.equal(hero(l).guardHeld,guard)
 assert.equal(hero(l).guardTint,hero(m).guardTint)
 assert.ok(l.play.held.includes(flag)&&l.play.carry==='story')
}
assert.deepEqual(built[4].game.wins,old[4].game.wins)
const lower=solo=>{
 const sc=structuredClone(scene)
 if(solo)sc.when.on='cue:'+foes[0].id
 const play={...m.play,scenes:[sc]}
 const joins=lightCues(play).find(c=>c.id==='light-'+light.who+'-joins')
 const lowered=lowerCues({cues:[...foes,group,...sceneCues(play),joins]})
 const bus=sceneBus(play)
 return {vars:{['flag-'+light.leaves]:0,...bus.vars},watches:lowered.watches,reactions:[...lowered.reactions,...bus.reactions],quests:questProgram(play)}
}
const fresh=lower(false),early=lower(true)
for(const k of ['watches','reactions'])for(const row of fresh[k])assert.ok(ruins[k].some(r=>JSON.stringify(r)===JSON.stringify(row)),JSON.stringify(row))
const contract=sceneContract(m.game,m.play)
const storyWrite=contract.on['flag:'+flag].emit
const merchant=port.scenes.filter(s=>s.beats.some(b=>b.name==='Carys'))
const lair=sceneBus(built[4].play)
const data={ruins,port,cave,fresh,early,flag,guard,identities,light,scene,merchant,storyWrite,store:game.store,lair,
 wins:built[4].game.wins,tint:hero(m).guardTint,route:game.levels.map(l=>l.title),originalGate:hero(old[4]).guardHeld??null,
 revisedGate:hero(built[4]).guardHeld,heart:cave.grammar.hearts.per}
write(out+'/facts.json',JSON.stringify(data))
write(out+'/kernel.mjs',[buildBus,buildGameStoreKernel,questView].map(f=>'export '+f.toString()).join('\n'))
for(const name of ['choices','concept'])write(out+'/'+name+'.js',read(control+'/lib/world/'+name+'.js'))
console.log(identities,guard,storyWrite,merchant.length,light)
