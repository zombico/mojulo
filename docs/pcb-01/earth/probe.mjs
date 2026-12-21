import {page} from './source/docs/world-alpha6g/page.mjs'
import * as T from './source/control/public/vendor/three/three.module.min.js'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=f=>readFileSync(new URL('./source/docs/world-alpha'+f,import.meta.url),'utf8')
const helpers=page().split('\n').filter(l=>/^const (\{sin,|add=|rgb=|wall=)/.test(l)).join('\n')
const cliff=read('6f/cliff.js').split('window.cut=(()=>{')[1].split('// Sky holds')[0]
const {observer,observe,base,touch,face,camera,grid}=Function('T',helpers+'\n'+cliff+`
const tiles=[22,26,30,34,38].map(d=>({d,low:grid(d,4)})),verts={array:[]}
const camera=new T.PerspectiveCamera(50,1.5,.06,100)
camera.position.set(-6.86,1.72,-25.5)
camera.lookAt(2,1.72,-25.5)
`+read('6g/observer.js')+'\nreturn {observer,observe,base,touch,face,camera,grid}')(T)
const q=[28.625,1.625],x=touch(...q)
console.log('gap mm',1000*Math.abs(x-base(...q)))
for(const target of [null,q,null,[30,1.625]]){observer.contact=target;console.log(target,observe(),observer.signals.map(r=>r.contact));assert.equal(x,touch(...q))}
observer.contact=null;camera.lookAt(-9.28,1.72,-30.2);console.log('toward',observe());assert.equal(x,touch(...q))
console.log('off grid gap mm',1000*Math.abs(touch(28.64,1.64)-face(28.64,1.64)))
const g=grid(26,16),p=g.attributes.position
for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+g.attributes.rise.getX(i))
const mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))
for(const [d,y] of [q,[28.64,1.64]]) {
 const ray=new T.Raycaster(new T.Vector3(0,y,-d),new T.Vector3(-1,0,0))
 const x=ray.intersectObject(mesh)[0].point.x
 console.log(d,y,'mesh',x,'touch',touch(d,y),'face',face(d,y))
 assert(Math.abs(x-touch(d,y))<1e-6)
}
