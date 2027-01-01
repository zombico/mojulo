import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {harbourWorld,previewRecipe} from '../../../world/index.mjs'
import {prepareStage,stageStats} from '../../../world/stage-node.mjs'
import {archive,bad,cases,camera} from './cases.mjs'
const out=process.argv[2],ref='sk_9jqmxmp62e',d=harbourWorld()
const save=(n,x)=>writeFileSync(join(out,n+'.json'),JSON.stringify(x,null,2)+'\n')
const input=(m,options)=>previewRecipe(d,'Quay',{ref,manifest:m},options)
const start=performance.now()
const first=input(archive.cli6)
const coldMs=performance.now()-start
assert.equal(first.review.status,'reviewed')
const history=Object.fromEntries(Object.entries({...archive,bad}).map(([name,m])=>[name,input(m).review]))
const plans={}
for(const [name,m] of Object.entries(cases)){
  const {pin,review}=input(m,{camera})
  const samples=[]
  for(let i=0;i<31;i++){
    const t=performance.now(),result=input(m,{camera})
    samples.push(performance.now()-t)
    assert.deepEqual(result.review,review)
  }
  const previewMs=+samples.sort((a,b)=>a-b)[15].toFixed(3)
  plans[name]={pin,review,previewMs,spawn:input(m).review}
}
assert.equal(stageStats().compiled,0)
save('predictions',{coldMs:+coldMs.toFixed(2),history,plans})
console.log('predictions recorded before stage preparation',coldMs)
for(const [name,{pin,review,previewMs}] of Object.entries(plans)){
  const start=performance.now()
  const a=prepareStage(pin,{})
  const prepareMs=Math.round(performance.now()-start)
  const html=gunzipSync(Buffer.from(a.gzip,'base64')).toString()
  writeFileSync(join(out,name+'-stage.html'),html)
  const raw=html.split('\n')
  const config=JSON.parse(raw.find(x=>x.startsWith('  const F = ')).slice(12).split(', keep = new Set(F.keep)')[0])
  const groups=JSON.parse(raw.find(x=>x.startsWith('const GROUPS = ')).slice(15,-1))
  const wall=groups.find(g=>g.name==='stage:wall')
  const xs=wall.tex.flatMap(t=>{
    const bytes=Buffer.from(t.pos,'base64'),x=[]
    for(let i=0;i<bytes.length;i+=12)x.push(bytes.readFloatLE(i))
    return x
  })
  const press=groups.find(g=>g.name==='stage:prop:steel')
  const extents=press.q?Array.from(Buffer.from(press.q,'base64')):null
  let maxX=null
  if(extents){
    const buf=Buffer.from(extents)
    for(let i=0;i<buf.length;i+=6)maxX=Math.max(maxX,press.o[0]+buf.readUInt16LE(i)*press.s[0])
  }
  const emitted={prepareMs,camera:a.camera,wallX:Math.max(...xs),pressX:maxX,
    capacity:config.live,lights:config.lights,props:a.props,
    surfaces:groups.filter(g=>g.name.startsWith('stage:prop:')).map(g=>({name:g.name,tiles:g.tex.map(t=>t.key)}))}
  save(name,emitted)
  console.log(name,previewMs,prepareMs,emitted.wallX,emitted.pressX,review.objects.map(o=>o.sample.hit))
}
assert.equal(stageStats().compiled,Object.keys(cases).length)
