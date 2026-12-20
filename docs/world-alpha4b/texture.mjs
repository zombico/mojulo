import {readFileSync,writeFileSync} from 'node:fs'
import {learn,imagine,newScore} from '../../control/lib/graph/paint-2d/score.js'
import {mulberry32} from '../../control/lib/graph/city/plan/dice.js'
import assert from 'node:assert/strict'

const tags=JSON.parse(readFileSync('tags.json'))
const w=960,h=540
// Synthetic swatches give known directional structure without external images.
function swatch(word) {
  const rand=mulberry32(151),lin=new Float32Array(3*256*256)
  for(let y=0;y<256;y++) for(let x=0;x<256;x++){
    const jitter=rand()-.5
    const grain=word==='cloth' ? .36*Math.cos(.21*x+.65*Math.sin(.08*y))+.1*Math.sin(.73*y)
      :word==='wood' ? .24*Math.cos(.44*x+2*Math.sin(.036*y+.07*x))+.08*Math.cos(.2*x)
      :word==='water' ? .32*Math.cos(.65*y+2*Math.sin(.08*x+.08*y))
      :.16*Math.cos(.18*y+.7*Math.sin(.12*x))+.12*Math.sin(.28*x+.33*y)
    const a=.42+grain*.7+.11*jitter
    lin.set([a,a*.93,a*.84],3*(x+256*y))
  }
  return {w:256,h:256,lin}
}
const score=newScore()
for(const word of ['cloth','wood','water','stone'])
  learn(score,swatch(word),{word,scale:.0125,seed:31,take:100,source:'synthetic/'+word})

const locked=['karst','lip','buttress','apron','cascade','maple']
function kinds(id) {
  const tag=tags[id-3]
  if(locked.includes(tag)) return null
  if(['south','middle','north'].includes(tag))return 'cloth'
  if(['arcade','stock','roof'].includes(tag))return 'wood'
  return tag==='river'?'water':'stone'
}
for(const view of ['market','cut','span']){
  const owner=Int32Array.from(readFileSync(view+'.owner'),k=>k+3)
  const dist=new Float32Array(Uint8Array.from(readFileSync(view+'.dist')).buffer)
  const scene={w,W:w,H:h,scale:1,dist,focal:JSON.parse(readFileSync(view+'.json')).f/2}
  function sample(heed,seed=41) {
    const {particulars,laid}=imagine(score,scene,{w,h,seen:{owner}},{kinds,seed,heed})
    assert(laid.size>0)
    for(let k=0;k<owner.length;k++) if(!kinds(owner[k])) {
      for(let j=0;j<3;j++) assert.equal(particulars[3*k+j],1)
    }
    return particulars
  }
  const a=sample(1),b=sample(0)
  assert.deepEqual(a,sample(1))
  assert.notDeepEqual(a,b)
  assert.notDeepEqual(a,sample(1,42))
  writeFileSync(view+'.conditioned',Buffer.from(a.buffer))
  writeFileSync(view+'.unlinked',Buffer.from(b.buffer))
  console.log(view,'channels changed by coarse evidence',a.reduce((n,x,i)=>n+(x!==b[i]),0))
}
