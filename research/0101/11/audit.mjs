// Stop each branch at its first ending. Counts are paths, never probabilities.
import assert from 'node:assert/strict'
import {book,game,visit} from './replay.mjs'
import {prepare} from './play.mjs'
import {budget} from '../07/recover.mjs'

const read=(r,name,i=-1)=>{
  const j=r.see.indexOf(name)
  assert.ok(j>=0)
  return r.trace.at(i)[j]
}
function survey({places,controls,play},final){
  return places.map(at=>{
    const wins=[]
    let losses=0,lastTurn=0
    function walk(prefix){
      for(const k of controls){
        const keys=prefix+k
        const r=play({at,keys})
        if(r.outcome==='open'){walk(keys);continue}
        lastTurn=Math.max(lastTurn,r.turn)
        if(r.outcome==='loss'){losses++;continue}
        assert.equal(r.outcome,'win')
        wins.push(keys)
        if(final){
          assert.ok(keys.includes('.') && keys.endsWith('GC'))
          assert.ok(read(r,'heelShadow',-3) && read(r,'cedarSlips',-2))
          assert.equal(read(r,'stepsToLid',-2),0)
        }
      }
    }
    walk('')
    const shortest=wins.sort((a,b)=>a.length-b.length)[0]
    return {at,wins,losses,lastTurn,shortest,withoutWaiting:wins.filter(s=>!s.includes('.')).length}
  })
}
const initial=await prepare(visit[0].request.book)
const old=survey(initial,false)
const rows=survey(game,true)
for(const pass of [old,rows])console.table(pass.map(({wins,...rest})=>({...rest,wins:wins.length})))
assert.deepEqual(rows.map(r=>[r.wins.length,r.losses]),[[3,34],[11,248],[40,933]])
assert.equal(initial.play({at:'shrineBend',keys:'BGBGC'}).outcome,'win')
assert.equal(game.play({at:'shrineBend',keys:'BGBGC'}).outcome,'loss')
// A longer fixed sequence can win after a shorter one has already stopped.
// Check prefix compatibility, not just exact equality.
for(const row of rows)for(const keys of row.wins)
  assert.ok(!rows.every(other=>other.wins.some(win=>keys.startsWith(win))))

// One rule of thumb using only information visible BEFORE each input.
for(const {at,shortest} of rows){
  let keys=''
  const first=game.play({at,keys:'.'})
  let state=first.trace[0]
  while(keys.length<budget){
    const get=n=>state[first.see.indexOf(n)]
    keys+=get('cedarSlips')?'C':get('heelShadow')?'G':get('stepsToLid')>0?'B':'.'
    const r=game.play({at,keys})
    state=r.trace.at(-1)
    if(r.outcome!=='open'){assert.equal(r.outcome,'win');break}
  }
  assert.equal(keys.length,shortest.length)
  console.log(at,keys)
}
const play=(at,keys)=>game.play({at,keys})
assert.equal(play('millDoor','..GC').outcome,'win')
assert.ok(read(play('millDoor','.GGC'),'guardHooked'))
assert.equal(play('millDoor','.GGC').outcome,'loss')
assert.equal(play('teaStair','.GG..GC').outcome,'loss')
assert.equal(play('teaStair','.GB..GC').outcome,'win')

// Change exactly one initial value. The authored locations also vary daylight.
const isolated=await prepare({...book,locations:{
  cedar:{stepsToLid:0,light:8},stone:{stepsToLid:1,light:8},earlierDark:{stepsToLid:0,light:7}
}})
const probe=(at,keys)=>isolated.play({at,keys})
assert.ok(read(probe('stone','..G'),'stoneHolds'))
assert.equal(probe('stone','..GC').outcome,'loss')
assert.equal(probe('cedar','..GC').outcome,'win')
assert.equal(probe('cedar','..G...GC').outcome,'win')
assert.equal(probe('earlierDark','..G...GC').outcome,'loss')
assert.equal(probe('earlierDark','..GC').outcome,'win')
console.log('PASS · setting, daylight, patience, recovery and observable choices')

if(process.argv.includes('--time')){
  const trials=visit.at(-1).request.trials
  const cpu=process.cpuUsage(),start=performance.now()
  for(let i=0;i<100;i++)for(const trial of trials)game.play(trial)
  const elapsed=performance.now()-start
  console.log({rounds:100,trialsPerRound:trials.length,elapsedMs:elapsed,cpuUs:process.cpuUsage(cpu)})
}
