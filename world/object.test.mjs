import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createWorld,openWorld,harbourWorld,tideBench,printObject,printLayout,objectPlate,previewRecipe,bindRecipe} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'
import {verifyPortable} from './recipes.mjs'
import {readGreybox} from '../control/lib/graph/level/greybox-scene.js'
import {exportHTML} from './standalone.mjs'

// Check the emitted bytes independently of the box bounds and the packer.
function shells({bytes,triangleCount},expected){
  const edges=new Map()
  let volume=0
  assert.equal(bytes.readUInt32LE(80),triangleCount)
  assert.equal(bytes.length,84+50*triangleCount)
  for(let o=84;o<bytes.length;o+=50){
    const points=Array.from({length:3},(_,j)=>[0,1,2].map(k=>bytes.readFloatLE(o+12+j*12+k*4)))
    for(const [i,p] of points.entries()){
      const q=points[(i+1)%3],reverse=q+'|'+p
      if(edges.has(reverse))edges.delete(reverse)
      else {assert.ok(!edges.has(p+'|'+q));edges.set(p+'|'+q,true)}
    }
    const [[a,b,c],[d,e,f],[g,h,i]]=points
    volume+=(a*(e*i-f*h)+b*(f*g-d*i)+c*(d*h-e*g))/6
  }
  assert.equal(edges.size,0)
  assert.ok(Math.abs(volume-expected)<expected*1e-5)
}

