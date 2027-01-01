// Node 24, no dependencies. Rebuild the evidence with --write.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {rehearseChoices} from '../../../control/lib/world/choices.js'
import {games,source,study} from './study.mjs'
import {instrument} from './witness.mjs'
import {recovery} from './recovery.mjs'

// A cue goes dark on the second turn. The wrong final key always loses.
// An opening rule and a two-view window work. One current view cannot.
const blink={
  locations:{a:{},b:{cue:true,side:true}},
  rules:{actions:'LR',initial:{cue:false,side:false},next:{cue:false},see:['cue'],
    win:['and',['>=','turn',2],['if','side',['>=','action',1],['<','action',1]]],
    lose:['and',['>=','turn',2],['if','side',['<','action',1],['>=','action',1]]]}
}
const {solve}=instrument(blink)
assert.equal(solve({mode:1}),null)
assert.equal(solve({fields:[]}),null)
assert.ok(solve({mode:2}))
assert.ok(solve({mode:'opening'}))
assert.throws(()=>solve({fields:['side']}))
assert.throws(()=>instrument(blink,{limit:1}).solve(),/unknown/)

const rows={}
for(const game of games){
  const play=source(game)
  rehearseChoices(play)
  const r=study(play)
  r.recovery=recovery(play)
  rows[game]=r
  const label=r.fixed?'fixed':r.opening.length?'opening':r.current.length?'current':'history'
  console.log(game,r.starts,label,r.mandatoryKeys,r.recovery.recall.length,'recall cases')
}
assert.equal(Object.values(rows).reduce((s,r)=>s+r.starts,0),26)
assert.deepEqual(games.filter(k=>rows[k].fixed),['stealth','racing','farming'])
assert.deepEqual(games.filter(k=>rows[k].opening?.length),['mill','tactics'])
assert.ok(games.every(k=>rows[k].fixed||rows[k].current.length))
assert.deepEqual(rows.rhythm.current.map(v=>v.set).sort(),[['echo'],['home']])
assert.ok(rows.rhythm.recovery.recall.some(r=>r.window===4&&r.cues.includes('echo')&&
  r.tapes.mouth.endsWith('D..DFL')&&r.tapes.mirror.endsWith('D..DFR')))
assert.deepEqual(rows.stealth.blindControls.map(v=>v.set.join('')),['HLG'])
assert.deepEqual(rows.stealth.controls.map(v=>v.set.join('')),['HG'])
assert.deepEqual(rows.stealth.controls[0].history.map(v=>v.set),[['rail','quay']])
assert.deepEqual(rows.rhythm.controls[0].history.map(v=>v.set),[['echo']])
// The flare erases the visible echo. Swapping only the last key now
// strands each party. The two views match on the last three decisions.
const play=source('rhythm')
const pair=rows.rhythm.recovery.recall.find(r=>r.tapes.mouth.endsWith('D..DFL'))
const trials=Object.entries(pair.tapes).flatMap(([at,keys])=>[
  {at,keys},{at,keys:keys.slice(0,-1)+(keys.endsWith('L')?'R':'L')}
])
const [a,b,c,d]=rehearseChoices({...play,trials}).results
for(const [win,miss] of [[a,b],[c,d]]){
  assert.equal(win.outcome,'win')
  assert.equal(miss.outcome,'open')
  assert.equal(miss.trace.at(-1).oil,2)
  assert.equal(miss.trace.at(-1).home,5)
  const stuck={...play,locations:{[miss.at]:play.locations[miss.at]}}
  assert.equal(instrument(stuck).solve({resume:{[miss.at]:miss.keys}}),null)
}
assert.deepEqual(a.trace.slice(18,21),c.trace.slice(18,21))
assert.equal(a.trace[17].echo,-c.trace[17].echo)
assert.notEqual(a.trace[17].echo,0)
const file=new URL('results.json',import.meta.url)
if(process.argv.includes('--write'))writeFileSync(file,JSON.stringify(rows,null,2)+'\n')
else assert.deepEqual(rows,JSON.parse(readFileSync(file)))
