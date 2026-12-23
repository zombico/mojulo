// Values for the pinned Bellwater experiment. Run in a rebuilt game-04 folder.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const rows = JSON.parse(readFileSync('view.json', 'utf8'))
assert.equal(rows.length,27)
const initial=rows.slice(3,19), paired=rows.slice(19)
const correct=(x,j)=>x.reviews[j].answer.decision===(x.ok?'accept':'reject')
for (const j of [0,1,2]){
  assert.ok(rows.every(x=>x.reviews[j].log.length<=480))
  assert.equal(initial.filter(x=>correct(x,j)).length,16)
  assert.equal(initial.reduce((count,x)=>count+x.reviews[j].hits.length,0),72)
  assert.equal(paired.filter(x=>correct(x,j)).length,[4,4,8][j])
  assert.ok(rows.find(x=>x.name==='Second watch').reviews[j].log.some(
    ([lane,d,r,end])=>lane===0&&d===50&&r===195&&end==='Ferry'))
}
for(let i=0;i<8;i+=2){
  const a=paired[i], b=paired[i+1]
  assert.deepEqual(a.bare,b.bare)
  assert.ok(a.ok&&!b.ok)
  assert.equal(a.stats.fast,45)
  assert.equal(b.stats.fast,0)
  assert.ok(b.stats.protected>0)
}
console.log('Replay matches the recorded 04 outcomes. These checks describe this fixture only.')
