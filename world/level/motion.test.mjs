import assert from 'node:assert/strict'
import {Vector3,PerspectiveCamera,OrthographicCamera} from '../../control/public/vendor/three/three.core.min.js'
import {planarRate,twoLinks,composeView,resourceMargin} from './motion.mjs'
const v=(...x)=>new Vector3(...x)
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8, [a,b])
for(const [x,z] of [[0,0],[1,1],[.3,-.9],[7,9]]){
 const d=planarRate(x,z,-37)
 close(Math.hypot(d.x,d.z),37*Math.min(1,Math.hypot(x,z)))
}
assert.throws(()=>planarRate(0,0,1,0))
assert.deepEqual(planarRate(1,2,3,3),{x:1,z:2})
const origin=v(0,0,0)
let links=0
for(const [a,b] of [[1,1],[2.15,2.02],[1,1.6]])for(const side of [-1,1])for(const tip of [v(0,0,0),v(.01,0,0),v(.5,1,0),v(0,0,-1),v(2,0,0),v(10,8,3)]){
 const target=tip.clone()
 const {joint,end,reachable}=twoLinks(origin,tip,v(0,0,1),a,b,side)
 assert.ok(tip.equals(target))
 close(origin.distanceTo(joint),a)
 close(joint.distanceTo(end),b)
 const r=tip.length()
 assert.equal(reachable,r<=a+b&&r>=Math.abs(a-b))
 if(reachable)close(tip.distanceTo(end),0)
 links++
}
assert.throws(()=>twoLinks(origin,v(0,0,1),v(1,0,0),0,2))
const mid=twoLinks(origin,v(1,0,0),v(0,0,1),1,1)
assert.ok(mid.joint.y>0)
for(const cam of [new PerspectiveCamera(),new OrthographicCamera()]){
 const aim=v(1,2,0)
 composeView(cam,v(8,10,6),aim,{aspect:16/9,span:12,fov:57,roll:.07})
 const focus=aim.clone().project(cam)
 close(focus.x,0);close(focus.y,0)
 if(cam.isPerspectiveCamera)close(cam.fov,57)
 else close((cam.right-cam.left)/(cam.top-cam.bottom),16/9)
 assert.throws(()=>composeView(cam,origin,aim,{aspect:0}))
}
const threshold={strict:true,rate:.23,quantum:.1}
assert.equal(resourceMargin(.24,.24,threshold).ready,false)
close(resourceMargin(.24,.24,threshold).wait,.1)
close(resourceMargin(0,.24,threshold).wait,1.1)
assert.equal(resourceMargin(.24001,.24,threshold).ready,true)
assert.equal(resourceMargin(.4,.4).ready,true)
assert.equal(resourceMargin(.39,.4).wait,Infinity)
close(resourceMargin(.39,.4).shortage,.01)
console.log('PASS signed planar motion,',links,'two-link poses, both projections and threshold equality')
