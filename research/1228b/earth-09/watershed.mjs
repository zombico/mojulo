// Earth 09 | Anatomy of a watershed. From a fresh output directory on Node 24
// run node /path/to/research/1228b/earth-09/watershed.mjs --check
// for address.json and tree.sqlite. Omit --check for 26 raw 512-square tiles.
// Each row runs west to east starting in the north. Five native float32 values
// per pixel: bed elevation, bare fraction, water depth, cover and signed channel
// distance (1e7 if absent). Coordinates and elevations use metres.
// This is a stand-alone relational study. It writes only a local earth09 table.
// The test seed selects the bracket. Other seeds may have no such wet/dry pair.
// The named route is sampled at vertices. Monotone prescribed water does not
// establish hydraulic validity. Use audit.section to inspect the bank step.
import {atlasField,composeAtlas} from '../../../control/lib/graph/terrain/terrain-atlas.js'
import {atlasKernel} from '../../../control/lib/graph/terrain/atlas-kernel.js'
import {DatabaseSync} from 'node:sqlite'
import {isMainThread,Worker,workerData} from 'node:worker_threads'
import {writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const N=512, count=26
const hash=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex')
export function watershed(seed='earth09'){
 const world={seed,features:[{feature:'river'},{feature:'range'},{feature:'coast',side:'S'}]}
 const A=atlasField({world}),P=composeAtlas(world),k=A.kernel,c=P.declared[0].chan
 const [x,y]=A.atlas.focus
 const dist=([a,b])=>Math.hypot(a-x,b-y)
 const i=c.pts.reduce((a,p,j)=>dist(p)<dist(c.pts[a])?j:a,0)
 const [a,b]=c.pts[i],l=dist([a,b])
 const point=t=>[a+(x-a)*t/l,b+(y-b)*t/l]
 const wet=t=>k.waterAt(...point(t))!==null
 let lo=0,hi=l
 assert(wet(lo)&&!wet(hi),'need a wet to dry bracket')
 for(let j=0;j<50;j++){let t=(lo+hi)/2;if(wet(t))lo=t;else hi=t}
 const bank=point(hi+.001),r=k.riverAt(...bank)
 const route=c.pts.map((p,j)=>[...p,c.lvl[j],c.half[j]])
 let nearest={distance:Infinity}
 for(let j=1;j<route.length;j++){
  const [u,v,z,h]=route[j-1],dx=route[j][0]-u,dy=route[j][1]-v
  const t=Math.max(0,Math.min(1,((bank[0]-u)*dx+(bank[1]-v)*dy)/(dx*dx+dy*dy||1)))
  const distance=Math.hypot(bank[0]-u-t*dx,bank[1]-v-t*dy)
  if(distance<nearest.distance)nearest={distance,segment:j-1,half:h+t*(route[j][3]-h),surface:z+t*(route[j][2]-z)}
 }
 assert(Math.abs(nearest.distance-nearest.half)<.02&&Math.abs(nearest.surface-r[2])<.02)
 const section=[-20,-5,-1,-.1,-.01,-.001,.001,.01,.1,1,5,20,40,60,100].map(offset=>{
 const q=point(hi+offset);return {offset,ground:k.groundAt(...q),water:k.waterAt(...q)}})
 const wetted=route.filter(([x,y])=>k.waterAt(x,y)!==null).length
 const identity=hash([world,route,bank])
 const spans=Array.from({length:count},(_,j)=>A.atlas.span/2**j)
 const views=spans.map((width,j)=>({width,centre:bank.map(x=>x*(1-2**-j))}))
 const nodes=[['atlas',null,world],['river','atlas',{route,reach:i}],['bank','river',{bank,width:2*r[1],surface:r[2],ground:k.groundAt(...bank)}],['sediment','bank',{key:identity.slice(0,8),texture:'illustrative gravel'}]]
 const audit={nearest,section,wetted,vertices:route.length,rises:route.slice(1).filter((p,j)=>p[2]>route[j][2]).length,head:c.lvl[0],mouth:c.lvl.at(-1),wet:point(lo-.01),dry:point(hi+.01),index:i,identity}
 assert.equal(audit.rises,0);assert(wet(lo-.01)&&!wet(hi+.01))
 const meta={seed,atlas:A.atlas,bank,station:nodes[2][2],audit,views}
 return {meta,nodes,K:A.K}
}
function sample(K,meta,j){
 const k=atlasKernel(K),{width,centre:[cx,cy]}=meta.views[j],step=width/N
 const data=new Float32Array(N*N*5)
 for(let v=0;v<N;v++)for(let u=0;u<N;u++){
 const x=cx+(u+.5-N/2)*step,y=cy-(v+.5-N/2)*step
 const [z,bare,r,w,cover]=k.landAt(x,y,step),at=5*(v*N+u)
 data[at]=z;data[at+1]=bare;data[at+2]=w!==null&&w>z?w-z:0;data[at+3]=cover;data[at+4]=r?r[0]-r[1]:1e7}
 return data}
if(!isMainThread&&workerData?.earth09){
 const {meta,K,job}=workerData
 for(let j=job;j<count;j+=5){writeFileSync('tiles/'+j+'.bin',sample(K,meta,j));console.log('tile',j)}
}else if(import.meta.main){
 const {meta,nodes,K}=watershed()
 const db=new DatabaseSync('tree.sqlite')
 db.exec('CREATE TABLE IF NOT EXISTS earth09(id TEXT PRIMARY KEY,parent TEXT REFERENCES earth09(id),payload TEXT); BEGIN;')
 const put=db.prepare('INSERT INTO earth09 VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,parent=excluded.parent')
 for(const [id,parent,value] of nodes)put.run(id,parent,JSON.stringify(value))
 db.exec('COMMIT');db.close()
 const read=new DatabaseSync('tree.sqlite',{readOnly:true})
 const path=read.prepare("WITH RECURSIVE p AS (SELECT * FROM earth09 WHERE id='sediment' UNION ALL SELECT e.* FROM earth09 e JOIN p ON e.id=p.parent) SELECT * FROM p").all()
 assert.deepEqual(path.map(x=>x.id),['sediment','bank','river','atlas'])
 const [sed,place,river,world]=path.map(x=>JSON.parse(x.payload))
 assert.equal(hash([world,river.route,place.bank]),meta.audit.identity)
 assert.equal(sed.key,meta.audit.identity.slice(0,8))
 read.close()
 const k=atlasKernel(K)
 const inspect=({width,centre})=>{const [x,y]=place.bank.map((x,i)=>centre[i]+((x-centre[i])/width)*width);return [x,y,k.groundAt(x,y),k.waterAt(x,y)]}
 const visits=meta.views.map(inspect)
 assert.deepEqual(visits,meta.views.slice().reverse().map(inspect).reverse())
 assert(visits.every(([x,y,h,w])=>Math.hypot(x-place.bank[0],y-place.bank[1])<1e-7&&Math.abs(h-place.ground)<1e-6&&w===null))
 writeFileSync('address.json',JSON.stringify(meta,null,2));console.log(meta.audit,place)
 if(!process.argv.includes('--check')){
 mkdirSync('tiles',{recursive:true})
 for(let job=0;job<5;job++)new Worker(new URL(import.meta.url),{workerData:{earth09:true,meta,K,job}})
 }
}
