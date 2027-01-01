import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { load } from './load.mjs'
import { intentionGuide } from '../../../control/lib/mcp/machine-guide.js'
const { rehearseTabletop: rehearse } = await load('tabletop-rehearsal')
const { readTableUi } = await load('table-ui')
const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url)))
const lookup = name => ({schema:{properties:{play:{},tabletop:{}}}})
for(const brief of ['Make a board game.', 'Create a turn-based strategy game.', 'Build a worker placement game.']){
  const guide = intentionGuide(brief,lookup)
  assert.match(guide,/get_game_vocab\(\{"id":"tabletop"\}\)/)
  assert.match(guide,/run_experiment_sweep/)
  assert.doesNotMatch(intentionGuide(brief+' No simulation.',lookup),/run_experiment_sweep/)
  assert.doesNotMatch(intentionGuide(brief,n=>n==='export_game'?null:lookup(n)),/export_game/)
  assert.doesNotMatch(intentionGuide(brief,n=>n==='run_experiment_sweep'?null:lookup(n)),/run_experiment_sweep/)
  assert.match(intentionGuide(brief,n=>n==='create_game'?null:lookup(n)),/unavailable/)
}
for(const brief of ['Inspect this board game.', 'Change a board game.', 'Create a game without a hex board.', 'Create a tabletop RPG.', 'Make a real-time strategy game.', 'Build a racing game.', 'Create a board game and create a portrait.'])
  assert.doesNotMatch(intentionGuide(brief,lookup),/game · tabletop/)
const summary={}
for (const name of ['islands','workshops','crossings']) {
  const {calls,brief,orientation}=read(name+'/visit.json')
  assert.match(orientation,/game · tabletop/)
  assert.match(intentionGuide(brief,lookup),/game · tabletop/)
  assert.deepEqual(calls.map(c=>c.tool),['get_game_vocab',...Array(3).fill('run_experiment_sweep'),'create_game','export_game'])
  assert.equal(calls[0].args.id,'tabletop')
  const {tabletop}=read(name+'/game.json')
  const {ui,...original}=tabletop
  assert.deepEqual(readTableUi(ui),[])
  assert.deepEqual(original,calls[4].args.tabletop)
  assert.deepEqual(original.game,calls[3].args.play.tabletop.game)
  const counts={actions:0}
  for(const {args,digest} of calls.slice(1,4)){
    const report=rehearse(args.play)
    for(const row of report.results){
      const key=row.outcome?.reason??row.reason
      counts[key]=(counts[key]||0)+1
      counts.actions+=row.trace.length
      delete row.position // New position summaries were added after the measured visit.
    }
    assert.equal(createHash('sha256').update(JSON.stringify(report)).digest('hex'),digest)
  }
  summary[name]=counts
}
console.table(summary)
const tabletop=read('workshops/game.json').tabletop
const report=rehearse({tabletop,trials:[[],[2],[2,0],[999]]})
const [start,market,reply,bad]=report.results
assert.equal(market.trace[0].move,'place Market')
assert.equal(market.actor,'Rowan')
assert.equal(reply.actor,'Pine')
assert.deepEqual(reply.position.pools[0],{wax:2,tin:2})
assert.deepEqual(reply.position.costs.Lantern,{wax:2,tin:2})
assert.ok(reply.legal.includes('place Lantern')&&!reply.legal.includes('place Market'))
assert.equal(bad.reason,'illegal')
assert.deepEqual(bad.position,start.position)
for (const trials of [[],Array(13).fill([]),[Array(25).fill(0)],[[false]],[[-1]],[[1.1]],[['move']]]) assert.throws(()=>rehearse({tabletop,trials}))
assert.throws(()=>rehearse({tabletop,trials:[[]],rules:{}}))
assert.throws(()=>rehearse({tabletop:{...tabletop,clock:{base:5}},trials:[[]]}))
for (const howToPlay of [null, ' ', 42, 'x'.repeat(481)]) assert.ok(readTableUi({howToPlay}).length)
for (const id of ['placement','rounds','cards','island-economy','tiles','duel','field-duel','deck-turns']) {
  const examples=await load('fixtures/'+id)
  for (const [kind,make] of Object.entries(examples)) if(typeof make==='function'){
    const input={tabletop:{game:make()},trials:[Array(24).fill('auto')]}
    const r=rehearse(input)
    assert.deepEqual(rehearse(input),r,kind)
    assert.ok(r.results[0].outcome||r.results[0].reason==='open',kind)
  }
}
console.log('PASS · routes, original traces, outputs, rejection, resource visibility and deterministic fixture replies')
