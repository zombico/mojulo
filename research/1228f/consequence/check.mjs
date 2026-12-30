// Node 24. Supply only trusted exports. Each process owns a fresh player.
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

const [studio,original,revised]=process.argv.slice(2)
if(!revised)throw Error('Supply studio directory, F05B HTML and F05C HTML')
const here=fileURLToPath(new URL('.',import.meta.url))
const read=file=>readFileSync(file,'utf8')
const data=file=>JSON.parse(read(file).match(/id="payload">(.+?)<\/script>/)[1])
const first=data(original),last=data(revised)
assert.deepEqual(first.checkpoint,last.checkpoint)
const client='world/browser/client.mjs'
assert.deepEqual({...first.bundle,modules:{...first.bundle.modules,[client]:last.bundle.modules[client]}},last.bundle)
const {visits,screens}=JSON.parse(read(join(here,'visits.json')))
assert.equal(visits.length,15)
assert.equal(new Set(visits.map(v=>v.id)).size,15)
assert.deepEqual([first.checkpoint.at,first.checkpoint.tick,first.checkpoint.authorRevision],['Quay',1,3])
const tmp=mkdtempSync(join(tmpdir(),'harbour-'))
const history=join(tmp,'history.json'),image=join(tmp,'view.png')
function exercise(html,weather,steps,sequence=[]){
  writeFileSync(history,JSON.stringify(steps))
  execFileSync(process.execPath,[join(here,'play.mjs'),resolve(studio),html,weather,history,image,
    ...(sequence.length?['--check',JSON.stringify(sequence)]:[])])
  return JSON.parse(read(history))
}
try{
  // The interim build had different wording for the same light selector.
  const interim=join(tmp,'interim.html')
  last.bundle.modules[client]=last.bundle.modules[client]
    .replace("'Check route light for '","'Signal to '").replace("'Route light'","'Route signal'")
  writeFileSync(interim,read(revised).replace(/id="payload">(.+?)<\/script>/,
    ()=> 'id="payload">'+JSON.stringify(last).replaceAll('<','\\u003c')+'</script>'))
  const files={original,interim,revised}
  for(const visit of visits){
    assert.equal(visit.steps.length,7)
    const steps=visit.steps.map(r=>({...r,screen:screens[r.screen]}))
    for(const step of steps.slice(1))assert.ok(step.prediction && step.chosen!=='Unavailable')
    const replay=exercise(files[visit.client],visit.weather,steps)
    assert.ok(replay.some(r=>r.screen.lines[0]==='Tower'))
    const sol=replay.findIndex(r=>r.chosen==='Learn soundings from Sol')
    assert.ok(sol>0 && sol<replay.length-1)
    assert.ok(replay[sol-1].screen.choices.some(s=>s.includes('Walk to Tower · Requires soundings [disabled]')))
    assert.ok(replay[sol].screen.choices.some(s=>s.endsWith('Walk to Tower')))
    if(visit.client==='revised'){
      assert.equal(replay[sol-1].screen.looking,'Check route light for Tower')
      assert.equal(replay[sol].screen.looking,replay[sol-1].screen.looking)
    }
    console.log('Verified',visit.id,visit.client,visit.weather)
  }
  // Independent prescribed probes, excluded from the player counts.
  const trial=(weather,sequence)=>exercise(revised,weather,[],sequence).map(r=>r.screen)
  const route=[2,4,1,2,1,3]
  const regular=trial('original',route),later=trial('later',route)
  assert.deepEqual(regular.slice(0,3),later.slice(0,3))
  for(const run of [regular,later]){
    assert.equal(run[1].lines[1],run[2].lines[1])
    assert.equal(run[2].looking,'Check route light for Tower')
    assert.equal(run[3].looking,run[2].looking)
    assert.match(run[2].choices[2],/Requires soundings.*disabled/)
    assert.equal(run[3].choices[1],'2. Walk to Tower')
    assert.equal(run[4].lines[0],'Tower')
    assert.equal(run[6].lines[0],'Desk')
    assert.match(run[6].lines[1],/18 TURNS LEFT/)
    assert.equal(run[6].choices[0],'1. Offer to W')
  }
  assert.match(regular[3].lines[3],/soundings \(clears fog\)/)
  assert.doesNotMatch(later[3].lines[3],/clears fog/)
  assert.notEqual(regular[3].image,later[3].image)
  assert.equal(regular[4].image,regular[5].image)
  assert.notEqual(later[4].image,later[5].image)
  assert.equal(regular[5].image,later[5].image)
  assert.match(later[5].lines[3],/dispatch \(clears fog\)/)
  const skip=trial('original',[2,1,2,4])
  assert.equal(skip[4].lines[0],'Desk')
  assert.match(skip[4].choices[0],/Requires dispatch.*disabled/)
  const offer=trial('original',[2,1,2,1,3,1])
  assert.match(offer[6].choices[0],/Accept as W/)
  assert.match(offer[6].lines[4],/Water E .*Keeper E .*Revision 1/)
  console.log('PASS',visits.length,'visits, route focus, separate weather, dispatch and offer')
}finally{
  rmSync(tmp,{recursive:true,force:true})
}
