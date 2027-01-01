import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {hash} from 'node:crypto'
import assert from 'node:assert/strict'
import ten from '../10/offline.json' with {type:'json'}
import run from '../10/run.json' with {type:'json'}
import {digest} from '../../../world/recipe-node.mjs'
import {locateStageHit} from '../../../world/browser/stage-view.mjs'
const [trail,bench,reference,out]=process.argv.slice(2)
const read=(dir,name)=>readFileSync(join(dir,name))
const rows=JSON.parse(read(trail,'trail.json'))
assert.equal(rows.length,6)
for(const row of rows){
  assert.equal(row.original,840*434)
  assert(row.redraw>=row.changed)
  assert(row.samples.every(s=>s.length===12&&s.every(x=>x>0)))
  if(row.edit==='radius'||row.name==='resident')assert.equal(row.redraw,0)
  if(row.edit==='x'&&row.name==='resident')assert.equal(row.gpuReason,'near plane')
}
const b=JSON.parse(read(bench,'offline.json'))
const images={}
for(const k of ['initial','moved','blue','reopened','second']){
  const file=k+'.png',s=read(bench,file)
  assert(s.equals(read(reference,file)))
  images[k]=hash('sha256',s)
}
const [a,l,r]=b.bench
for(const [i,p] of [a,l,r].entries()){
  assert.deepEqual(p.owner.key,['Quay',run.player.ref,'oak'])
  assert.equal(p.owner.form.analogue.key,'timber')
  assert.equal(p.owner.form.cosmos,'space.levelForm=rooms')
  assert.equal(p.owner.turn,1)
  assert.equal(p.owner.layer,i?1:0)
  assert.equal(p.owner.resource,a.owner.resource)
  assert.equal(p.owner.revision,p.cca.prop.recipe)
  assert.equal(p.cca.address,locateStageHit('Quay',p,[]).address)
  assert.deepEqual(p.cca.cell,a.cca.cell)
  const {owner,...hit}=p
  assert.deepEqual(hit,ten.bench[i])
}
assert.notEqual(a.owner.revision,l.owner.revision)
assert.deepEqual(l.owner.jobs,['lamp','illumination','surfaces','image'])
assert.equal(r.owner.mode,'initiate')
assert.equal(b.work.retained,13)
assert.equal(b.relightPoseBytes,0)
assert.equal(b.restored.changed,0)
assert(!b.pixels.wall.owner)
for(const [name,pixel] of [['player',a],['saved',l]]){
  const html=read(bench,name+'.html').toString()
  const {bundle,checkpoint}=JSON.parse(html.split('id="payload">')[1].split('</script>')[0])
  const pin=checkpoint.definition.recipes.Quay
  assert.equal(digest(pin.manifest),pixel.owner.revision)
  const asset=bundle.stages[pin.digest]
  assert.equal(asset.matter.sha,pixel.owner.resource)
  assert.deepEqual(asset.forms.find(f=>f.id==='oak'),pixel.owner.form)
}
writeFileSync(out,JSON.stringify({rows,bench:b,images},null,2)+'\n')
console.log('PASS motion, lamp, five matched frames, owner to pin and prepared resource, CCA, reopening and 6 edit views')
