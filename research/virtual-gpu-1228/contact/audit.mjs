import {readFileSync,writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {DatabaseSync} from 'node:sqlite'
const model=JSON.parse(readFileSync('contact.json','utf8'))
const db=new DatabaseSync('contact.sqlite',{readOnly:true})
const images=[],index={},scalar=new Map(),spatial=new Map()
let conflicts=0,spatialConflicts=0,offsetChanges=0
for (const [i,v] of model.views.entries()){
 const addr=v.m+'-'+v.id
 const file=readFileSync('still/'+addr+'.webp')
 assert.deepEqual(file,readFileSync('reference/'+i+'.webp'))
 if(index[addr]===undefined){index[addr]=images.length;images.push(file.toString('base64'))}
 const simple=[v.m,v.t,v.amount].join('/')
 if(!scalar.has(simple))scalar.set(simple,file)
 else if(!scalar.get(simple).equals(file))conflicts++
 if(!spatial.has(addr))spatial.set(addr,file)
 else if(!spatial.get(addr).equals(file))spatialConflicts++
 if(v.offset>0){
  const other=model.views.find(x=>x.route===v.route&&x.m===v.m&&x.t===v.t&&x.offset<0)
  assert.equal(other.amount,v.amount)
  if(!file.equals(spatial.get(v.m+'-'+other.id)))offsetChanges++
 }
}
assert.equal(spatialConflicts,0)
assert.ok(conflicts>0)
const checks=db.prepare('select count(*) n from balance where stored+air=total').get().n
assert.equal(checks,72)
assert.equal(db.prepare('pragma integrity_check').get().integrity_check,'ok')
const audit={observations:model.views.length,checks,amountKeys:scalar.size,conflicts,spatialKeys:spatial.size,spatialConflicts,offsetChanges}
console.log(audit)
writeFileSync('audit.json',JSON.stringify(audit,null,2))
if(process.argv.includes('--html')){
 const s=readFileSync(new URL('./viewer.html',import.meta.url),'utf8')
 writeFileSync('Digital-Sand-04.html',s.replace('DATA_HERE',JSON.stringify({model,images,index,audit})))
}
db.close()
