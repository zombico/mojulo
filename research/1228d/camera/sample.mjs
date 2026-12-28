// Port of the Golden Rectangle director. A frame is [seconds, lens, cut, page limit].
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const plans=JSON.parse(readFileSync(new URL('plans.json',import.meta.url)))
export function sample(id) {
  const ix='ABCDEF'.indexOf(id)
  const {shots}=plans[id], frames=[]
  assert(shots.length>=1 && shots.length<=3)
  for (const [j,{keys,length,motion,pages}] of shots.entries()) {
    assert(keys.length>=1 && keys.length<=3 && ['linear','ease'].includes(motion))
    assert(Number.isInteger(length) && length>0 && Number.isInteger(pages) && pages>=0 && pages<=36)
    for(const k of keys) assert(k.length===8 && k.every(Number.isFinite) && k[6]>=12 && k[6]<=65)
    for(let i=0;i<length;i++){
      const t=i/Math.max(1,length-1)*(keys.length-1), a=Math.floor(t)
      let u=t-a
      if(motion==='ease') u=u*u*(3-2*u)
      const lens=keys[a].map((x,k)=>x+(keys[Math.min(a+1,keys.length-1)][k]-x)*u)
      frames.push([.5+3*Math.floor(ix/3)+frames.length/14,lens,10*ix+j,pages])
    }
  }
  assert.equal(frames.length,42)
  assert(frames.reduce((sum,f)=>sum+f[3],0)<=756)
  return frames
}
