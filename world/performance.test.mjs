import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {plan2D} from '../control/lib/graph/animation2d/studio.js'
import {frameLayers} from '../control/lib/graph/animation2d/composite.js'
import {openWorld,createWorld,harbourWorld} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'
import {exportHTML} from './standalone.mjs'
import {compileTake,performancePlayer} from './performance.mjs'
import {screeningHTML} from './screening.mjs'

const root=mkdtempSync(join(tmpdir(),'perform-'))
const path=name=>join(root,name)
try{
  const dir=path('original'),world=createWorld(dir,harbourWorld())
  const ref='person-a'
  world.character({op:'create',base:'brann',role:'Iva',ref})
  const frozen=world.current.character.record
  const take={id:'watch',fps:24,clips:[{clip:'reach',frames:48,step:2},{clip:'pair15',frames:96}],
    acting:[{frame:0},{frame:16,mouth:.8,target:[5,3]},{frame:18,mouth:0}],
    cues:[{kind:'voice',ref:'word.wav',start:12,end:23},{kind:'sound',ref:'bell.wav',start:17,end:19}],
    shots:[{start:0,camera:'wide',yaw:-15,to:40,rigRegister:'cel'}]}
  const approve={op:'approve',ref,revision:0,take}
  const stale=openWorld(dir)
  world.character(approve)
  assert.throws(()=>stale.character(approve),/Stale revision/)
  assert.throws(()=>world.character(approve),/already approved/)
  const initial=checkpoint(dir)
  assert.deepEqual(initial.character.record,frozen)
  assert.equal(initial.tick,0)
  const before=world.performance('watch',17)
  assert.equal(before.sourceFrame,16)
  assert.equal(before.pose.face.AU25,.8)
  assert.deepEqual(before.cues.map(c=>c.offset),[5,0])
  before.acting.target[0]=1000
  assert.equal(world.performance('watch',17).acting.target[0],5)
  for(const patch of [{clips:[{clip:'unknown',frames:10}]},{fps:0},{cues:[...take.cues,take.cues[0]]},{acting:[{frame:1}]},
    {cues:[{kind:'voice',start:0,end:999,ref:'x'}]},{record:frozen},{shots:[]}]){
    assert.throws(()=>world.character({...approve,take:{...take,id:'invalid',...patch}}))
  }
  assert.throws(()=>world.performance('watch',144),/outside/)
  assert.throws(()=>screeningHTML(initial,'watch','<script>unsafe</script>'),/CLOSE 05/)
  assert.deepEqual(checkpoint(dir),initial)
  writeFileSync(path('review.html'),exportHTML(dir))
  execFileSync(process.execPath,['--experimental-vm-modules','--experimental-webstorage',
    '--localstorage-file='+path('local'),fileURLToPath(new URL('./browser/standalone.test.mjs',import.meta.url)),root,'performance'],{stdio:'inherit'})
  const cut=importWorld(path('back'),readFileSync(path('recut.html'),'utf8'))
  const saved=cut.current.character.takes[0]
  assert.equal(saved.shots.length,2)
  assert.equal(cut.revision,3)
  assert.equal(cut.current.tick,0)
  const order=cut.order2D('watch'),plan=plan2D(order)
  const original=compileTake(initial.character.takes[0]),recut=compileTake(saved)
  for(let i=0;i<144;i++){
    const {view,...a}=original(i),{view:camera,...b}=recut(i)
    assert.deepEqual(a,b)
    const layer=frameLayers(plan,'watch',i).rigs[0]
    assert.equal(layer.ref,ref)
    assert.equal(layer.sample+layer.start,b.sourceFrame)
    assert.equal(layer.register,camera.register)
    assert.deepEqual(layer.acting,b.acting)
  }
  const f=cut.performance('watch',17)
  assert.deepEqual(f.pose,before.pose)
  assert.equal(f.view.yaw,90)
  assert.equal(f.view.register,'world')
  assert.equal(recut(48).t,0)
  assert.equal(recut(23).cues.length,0)
  const play=performancePlayer(saved)
  play(110)
  assert.deepEqual(play(17).pose,f.pose)
  cut.character({op:'edit',ref,revision:0,edit:{op:'dress',fit:0}})
  cut.act({op:'learn',skill:'signals',from:'Ren'})
  cut.act({op:'walk',to:'Tower'})
  assert.throws(()=>cut.character({...approve,take:{...take,id:'next'}}),/Stale character/)
  cut.character({...approve,revision:2,take:{...take,id:'next'}})
  const data=checkpoint(path('back'))
  const resumed=importWorld(path('copy'),JSON.stringify(data))
  assert.deepEqual(resumed.performance('watch',17),f)
  assert.deepEqual(resumed.current.character.takes[0].record,frozen)
  assert.equal(resumed.current.character.takes[1].record.revision,2)
  assert.equal(resumed.current.character.record.practice.length,frozen.practice.length+1)
  // The optional renderer is supplied by its owner and stays outside the checkout.
  if(process.argv[2]){
    const renderer=readFileSync(process.argv[2],'utf8')
    assert.throws(()=>screeningHTML(data,'watch,watch',renderer),/Duplicate take/)
    const html=screeningHTML(data,'next,watch',renderer)
    const fromFilm=importWorld(path('screening'),html)
    assert.deepEqual(fromFilm.performance('watch',17),f)
    const reels=JSON.parse(html.split('<script type="application/json" id="payload">')[1].split('</script>')[0]).reels
    assert.deepEqual(reels.map(r=>r.id),['next','watch'])
    for(const {id,frames,order} of reels){
      assert.deepEqual(order,resumed.order2D(id))
      assert.equal(frames.length,144)
      assert.equal(frames[17].sourceFrame,16)
      assert.deepEqual(frames[17].view,resumed.performance(id,17).view)
    }
    console.log('PASS two approved revisions in one screening and native return')
  }
  const conflict=structuredClone(data)
  conflict.character.takes[1].record.name='Wrong name'
  assert.throws(()=>importWorld(path('invalid'),conflict),/Conflicting/)
  for(const corrupt of [t=>t.record.ref='someone',t=>t.record.revision=99,t=>t.shots[1].start=0,t=>t.id='next',t=>t.record.practice[0].watch=0]){
    const bad=structuredClone(data)
    corrupt(bad.character.takes[0])
    assert.throws(()=>importWorld(path('invalid'),bad))
  }
  console.log('PASS 144 frames, mid-hold offline recut, 2D layer parity, cue offsets, acting, practice and JSON return')
}finally{rmSync(root,{recursive:true,force:true})}
