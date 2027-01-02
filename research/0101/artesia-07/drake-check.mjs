import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const text=f=>readFileSync(f,'utf8')
const base=text('base/Artesia-06.html')
const T=await import(JSON.parse(base.split('<script type="importmap">')[1].split('</script>')[0]).imports['three-core'])
const tools=base.slice(base.indexOf(' const mat=new Map(),geo=new Map()'),base.indexOf(' // Batch static objects by shape'))
const take=name=>Function('return '+base.split('export const '+name+'=')[1].split('\n')[0])()
const shrines=take('shrines'),pads=take('pads')
const make=Function('T',`const tau=Math.PI*2
${tools}
${text('tidekin.js')}
return tidekin`)(T)
const rig=Function('T','wyrm','pads',`const vault=new T.Scene(),V=(...p)=>new T.Vector3(...p),amber='#ffce61'
${tools}
${text('moorings.js')}
return {clasp9,cords}`)
for(const [id,{color}] of Object.entries(shrines)){
 const body=new T.Group()
 const d=make(id,body,color)
 assert.equal(d.heads.length,id==='crown'?3:1)
 assert.equal(d.wings.length,2)
 let tris=0
 body.traverse(m=>{
  if(!m.isMesh)return
  const g=m.geometry
  for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite))
  assert(g.index.array.every(n=>n<g.attributes.position.count))
  tris+=g.index.count/3
 })
 const links=id==='storm'?rig(T,body,pads):null
 for(let i=0;i<=60;i++){
  const t=i/60
  d.breathe(t*4,t,.6)
  assert(Math.abs(d.wings[0].rotation.z+d.wings[1].rotation.z)<1e-7)
  body.position.set(.31*Math.sin(t),5.91+.36*Math.sin(1.6*t),-42.35)
  body.scale.setScalar(1.26);body.updateMatrixWorld(true)
  body.traverse(m=>assert(m.matrixWorld.elements.every(Number.isFinite)))
  links?.cords.forEach((o,j)=>{
   const [x,z]=pads[j+3]
   o.userData.hang()
   assert(o.instanceMatrix.array.every(Number.isFinite))
   assert(o.userData.sample(0).distanceTo(links.clasp9.getWorldPosition(new T.Vector3()))<1e-6)
   assert(o.userData.sample(1).distanceTo(new T.Vector3(x,2.63,z))<1e-6)
  })
 }
 console.log(id,d.heads.length,'heads',tris,'triangles, 61 poses passed')
}
