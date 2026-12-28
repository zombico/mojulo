import assert from 'node:assert/strict'
import {surfaceBudget as plan} from './surface-budget.mjs'

const offers = [[80,78,0],[40,0,0],[42,0,0],[3,2,0]]
for (const penalty of [0,22]) for (const exact of [false,true]) {
  const previous = [1,2,0,-1]
  for (let pages=0; pages<=8; ++pages) {
    const got = plan(offers,pages,{previous,penalty,exact})
    let min = Infinity
    for (let m=0; m<81; ++m) {
      const modes = offers.map((_,i)=>Math.floor(m/3**i)%3)
      const cost = modes.reduce((a,b)=>a+b,0)
      if (exact ? cost!==pages : cost>pages) continue
      min = Math.min(min,modes.reduce((a,k,i)=>a+offers[i][k]+(previous[i]>=0 && previous[i]!==k?penalty:0),0))
    }
    assert.equal(got.loss,min)
    assert.equal(got.spent,got.counts[1]+2*got.counts[2])
    assert.equal(got.spent,got.modes.reduce((a,b)=>a+b,0))
    assert.ok(exact?got.spent===pages:got.spent<=pages)
  }
}
assert.deepEqual(plan([],0).modes,[])
assert.deepEqual(plan([[0,0,0]],2).modes,[0])
assert.deepEqual(plan(offers,2).modes,[0,1,1,0])
assert.deepEqual(plan(offers,4).modes,[2,1,1,0])
assert.deepEqual(plan([[5,2,0]],2,{previous:[1],penalty:22}).modes,[1])
assert.deepEqual(plan([[5,2,0]],2).modes,[2])
for (const args of [[offers,-1],[offers,.5],[offers,9,{exact:true}],[offers,2,{previous:[1]}],
  [[[0,NaN,1]],1],[[[0,-1,1]],1],[[[,0,0]],2],[offers,3,{penalty:-1}]]) assert.throws(()=>plan(...args))
console.log('PASS surface budget · 36 exhaustive comparisons, reset, slack and invalid inputs')
