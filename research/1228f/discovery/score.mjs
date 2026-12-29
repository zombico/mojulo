// Recount archived decisions or recover one exact text for a new reader.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const data = JSON.parse(readFileSync(new URL('observations.json',import.meta.url),'utf8'))
const {sources,general,specific,example,suffixes,sessions} = data
const phases = ['source','general','example','specific','transfer']
const requested = process.argv[2]
function card({stage,slot}) {
  if (stage === 'source') return sources[slot]
  const body = stage === 'general' ? general : specific + (stage === 'example' ? example : '')
  return body + suffixes[slot]
}
assert.equal(sessions.length,20)
for (const [i,row] of sessions.entries()) {
  assert.equal(row.reader,i+1)
  assert.equal(row.stage,phases[Math.floor(i/4)])
  assert.equal(row.slot,i%4)
  assert.match(row.rating,/^[YMN]{10}$/)
  assert.ok(Number.isInteger(row.unaidedMentions))
}
if (requested) {
  const row = sessions.find(s=>String(s.reader)===requested)
  assert.ok(row,'Specify a reader from 1 to 20')
  console.log(card(row))
} else {
  console.log('Unaided mentions',sessions.reduce((sum,s)=>sum+s.unaidedMentions,0))
  console.log('Stage     01 02 03 04 05 06 07 08 09 10   Yes  Maybe  Skip  Control yes')
  for (const phase of phases) {
    const rows = sessions.filter(s=>s.stage===phase)
    const yes = Array.from({length:10},(_,i)=>rows.filter(s=>s.rating[i]==='Y').length)
    const totals = [...'YMN'].map(k=>rows.reduce((n,s)=>n+s.rating.split(k).length-1,0))
    const controls = yes[1]+yes[5]+yes[8]
    console.log(phase.padEnd(10),yes.join('  '),'  ',totals.join('     '),'    ',controls)
  }
}
