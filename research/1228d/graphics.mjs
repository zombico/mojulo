import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../../control/public/vendor/three/three.core.min.js'
import {windField} from './river/wind.mjs'
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
const json=p=>JSON.parse(read(p))
const ranges=read('shot/ranges.js')
const makeRanges=Function(ranges+';return makeRanges')()
const cache=makeRanges(1,.25)
const geometry=new T.BufferGeometry()
geometry.setAttribute('position',new T.Float32BufferAttribute(
  [-4,0,4].flatMap(x=>[x,0,0,x,.1,0,x,0,.1]),3))
geometry.setIndex([0,1,2,3,4,5,6,7,8])
function visible(x,hint=true) {
  const planes=[1,-1,0,0,0,0].map(sign=>new T.Plane(new T.Vector3(sign,0,0),sign?1-sign*x:1))
  return cache.query(geometry,planes,{blocks:0,planes:0,repeated:0},hint)
}
for(const [x,span] of [[0,[3,3]],[0,[3,3]],[4,[6,3]],[-4,[0,3]],[1.25,[3,3]],[1.26,[0,0]]]){
  assert.deepEqual(visible(x),span)
  assert.deepEqual(visible(x,false),span)
}
geometry.translate(4,0,0)
cache.invalidate(geometry)
assert.deepEqual(visible(0),[0,3])
assert.equal(cache.info().built,2)
// Run the Four Studies static-batch adapter with an actual Three camera.
const adapter=read('shot/transfer.js').split('// Preserve one moving object')[0].replace(/^import .*$/m,'')
const attach=Function('T',ranges+'\n'+adapter+';return indexRanges')(T)
const mesh=new T.Mesh(geometry)
attach(mesh)
const camera=new T.OrthographicCamera(-1,1,1,-1,.1,10)
for(const [x,count] of [[20,0],[0,9]]){
  camera.position.set(x,0,2)
  camera.updateMatrixWorld()
  mesh.onBeforeRender(null,null,camera)
  assert.equal(geometry.drawRange.count,count)
  mesh.onAfterRender()
  assert.equal(geometry.drawRange.count,Infinity)
}
const scene=read('plate/scene.js')
const advance=Function('clamp','exp','smooth',scene.slice(scene.indexOf('function advance'),scene.indexOf('let root,'))+';return advance')(
  x=>Math.min(1,Math.max(0,x)),Math.exp,x=>x*x*(3-2*x))
// Exercise the actual carrier on a transformed Three object, stubbing the decorative meshes.
const carrier=Function('T','advance','cell',`
  const V=(...xyz)=>new T.Vector3(...xyz), Q=()=>new T.Quaternion()
  const exp=Math.exp, window={}, rhino={scale:1}, root=new T.Object3D()
  const [port,seal,railA,railB]=Array.from({length:4},()=>new T.Object3D())
  function parts(){} function flash(){}
  ${scene.slice(scene.indexOf('function carry('),scene.indexOf('window.shot='))}
  return carry`)
for(let i=0;i<2;i++){
  const hit=json('plate/strike'+i+'.json'), frozen=json('plate/frozen'+i+'.json')
  assert.equal(hit.part,['cellR','cellL'][i])
  const part=new T.Object3D()
  const local=new T.Vector3(...hit.xyz)
  part.position.copy(new T.Vector3(...frozen.point).sub(local))
  const carry=carrier(T,advance,name=>{assert.equal(name,hit.part);return part})
  part.translateY(2)
  part.rotateY(.45)
  const live=carry(hit,3,4,null), locked=carry(hit,3,4,frozen)
  assert.deepEqual(live.anchor,part.localToWorld(local.clone()).toArray())
  assert.deepEqual(locked.anchor,frozen.point)
  assert(live.delta===0 && locked.delta>=2 && live.repair)
  assert.equal(advance(0,2).trip,-1)
  const active=advance(hit.energy,2)
  assert(active.trip>0 && active.shoe===1 && active.core<.1)
}
const AsyncFunction=Object.getPrototypeOf(async()=>{}).constructor
for(const p of ['camera/stage','plate/scene','shot/shot','shot/rig','shot/price/setup','shot/price/record','shot/price/light'])
  new AsyncFunction(read(p+'.js'))
for(let i=1;i<=4;i++){
  const src=read('shot/r'+i+'.js')
  assert.equal(Buffer.byteLength(src),[3278,3430,3644,2158][i-1])
  new Function(src)
}
for(const k of ['A','B','C','control']) new Function(read('shot/price/studies/'+k+'.js'))
const ledger=json('shot/price/pairs.json')
assert.equal(new Set(ledger.map(row=>row[0])).size,82)
const sums=[0,0,0,0,0]
for(const [key,tri,calls,pages,freed,added,dropped,draws,after,now,samples] of ledger){
  assert.equal(after,tri-freed+added)
  assert.equal(now,calls-dropped+draws)
  assert(added<=freed && draws<=dropped && pages<=36 && samples===26)
  if(key<76) [tri,after,calls,now,pages].forEach((x,i)=>sums[i]+=x)
}
assert.deepEqual(sums,[24273212,22677468,5520,5361,480])
const config={seed:17,speed:3.5,dir:0,scale:1.45,z0:.045,evolve:8,veer:.4,gust:1.12}
const wind=windField(config)
assert.deepEqual(wind.at(1,1,2,0),windField(config).at(1,1,2,0))
assert.notDeepEqual(wind.at(1,1,2,0),wind.at(1,1,2,1))
console.log('PASS current-camera ranges, draw reset, plate sensor, shot scripts, 82 archived pairs and wind')
