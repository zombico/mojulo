import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,mkdtempSync,mkdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createWorld,openWorld,reciprocalWorld} from '../../world/index.mjs'
import {checkpoint} from '../../world/host.mjs'
import {raster} from '../../world/virtual-gpu.mjs'
import {perspective} from '../../world/eyes.mjs'
import {projector,materialize,band} from './harbour.mjs'
import {init,revise,anticipate} from './kit/merit06.mjs'
import {createRill,season} from './kit/rill.mjs'
import sources from './sources.json' with {type:'json'}
import archived from './reference/season.json' with {type:'json'}

const dir=fileURLToPath(new URL('.',import.meta.url))
const sha=b=>createHash('sha256').update(b).digest('hex')
const read=p=>readFileSync(join(dir,p))
for(const {members} of Object.values(sources))for(const {path,landed} of Object.values(members))
  assert.equal(sha(read(path)),landed,'Source drift at '+path)
const run=(file,cwd=dir,input)=>execFileSync(process.execPath,[join(dir,file)],{cwd,input,encoding:'utf8'})
const policy=run('reference/gpu28.mjs')
assert.match(policy,/decisive: 19736/)
assert.match(policy,/M: 19736,\s*N: 19736,\s*O: 19736/)
function forecast(xs){
  let b=init(),o
  for(const [i,x] of xs.entries()){
    const previous=xs[i-1]??x
    o={x,previous,delta:x-previous}
    b=revise(b,o)
  }
  return anticipate(b,o).reach
}
assert.notEqual(forecast([0,4,8,12]),forecast([12,12,8,12]))
assert.equal(band(0,.25,1),.5)
assert.equal(band(1,.25,.5),0)
const rill=createRill()
assert.equal(sha(read('kit/rill.mjs')),archived.rules)
season(rill)
assert.deepEqual(rill.snapshot(),archived.history)
const bytes=rill.bytes()
rill.restore(archived.history)
assert.deepEqual(rill.bytes(),bytes)
assert.equal(rill.stats().balance,0)
console.log('Merit 06, GPU 28 and Rill passed',rill.stats())

const root=mkdtempSync(join(tmpdir(),'shrine-'))
const output=process.argv[2]&&resolve(process.argv[2])
function save(name,b){
  if(output)writeFileSync(join(output,name+'.png'),b,{flag:'wx'})
}
try{
  if(output)mkdirSync(output,{recursive:true})
  mkdirSync(join(root,'lab'))
  console.log(run('bake.mjs',root))
  assert.deepEqual(readFileSync(join(root,'lab/fit.json')),read('reference/fit.json'))
  const field=readFileSync(join(root,'lab/field24576.bin'))
  const path=join(root,'world'),w=createWorld(path,reciprocalWorld())
  const project=projector(),look={pitch:-12,angle:0}
  const snap=checkpoint(path)
  const first=project(w.current,look)
  const render=(p,r=rill)=>raster(materialize(p,field,r))
  const original=(await w.render(look)).view.camera
  assert.deepEqual(first.packet.cameras[0].worldFraming,original)
  const plain=raster(first.packet),rich=render(first.packet)
  assert.notEqual(sha(plain),sha(rich))
  assert.notEqual(sha(rich),sha(render(first.packet,null)))
  save('light',plain)
  save('blocked',rich)
  assert.deepEqual(project(w.current,look).ran,[])
  const turned=project(w.current,{...look,angle:25})
  save('turned',render(turned.packet))
  assert.deepEqual(turned.ran,['view','frame'])
  assert.notEqual(sha(render(turned.packet)),sha(rich))
  const warm=project(w.current,{...look,angle:25,sun:'#ff8055'})
  save('sun',render(warm.packet))
  assert.deepEqual(warm.ran,['material','frame'])
  assert.notEqual(sha(render(warm.packet)),sha(render(turned.packet)))
  assert.deepEqual(render(project(w.current,look).packet),rich)
  assert.deepEqual(checkpoint(path),snap)
  assert.deepEqual(rill.bytes(),bytes)

  // Verify the inverse projection against the plane of every sampled quad.
  let samples=0
  perspective({...turned.packet,viewBox:{width:160,height:96},sampleSurface(f,x,y,z,footprint,color){
    const [a,b,c]=f.corners[0], [i,j,k]=f.normal
    assert.ok(Math.abs((x-a)*i+(y-b)*j+(z-c)*k)<.003&&footprint>0)
    samples++
    return color
  }})
  assert.ok(samples>100)
  const reach={op:'reach',block:8},slide={op:'slide',block:8,direction:'east'},ask={op:'recruit',block:8,who:'Ren'}
  w.act({op:'learn',from:'Ren',skill:'signals'})
  w.act({op:'move',x:0,y:-1})
  const approach=project(w.current,look)
  save('approach',render(approach.packet))
  for(const action of [
    reach,slide,ask,ask,{op:'spin',limit:1},reach,ask,slide])w.act(action)
  assert.equal(w.current.context.space.paths[0].blocked,null)
  const moved=project(w.current,look)
  assert.ok(moved.ran.includes('shape')&&!moved.ran.includes('material'))
  assert.deepEqual(moved.packet.cameras,approach.packet.cameras)
  const frame=render(moved.packet)
  assert.notEqual(sha(frame),sha(render(approach.packet)))
  assert.notEqual(sha(frame),sha(rich))
  assert.deepEqual(render(projector()(openWorld(path).current,look).packet),frame)
  save('reopened',frame)
  console.log('PASS Stillwater fit, Prime camera, depth, relight, cooperation and return',sha(rich),sha(frame))
}finally{rmSync(root,{recursive:true,force:true})}
