import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {geometry,pose} from '../../../world/motion/mesh.mjs'
import {mesh} from '../../../world/motion/trim.mjs'
import {skin,ornaments} from '../../../world/motion/wardrobe.mjs'
import {stageView} from '../../../world/render/stage.mjs'
import {addMotion} from '../../../world/motion/bake.mjs'
const dir=process.argv[2],load=name=>readFileSync(join(dir,name),'utf8')
const {bundle,checkpoint}=JSON.parse(load('player.html').split('id="payload">')[1].split('</script>')[0])
const take=JSON.parse(load('motion.json'))
const asset=Object.values(bundle.stages)[0],cache={}
const state={at:'Quay',tick:0,gas:24,context:{resident:'Iva',nearby:['Ira','Tavi'],lessons:[],exits:[],skills:[],
  kind:'place',recipe:{digest:asset.id,kind:'stage',ref:'lantern'},requirements:{}}}
const visit=(options={},a=asset)=>stageView(state,0,options,a,cache)
const first=visit()
assert.deepEqual(first.record.sample.visible,['Ira','Tavi'])
assert.equal(visit().frame.light.mode,'preserve')
state.tick++
assert.throws(()=>visit({record:first.record}),/another turn/)
assert.deepEqual(visit().frame.light.jobs,['clock','pose','image'])
assert.deepEqual(visit({angle:8}).frame.light.jobs,['camera','image'])
state.context.nearby.pop()
assert.deepEqual(visit().record.sample.visible,['Ira'])
assert.throws(()=>visit({},{...asset,motion:{...asset.motion,sha:'stale'}}),/Stale motion/)
for(const bad of [{actors:[]},{stride:0},{actors:[take.actors[0],take.actors[0]]},{region:'Tower'}])
  assert.throws(()=>addMotion(bundle.stages,checkpoint.definition,{...take,...bad}),/Invalid stage motion/)
const summary=[]
for(const {id,body,frames} of take.actors){
  const form=geometry(body,0),v=form.v
  const hands=[]
  for(let i=0;i<v.length;i+=10)if([5,8].includes(v[i+7])&&v[i+8]===1024)hands.push(i)
  assert(hands.length)
  let error=0,gap=0,drift=0,colors,down=0
  const second=body.ref==='ferry-male-43-1'
  for(const [t,f] of frames.entries()){
    const rigid=pose(form,body,f.pose,true,false).slice()
    const posed=pose(form,body,f.pose)
    for(const i of hands)for(let k=i;k<i+3;k++)error=Math.max(error,Math.abs(rigid[k]-posed[k]))
    for(const s of ['L','R']){
      if(!f.feet[s].down)continue
      down++
      const boot=form.feet.filter(i=>v[i+7]===(s==='L'?14:11))
      gap=Math.max(gap,Math.abs(Math.min(...boot.map(i=>posed[i+2]))))
      const old=frames[t-1]?.feet[s]
      if(old?.down)drift=Math.max(drift,1000*Math.hypot(...f.feet[s].at.map((x,i)=>x-old.at[i])))
    }
    const trim=mesh()
    ornaments(trim,f.pose,false,t,second)
    const buffers=[skin(posed,false,second),new Float32Array(trim.v)]
    colors??=buffers.map(a=>a.slice())
    for(const [n,b] of buffers.entries()){
      assert.equal(b.length,colors[n].length)
      for(let i=0;i<b.length;i+=10)for(let j=6;j<=8;j++)
        if(b[i+j]!==colors[n][i+j])assert.fail('Palette changed on '+id+' at '+t)
    }
  }
  assert.equal(error,0)
  assert(down>0&&gap<.1&&drift<.1)
  summary.push({id,frames:frames.length,rigidPoints:hands.length,rigidErrorMM:error,down,gapMM:gap,anchorDriftMM:drift})
}
console.log(summary)
writeFileSync(join(dir,'proof.json'),JSON.stringify(summary,null,2)+'\n')
