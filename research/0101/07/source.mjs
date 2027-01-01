// Run against the archived release, never the branch's patched copies.
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

export const revision='33bfcca60649096c29784ab57d3e294a92470556'
export async function studio(folder){
  const base=pathToFileURL(resolve(folder,'control')+'/')
  const file=p=>new URL(p,base)
  assert.equal(JSON.parse(readFileSync(file('package.json'))).version,'3.3.0')
  const hook=registerHooks({resolve(s,c,next){
    return next(s.startsWith('@/lib/')?file(s.slice(2)+(s.endsWith('.js')?'':'.js')).href:s,c)
  }})
  const load=p=>import(file('lib/graph/'+p+'.js'))
  const [quick,runner,intent,resonance,concerns,rails,chapters,registry,mechanics,live,bus]=await Promise.all([
    'gameworld/quick','gameworld/runner','gameworld/intent','gameworld/resonance','gameworld/concerns',
    'gameworld/rails','gameworld/chapters','cosmos/registry','game/mechanics','worlds/controllable/compose','worlds/event-bus'
  ].map(load))
  hook.deregister()
  function inventory(){
    const paths=execFileSync('git',['ls-tree','-r','--name-only',revision],{encoding:'utf8'}).split('\n')
    const list=re=>paths.filter(x=>re.test(x))
    const facets={}
    for(const [id,settings] of Object.entries(registry.capabilityRegistry())){
      const status={}
      for(const s of Object.values(settings))for(const {status:k} of Object.values(s.values))status[k]=(status[k]??0)+1
      facets[id]={settings:Object.keys(settings).length,status}
    }
    const ids=rows=>rows.map(r=>r.id)
    return {revision,facets,genres:Object.keys(intent.GENRES),rails:rails.RAIL_IDS,departments:ids(chapters.DEPARTMENTS),
      chapters:ids(chapters.CHAPTERS),concerns:ids(concerns.CONCERNS),resonances:ids(resonance.RESONANCES),
      mechanics:mechanics.MECHANIC_KINDS,skills:list(/\/SKILL\.md$/),catalysts:list(/^control\/lib\/mcp\/catalysts\/.*\.md$/),
      book:list(/^control\/book\/.*\/recipe\.json$/)}
  }
  const E=live.composeLive()
  function specimen(alarms,dt){
    const book=quick.quickWorld({id:'pass',quick:{goal:'sneak',guards:1,alarms},style:{kit:'trail-valley'}})
    const orders=runner.runSteps(book,{ref:'pass'}).map(s=>s.order)
    const {cube}=intent.cubeOfWorld(book)
    const opened=resonance.resonanceCheck(cube,orders).filter(r=>r.laid && r.held)
    const m=orders.find(o=>o?.manifest?.game).manifest
    const g=m.entities.find(e=>e.rule?.mind?.perception==='sight')
    const terminal=m.game.mechanics.find(x=>x.kind==='unseen')
    assert(g && terminal && opened.some(r=>r.id==='watched-sneak'))
    return {cube,opened,orders:orders.length,rig:{g,terminal,dt},studies:resonance.resonancesOf(cube)
      .filter(r=>opened.some(a=>a.id===r.id)).map(({id,of,when,lowers})=>({id,of,when,lowers}))}
  }
  function connect({g,terminal,dt}){
    const goal=mechanics.lowerMechanic(terminal.kind,terminal,{})
    assert.deepEqual(goal.errors,[])
    function play(bits){
      // A controlled test rig for one channel. Intervene on distance before
      // each real step. Preserve mind, timestamps, cast, bus and terminal.
      const w=E.createWorld({entities:[
        {id:'p',pilotable:true,rule:{type:'platform',speed:0,eye:0,collideHeight:1.7},
          body:{type:'mesh',hittable:true,hp:100},transform:{pos:[6,0,0],heading:Math.PI}},
        {...structuredClone(g),transform:{pos:[0,0,0],heading:0}}]})
      const state=bus.createBusState(goal.world),events=[]
      let prev=E.castFacts(w).prev
      for(let i=0;i<bits.length;i++){
        const guard=w.byId[g.id]
        guard.transform.pos=[0,0,0]
        guard.transform.heading=0
        w.byId.p.transform.pos=[bits[i]==='1'?6:40,0,0]
        E.stepWorld(w,{},dt,{ground:()=>0})
        const facts=E.castFacts(w,prev)
        prev=facts.prev
        const start=state.log.length
        bus.processEvents(state,facts.events)
        bus.processEvents(state,bus.watchEvents(state))
        if(facts.events.some(e=>e.type==='seen'))events.push(i+1)
        assert.equal(state.metrics.dropped,0)
        if(state.log.slice(start).some(e=>goal.on[e.type]?.end==='fail'))return {stop:i+1,events}
      }
      return {stop:0,events}
    }
    return {play,question:bits=>play(bits).stop}
  }
  return {inventory,specimen,connect}
}