const root=mkdtempSync(join(tmpdir(),'object-'))
const dir=join(root,'world')
try{
  const w=createWorld(dir,harbourWorld()),at='Quay',ref='tide'
  const mount={op:'bench',ref}
  w.reviseObject(at,mount)
  const first=w.object(at)
  assert.deepEqual(first.size,[1560,478,440])
  assert.deepEqual(first.fit,{overlaps:[],detached:[],offDeck:[]})
  assert.deepEqual(first.source,tideBench())
  const pin=w.constitution.recipes.Quay
  assert.equal(readGreybox(pin.manifest).blocks.length,28)
  assert.equal(first.collisions.length,18)
  assert.deepEqual(first.collisions[0].metres.at,[.72,-2.48,0])
  assert.throws(()=>w.act({op:'move',x:.8,y:-2.48}),/Blocked by tide\/slat-/)
  assert.equal(w.current.tick,0)
  assert.throws(()=>w.reviseObject(at,mount),/already/)
  const frozen=checkpoint(dir),stale=openWorld(dir)
  const revise=(source,revision=1)=>({op:'revise',ref,revision,source})
  for(const patch of [s=>s.units='m',s=>s.instances[1].id=s.instances[0].id,s=>s.parts[0].size[0]=-1,
    s=>s.placements.pop(),s=>s.anchor.floor=4,s=>s.ink=[[[0,0],[2,1]]],s=>s.parts[0].paint='url(x)',s=>s.scale=0]){
    const source=tideBench()
    patch(source)
    assert.throws(()=>w.reviseObject(at,revise(source)))
  }
  assert.deepEqual(frozen,checkpoint(dir))
  const occupied=tideBench()
  occupied.anchor.xy=[0,0]
  assert.throws(()=>w.reviseObject(at,revise(occupied)),/clear floor/)
  assert.deepEqual(checkpoint(dir),frozen)
  const mesh=printObject(first)
  assert.equal(mesh.plan.plateCount,1)
  assert.equal(mesh.triangleCount,216)
  shells(mesh,first.parts.reduce((n,p)=>n+p.volumeMm3,0)/1000)
  assert.throws(()=>printObject(first,2),/plate/)
  assert.throws(()=>printLayout({...first.source,scale:1}),/exceeds/)
  const many=printLayout({...first.source,scale:8},[210,70,100])
  assert.ok(many.plateCount>1)
  assert.equal(new Set(many.placements.map(p=>p.id)).size,18)
  const ink=tideBench()
  ink.ink=[[[.15,.31],[.3,.32]]]
  ink.title='<Tide & Sun>'
  w.reviseObject(at,revise(ink))
  const marked=w.object(at)
  assert.equal(w.constitution.recipes.Quay.digest,pin.digest)
  assert.deepEqual(marked.collisions,first.collisions)
  assert.equal(marked.parts.every(p=>p.status==='retained'),true)
  assert.match(objectPlate(marked),/&lt;Tide &amp; Sun&gt;/)
  assert.match(objectPlate(marked),/<polyline/)
  assert.deepEqual(printObject(marked).bytes.subarray(80),mesh.bytes.subarray(80))
  assert.throws(()=>stale.reviseObject(at,revise(ink)),/Stale/)
  assert.throws(()=>w.reviseObject(at,revise(ink)),/Stale object/)
  ink.parts.at(-1).size[0]=1740
  ink.anchor.turn=90
  w.reviseObject(at,revise(ink,2))
  const second=w.object(at)
  assert.deepEqual(second.previousSize,[1560,478,440])
  assert.deepEqual(second.size,[1740,478,440])
  assert.equal(second.parts.at(-1).previousSize[0],1560)
  assert.deepEqual(second.parts.filter(p=>p.status==='revised').map(p=>p.part),['slat'])
  assert.deepEqual(second.collisions[0].metres.at,[1.28,-3.04,0])
  assert.equal(second.collisions[0].metres.turn,90)
  assert.match(objectPlate(second),/>1740</)
  assert.deepEqual(second.collisions.map(c=>c.id),first.collisions.map(c=>c.id))
  assert.equal(w.current.tick,0)
  assert.equal(w.revision,3)
  const data=checkpoint(dir)
  await verifyPortable(data.definition)
  for(const change of [p=>p.object.source.title='altered',p=>p.object.previous.parts[0].size[0]++,p=>p.manifest.blocks.at(-1).size[0]++,p=>delete p.object]){
    const bad=structuredClone(data)
    change(bad.definition.recipes.Quay)
    assert.throws(()=>importWorld(join(root,'invalid'),bad))
  }
  const resumed=importWorld(join(root,'copy'),exportHTML(dir))
  assert.deepEqual(resumed.object(at),second)
  assert.deepEqual(printObject(resumed.object(at)).bytes,printObject(second).bytes)
  const row={ref:'new',manifest:{kind:'greybox',blocks:[pin.manifest.blocks[0]]}}
  assert.throws(()=>bindRecipe(w,at,row,previewRecipe(w.constitution,at,row).pin.digest),/Remove the mounted/)
  w.reviseObject(at,{op:'remove',ref,revision:3})
  assert.equal(w.constitution.recipes.Quay.manifest.blocks.length,10)
  assert.throws(()=>w.object(at),/No object/)
  w.reviseObject(at,{op:'mount',ref,source:{version:1,units:'mm',title:'Pair',scale:2,ink:[],
    anchor:{floor:1,xy:[0,-1],turn:0},parts:[{id:'peg',size:[30,20,10],paint:'#f0ab45'}],
    instances:[{id:'left',part:'peg'},{id:'right',part:'peg'}],
    placements:[{id:'left',at:[0,0,0],yaw:0},{id:'right',at:[0,0,12],yaw:90}]}})
  const pair=w.object(at)
  assert.deepEqual(pair.fit.detached,['right'])
  pair.source.anchor.xy=[4,-1]
  w.reviseObject(at,revise(pair.source))
  assert.deepEqual(w.object(at).fit.offDeck,['left'])
  const cast=join(root,'cast')
  const actor=createWorld(cast,harbourWorld())
  actor.character({op:'create',role:'Iva',base:'sola',ref:'scout'})
  actor.character({op:'approve',ref:'scout',revision:0,take:{id:'signal',fps:24,
    clips:[{clip:'reach',frames:48,step:2}],shots:[{start:0,camera:'wide',rigRegister:'cel',yaw:25}]}})
  const approved=actor.performance('signal',17)
  actor.reviseObject(at,mount)
  actor.act({op:'learn',from:'Ren',skill:'signals'})
  actor.act({op:'walk',to:'Tower'})
  actor.reviseObject(at,revise(ink))
  const both=importWorld(join(root,'both'),JSON.stringify(checkpoint(cast)))
  assert.equal(both.current.at,'Tower')
  assert.equal(both.current.tick,2)
  assert.equal(both.object(at).size[0],1740)
  assert.deepEqual(both.performance('signal',17),approved)
  console.log('PASS character, prior performance and object revision after crossing and resume')
  console.log('PASS assembly identity, fixed collision, selective measurements, isolated annotation, prior revision, closed STL volume, multiple plates and portable return')
}finally{rmSync(root,{recursive:true,force:true})}
