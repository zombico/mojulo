// Construct a witness from the shortest successful replays. At run time
// the selector sees only the player's observation history, never the name,
// concealed state, future trace, or a sibling world's input.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {trial,compare} from './probe.mjs'
const load=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)))
const summary=load('summary')
for(const [name,stats] of Object.entries(summary)){
  const p=load(name).calls.filter(c=>c.endings).at(-1).args.play
  const choices=new Map(),starts=new Map()
  const key=obs=>JSON.stringify(obs)
  for(const {places:[at],tape} of stats.individual){
    const r=trial(p,at,tape)
    assert.equal(r.outcome,'win')
    const first=key(r.trace[0])
    if(!starts.has(first))starts.set(first,[])
    starts.get(first).push(at)
    for(let i=0;i<r.turn;i++){
      const id=key(r.trace.slice(0,i+1))
      if(choices.has(id))assert.equal(choices.get(id),tape[i],name+' '+at+' move '+(i+1))
      choices.set(id,tape[i])
    }
  }
  for(const at of Object.keys(p.locations)){
    const first=trial(p,at,p.rules.actions[0]).trace[0]
    let r={outcome:'open',trace:[first]},keys=''
    while(r.outcome==='open'){
      const input=choices.get(key(r.trace))
      assert.ok(input)
      keys+=input
      r=trial(p,at,keys)
    }
    assert.equal(r.outcome,'win')
  }
  console.log(name,'visible histories suffice',choices.size)
  for(const group of starts.values())if(group.length>1)
    console.log('Same opening',compare(p,group))
}

// A route chosen at the opening cannot account for these two pairs.
// Each is initially indistinguishable to a player who sees only rules.see.
for(const [name,a,b,keys,cue] of [
  ['rhythm','mouth','mirror','D.','echo'],
  ['story','bank','winter','K','Kit']
]){
  const p=load(name).calls.at(-1).args.play
  const r=trial(p,a,keys),s=trial(p,b,keys)
  assert.deepEqual(r.trace[0],s.trace[0])
  assert.notEqual(r.trace.at(-1)[cue],s.trace.at(-1)[cue])
  assert.equal(compare(p,[a,b]).status,'none')
}
// Exclude the final one-beat checkpoint from the comparison.
assert.equal(compare(load('tactics').calls.at(-1).args.play,['gate','dusk','aftershock']).status,'none')
