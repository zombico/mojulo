import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const page=readFileSync('base/Artesia-06.html','utf8')
const T=await import(JSON.parse(page.split('<script type="importmap">')[1].split('</script>')[0]).imports['three-core'])
const tailor=Function(readFileSync('tailor.js','utf8')+';return tailor9')()
const outfits=JSON.parse(page.split('const {walkthrough,outfits,motion,f,art,atlas}=')[1].split('\n')[0].replace(/;$/,'')).outfits
for(const [name,role] of [['road','artesia'],['artesia','artesia'],['carys','carys'],['carys','morwen']]){
 const data=JSON.parse(gunzipSync(Buffer.from(outfits[name],'base64')))
 const geo=new T.BufferGeometry(),bones=data.bones,index=Object.fromEntries(bones.map((j,i)=>[j.id,i]))
 for(const [attr,key,n,norm] of [['position','pos',3],['color','col',3,true],['skinIndex','jnt',4],['skinWeight','wq',4,true]]){
  const bytes=Uint8Array.from(Buffer.from(data.skin[key],'base64'))
  geo.setAttribute(attr,new T.BufferAttribute(key==='pos'?new Float32Array(bytes.buffer):bytes,n,!!norm))
 }
 const g=tailor(T,{geo,bones,index},role),{skinIndex:j,skinWeight:w,position:p}=g.attributes
 for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite))
 assert(g.index.array.every(i=>i<p.count))
 assert(j.array.every(id=>id<bones.length))
 for(let i=0;i<w.count;i++)assert(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<.005)
 console.log(name,role,p.count,'vertices',g.index.count/3,'triangles, finite attributes, valid joints and weights')
}
