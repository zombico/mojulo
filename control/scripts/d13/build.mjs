import {materialHouse} from './packing.mjs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {mkdirSync} from 'node:fs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const checks=JSON.parse(read('checksums.json'))
function fixture(name){
 const bytes=gunzipSync(read('fixtures/'+name+'.gz'))
 assert.equal(createHash('sha256').update(bytes).digest('hex'),checks[name],name)
 return bytes
}
mkdirSync('final',{recursive:true})
write('final/history.json',fixture('history.json'))
import {compile} from './surfaces.mjs'
import assert from 'node:assert/strict'
const meta=JSON.parse(fixture('history.json')),slots=meta.slots,src='ochre/04/rack/tier-3/crate-1'
const patches=k=>JSON.parse(fixture('Sky-S12-'+k+'.json')).patches
const full=patches('Intact'),landing=patches('Moved').filter(p=>p.substrate===src)
import {bakeAssembly} from '../../lib/graph/scene/webgpu-assembly.js'
import {writePage} from '../webgpu-geocube/page.mjs'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
const out='final/',dir=out+'pack',path=dir+'/packs/World/scene.json'
const zero=[0,0,0],frames={world:{at:zero}}
const inspection={time:0,aisle:[1,1,7,4],cool:zero,warm:zero,overhead:Array(3).fill(zero),sides:Array(6).fill(zero),rear:Array(3).fill(zero),sweep:zero}
const groups={site:[],roof:[],upper:[],source:[],landing:[]}
const palette={'roof-panel':'a35c42',crate:'cd914e',timber:'996138','floor-finish':'ccbea2',fruit:'bc4c22',tray:'bf844f',masonry:'c8ae89'}
for(const p of [...full,...landing]){
 const type=p.id.split('/')[2]
 const group=landing.includes(p)?'landing':p.substrate===src?'source':type==='roof'?'roof':['frame','structure','gable'].includes(type)?'upper':'site'
 const [nx,ny,nz]=p.outward,slot=slots.indexOf(p.id)
 for(const i of p.corners.length===3?[0,1,2]:[0,1,2,0,2,3]){
  const [x,y,z]=p.corners[i],u=+(i===1||i===2),v=+(i>=2)
  groups[group].push({p,pos:[x-113,81-z,y],normal:[nx,-nz,ny],uv:[slot+1+.125+u*.5,v],color:palette[p.materialRef]})
 }
}
const parts=Object.entries(groups).map(([id,vs])=>{
 const vb=Buffer.alloc(vs.length*28),ix=new Uint32Array(vs.length)
 vs.forEach(({pos,normal,color,uv},i)=>{
  for(let j=0;j<3;j++){vb.writeFloatLE(pos[j],28*i+4*j);vb.writeInt8(Math.round(normal[j]*127),28*i+12+j)}
  vb.writeUInt32BE(parseInt(color+'ff',16),28*i+16)
  vb.writeFloatLE(uv[0],28*i+20);vb.writeFloatLE(uv[1],28*i+24);ix[i]=i
 })
 return {id,frame:'world',role:'shell',normalW:'unused',vertices:vb.toString('base64'),indices:Buffer.from(ix.buffer).toString('base64')}
})
const cameras=[{name:'Rack',at:[1.35,-2.7,7.3],look:[-2.35,.7,4.35],yfov:.94},{name:'House',at:[5.3,-9,12.4],look:[0,0,4.3],yfov:.84},{name:'Aisle',at:[1.25,-2.5,5.95],look:[-2.45,.45,4.87],yfov:1.12}]

cameras.push({name:'Joinery',at:[-1.57,.73,6.33],look:[-3.1,-.23,5.45],yfov:.79},
 {name:'Landing',at:[.03,-.15,4.92],look:[-1.97,1.42,3.86],yfov:.75},
 {name:'Wall',at:[6.95,-6.42,4.9],look:[3.7,-1.95,5.63],yfov:.95})
cameras.push({name:"Cargo",at:[.38,.07,4.33],look:[-2.39,1.56,4.06],yfov:.87},{name:"Low",at:[-.51,1.21,3.96],look:[-2.65,1.85,4.02],yfov:.88},{name:"Window",at:[-.36,-1.15,4.82],look:[-2.69,1.42,4.25],yfov:.89})
const faces=Object.values(groups).flatMap(vs=>vs.filter((_,i)=>i%3===0).map(v=>v.p))
const {data,stats}=compile(faces,full,landing,src)
await bakeAssembly({version:1,frames,parts,inspection,cameras},dir)
const sc=JSON.parse(read(path))
sc.aisleRig=null;sc.lights=[];sc.title='Packing house / material memory'
sc.environment={sun:{direction:[.35,-.54,1],color:[1,.87,.69],intensity:1.8},ambient:[.53,.6,.71],sky:{zenith:'#649cc3',horizon:'#dae5ef'},haze:{density:.003,color:'#b7cce1'},shadowSize:2048}
sc.materials.forEach(m=>m.surface={version:1,metallic:0,roughness:.78})
sc.earthSurface=13;sc.d08=meta
sc.reflectionHeight=full.find(p=>p.id.endsWith("slab/west/top")).origin[1]
sc.apertures=full.filter(p=>p.materialRef==="masonry"&&p.outward[2]>.99&&Math.abs(p.u[0]-1)<.01&&Math.abs(p.v[1]-1)<.01).map(p=>[p.origin[0]+.5-113,81-p.origin[2],p.origin[1]+1.72])
const orig=JSON.parse(fixture('scene.json'))
assert.deepEqual(read(dir+'/packs/World/scene.bin'),fixture('scene.bin'))
assert.deepEqual(sc.environment,orig.environment)
assert.deepEqual(sc.cameras.slice(0,3),orig.cameras)
assert.deepEqual(sc.d08,orig.d08)
assert.deepEqual(sc.materials,orig.materials)
write(out+'surface-audit.json',JSON.stringify(stats,null,2))
write(dir+'/packs/World/material.bin',Buffer.from(data.buffer))
write(path,JSON.stringify(sc));write(dir+'/packs/World/stores.bin',fixture('stores.bin'))
writePage(dir,'World',out+'Packing-House-D13.html', {}, false, undefined, false, false, false, materialHouse)
