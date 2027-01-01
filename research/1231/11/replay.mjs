import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const control=resolve(process.argv[2]),root=resolve(process.argv[3]),cwd=process.cwd()
const load=path=>import(pathToFileURL(path))
const {registerMojuloLoader}=await load(join(control,'scripts/register-loader.mjs'))
const read=name=>JSON.parse(readFileSync(join(cwd,'check',name+'.json')))
const write=(name,data)=>writeFileSync(join(cwd,'check',name+'.json'),JSON.stringify(data,null,1))
process.chdir(control)
await registerMojuloLoader()
const {remember}=await load(join(control,'lib/prime-world/evidence.mjs'))
const {derive}=await load(join(control,'lib/prime-world/manual.mjs'))
const {digest}=await load(join(control,'lib/prime-world/inherit.mjs'))
const api=await load(join(root,'world/participation.mjs'))
const data=read('baseline')
const row=r=>({ref:r.ref,manifest:r.manifest})
const input=r=>({ref:'journey',recipeRef:r.ref,change:r.kind==='collection'?{required:3}:r.kind==='pendulum'?{secondsPerTurn:2}:{}})
const dir=mkdtempSync(join(tmpdir(),'manual-'))
const path=join(dir,'memory')
const trim=r=>{const t=structuredClone(r);delete t.manual.compilations;delete t.manual.memory;return t}
const check=(a,b)=>assert.deepEqual(trim(a),trim(b))
function count(r){return r.manual.compilations}
const preview=(r,folder=path)=>remember(row(r),input(r),api,root,derive,folder)
async function visit(r,mode){
 const v=mode==='cold'?await derive(row(r),input(r),api):await preview(r,mode==='exactOnly'?join(dir,'per-source',r.source.slice(7)):path)
 assert.equal(r.source,digest(r.manifest))
 check(v,r.oracle)
 if(mode==='cold')assert.equal(count(v),count(r.oracle))
 return {n:r.n,stage:r.stage,source:r.source,manualDigest:digest(trim(v)),probes:count(v),...v.manual.memory}
}
try{
 const rounds={}
 for(const mode of ['first','warm','cold','exactOnly']){
  const log=[]
  for(const r of data)log.push(await visit(r,mode))
  rounds[mode]=log
  console.log(mode,log.map(x=>x.probes).join(','),log.reduce((t,v)=>t+v.probes,0))
 }
 assert.equal(rounds.cold.reduce((t,x)=>t+x.probes,0),618)
 assert(rounds.warm.every(x=>x.mode==='exact'&&x.probes===0))
 const trials=[]
 // Held-out recipe. Start with exactly the two source layouts from the first visit.
 const isolated=join(dir,'novel')
 for(const r of data.slice(0,2))await preview(r,isolated)
 const novel=structuredClone(data[0])
 novel.manifest.game.mechanics[0].pickups[3].at[1]=53
 const variant=await preview(novel,isolated)
 const full=await derive(row(novel),input(novel),api)
 check(variant,full)
 const heldout={probeCount:count(variant),full:count(full),manualDigest:digest(trim(variant)),...variant.manual.memory}
 assert.equal(heldout.mode,'selective')
 assert.equal(heldout.routed.length,6)
 assert(heldout.routed.every(k=>k.endsWith('/1')))
 async function audit(name,r,mode,folder=path){
  const value=await preview(r,folder)
  check(value,await derive(row(r),input(r),api))
  const m=value.manual.memory
  assert.equal(m.mode,mode,name)
  trials.push({name,...m,probes:count(value)})
 }
 const trail=data[0],home=data[8]
 const edit=(orig,fn)=>{const r=structuredClone(orig);fn(r.manifest);return r}
 await audit('Return to the original recipe',trail,'exact')
 await audit('Reorder mechanics',edit(trail,x=>x.game.mechanics.reverse()),'rebuild')
 await audit('Reorder rooms',edit(home,x=>x.rooms.reverse()),'rebuild')
 await audit('Change unclassified metadata',edit(trail,x=>x.title+='!'),'rebuild')
 await audit('Vertical coordinate only',edit(trail,x=>x.game.mechanics[0].pickups[2].at[2]=5),'selective')
 await audit('New X extremum',edit(trail,x=>x.game.mechanics[0].pickups[1].at[0]=32),'selective')
 await audit('New Y extremum',edit(trail,x=>x.game.mechanics[0].pickups[1].at[1]=76),'selective')
 await audit('Mixed XY and radius',edit(trail,x=>{const p=x.game.mechanics[0].pickups;p[0].at[0]=14;p[1].at[1]=5;p[2].radius=2.1}),'selective')
 await audit('Other threshold',edit(trail,x=>x.game.mechanics[0].pickups[0].radius=.03),'selective')
 const other=await remember(row(trail),{...input(trail),change:{required:4}},api,root,derive,path)
 assert.equal(other.manual.memory.mode,'cold')
 check(other,await derive(row(trail),{...input(trail),change:{required:4}},api))
 // A changed observer version must invalidate even an identical manifest.
 const mirror=join(dir,'observer-version')
 mkdirSync(join(mirror,'world'),{recursive:true})
 for(const name of ['participation','light','sati']){
   const f=name+'.mjs'
   const bytes=readFileSync(join(root,'world',f))
   writeFileSync(join(mirror,'world',f),name==='participation'?bytes.toString()+'\n// test version bump\n':bytes)
 }
 const bumped=await remember(row(trail),input(trail),api,mirror,derive,path)
 assert.equal(bumped.manual.memory.mode,'cold')
 check(bumped,trail.oracle)
 console.log('PASS observer file invalidation')
 const broken=join(dir,'broken')
 await preview(trail,broken)
 const f=join(broken,readdirSync(broken)[0])
 const doc=JSON.parse(readFileSync(f))
 doc.entries[0].result.fields[0].value=101
 writeFileSync(f,JSON.stringify(doc))
 await audit('Damaged stored evidence',trail,'cold',broken)
 const unsuitable=join(dir,'not-a-directory')
 writeFileSync(unsuitable,'x')
 const miss=await preview(trail,unsuitable)
 check(miss,trail.oracle)
 assert.equal(miss.manual.memory.written,false)
 const large=read('source-1')
 const oversized=await remember(large,{recipeRef:large.ref},api,root,derive,path)
 assert.equal(oversized.manual.status,'size limit')
 console.log('PASS',trials.length,'invalidation cases, separate options, storage fallback, size ceiling')
 const result={rounds,trials,heldout}
 if(process.argv[4]==='capture')write('comparison',result)
 else assert.deepEqual(result,read('comparison'))
}finally{rmSync(dir,{force:true,recursive:true})}
