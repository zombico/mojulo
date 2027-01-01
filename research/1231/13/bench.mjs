// Re-export the actual 10 save, with the same two prepared lamp edits and take.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {hash} from 'node:crypto'
import {exportHTMLFile} from '../../../world/standalone.mjs'
import {checkpoint} from '../../../world/host.mjs'
import expected from '../10/run.json' with {type:'json'}
const [save,motion,out]=process.argv.slice(2)
const pin=checkpoint(save).definition.recipes.Quay
assert.equal(pin.digest,expected.player.digest)
assert.equal(pin.ref,expected.player.ref)
assert.equal(hash('sha256',readFileSync(motion)),expected.motion)
const take=JSON.parse(readFileSync(motion))
take.camera={pos:[3,0.38,1.62],target:[3,4.6,1.14],vfov:63}
for(const [i,a] of take.actors.entries()){
  const dx=(i?3.99:2.05)-a.frames[0].at[0],dy=(i?3.56:2.70)-a.frames[0].at[1]
  for(const f of a.frames){
    for(const p of [f.at,f.feet.L.at,f.feet.R.at]){
      p[0]=i?3.99-(p[0]+dx-3.99):p[0]+dx
      p[1]=i?3.56-(p[1]+dy-3.56):p[1]+dy
    }
    if(i)f.yaw-=Math.PI
    assert(f.at[1]<4)
  }
}
const stageMoves=[{index:0,color:'#428fff'},{index:1,cast:'authored',color:'#39dfff'}]
  .map(edit=>({region:'Quay',...edit}))
exportHTMLFile(save,join(out,'player.html'),{stageMotion:take,stageMoves,goldenDefaults:true})
