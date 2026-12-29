import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const old=read('Iris-Vesper-17.html','utf8'),s=read('Iris-Vesper-18B.html','utf8')
const map=JSON.parse(s.split('type="importmap">')[1].split('</script>')[0])
const T=await import(map.imports['three-core'])
const bank=a=>a.split("new Blob([bytes('")[1].split("'")[0]
assert(bank(old)===bank(s))
const rig=JSON.parse(gunzipSync(Buffer.from(bank(s),'base64')))
const code=s.slice(s.indexOf('const $=id=>'),s.indexOf('const atlas=')).replace(/const rig=.*\nconst renderer=.*\n.*append.*\n/,'')
const ref=old.slice(old.indexOf('const $=id=>'),old.indexOf('const atlas=')).replace(/const rig=.*\nconst renderer=.*\n.*append.*\n/,'')
const prev=new Function('T','rig',ref+'\nreturn {solve17,pin,bones}')(T,rig)
const {solve17,bones,pin,read18,act18}=new Function('T','rig',code+'\nreturn {solve17,bones,pin,read18,act18}')(T,rig)
const phrase=read18(),data={peak:phrase.hit,load:phrase.load,maxDriftMm:0,samples:0,at:{}}
for(let k=0;k<=144;k++){
 const f=71+k/4
 prev.solve17(f);solve17(f)
 for(const t of ['iris','control','still','proud','effort']){
  const {x,p,breath,fix}=act18(phrase,f,t)
  assert(Object.values(p).every(Number.isFinite))
  if(t==='iris'){
    const base=act18(phrase,f,'control').p
    assert.deepStrictEqual(act18(phrase,f,'iris',3,1,0).p,base)
    for(const key of ['x','y','close','brow','arch','narrow'])assert.equal(p[key],base[key])
    if(f<=phrase.hit || f<=93)assert.deepStrictEqual(p,base)
    if(p.corner>0 && !data.firstCue)data.firstCue=f
    if(!data.maxCue || p.corner>data.maxCue.strength)data.maxCue={f,strength:p.corner}
    assert(p.corner>=0 && p.corner<=1)
  }
  for(let i=0;i<bones.length;i++){
   data.maxDriftMm=Math.max(data.maxDriftMm,prev.pin(i).distanceTo(pin(i))*1000)
   assert(prev.bones[i].quaternion.angleTo(bones[i].quaternion)<.00001)
  }
  if([71,77,81,89.75,90,94,96,99,100,101,103,107].includes(f)){
   if(!data.at[f])data.at[f]={reach:x.reach,breath,fix}
   data.at[f][t]=p
  }
  data.samples++
 }
}
assert(data.maxDriftMm<.001)
assert(data.firstCue>phrase.hit && data.firstCue<99)
assert(data.maxCue.f>=99 && data.maxCue.f<=102)
assert(data.at[107].iris.corner<data.maxCue.strength*.3)
console.log(data.firstCue,data.maxCue)
console.log(data.samples,data.peak,data.load,data.maxDriftMm)
for(const [k,x] of Object.entries(data.at))console.log(k,Math.round(x.reach*1000),x.fix,x.breath,x.effort.open)
write('audit.json',JSON.stringify(data,null,2))
