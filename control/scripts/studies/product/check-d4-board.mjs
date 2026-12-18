import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'

const dir=process.argv[2]
const boards=JSON.parse(readFileSync(join(dir,'boards.json')))
assert.deepEqual(boards.map(b=>b.id),['A','B','C'])
assert.equal(boards[0].trials.length,15)
assert.ok(boards[0].trials.every(t=>t.hits.length))
for(const b of boards){
  assert.equal(b.cases.length,6)
  assert.ok(b.crossing>70&&b.crossing<72)
  for(const c of b.cases){
    assert.ok(Math.abs(c.residualW)<1e-6)
    assert.equal(c.minV.camera<13.5,c.mOhm===80&&c.stage==='peak')
    if(b.id==='A')assert.equal(c.copperW,null)
    else assert.ok(Math.abs(c.boardW-c.losses.reduce((s,x)=>s+x,0)-(b.id==='C'?c.regulatorW:0))<1e-9)
  }
  if(b.id==='A')continue
  assert.deepEqual(b.hits,[])
  assert.equal(b.holes.length,3)
  for(const p of b.pads){
    const ends=b.tracks.filter(t=>t.net===p.net&&[t.points[0],t.points.at(-1)].some(([x,y])=>x===p.x&&y===p.y))
    assert.ok(ends.length,p.label)
  }
  execFileSync('kicad-cli',['pcb','drc','--exit-code-violations','-o',join(dir,b.id+'.txt'),join(dir,'D4-'+b.id+'.kicad_pcb')],{stdio:'inherit'})
}
console.log('D4 board study checks passed')
