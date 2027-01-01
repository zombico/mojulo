import {mkdtempSync,readFileSync,writeFileSync,rmSync,symlinkSync,readdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const here=process.cwd(),control=resolve(process.argv[2]),root=resolve(process.argv[3])
const load=p=>import(pathToFileURL(p))
const read=f=>readFileSync(f,'utf8')
const seed=JSON.parse(read(join(here,'check/source-7.json')))
const [baseline]=JSON.parse(read(join(here,'check/baseline.json')))
const expected=[...baseline.oracle.fields,...baseline.oracle.unconfirmed].map(x=>x.path)
const tmp=mkdtempSync(join(tmpdir(),'lineage-'))
const folder=join(tmp,'records')
const api=await load(join(root,'world/participation.mjs'))
const {registerMojuloLoader}=await load(join(control,'scripts/register-loader.mjs'))
process.chdir(control)
await registerMojuloLoader()
const pw=join(control,'lib/prime-world')
const {derive}=await load(join(pw,'manual.mjs'))
const {remember}=await load(join(pw,'evidence.mjs'))
const {digest}=await load(join(pw,'inherit.mjs'))
const input={ref:'journey',recipeRef:seed.ref,change:{required:3}}
const strip=x=>{const y=structuredClone(x);delete y.manual.memory;delete y.manual.compilations;return y}
try{
 // Derive every reference on compiler 08, without operator tracking or a journal.
 for(const k of ['lineage','runtime'])symlinkSync(join(pw,k+'.mjs'),join(tmp,k+'.mjs'))
 symlinkSync(join(here,'original.mjs'),join(tmp,'inherit.mjs'))
 writeFileSync(join(tmp,'oracle.mjs'),read(join(pw,'manual.mjs')))
 const oracle=(await load(join(tmp,'oracle.mjs'))).derive
 const log=[]
 async function run(row,edit){
   const a=await remember(row,input,api,root,derive,folder)
   const b=await oracle(row,input,api)
   assert.deepEqual(strip(a),strip(b),JSON.stringify(edit))
   const journal=JSON.parse(read(join(folder,readdirSync(folder)[0])))
   assert(journal.entries.length<=8)
   log.push({edit,source:digest(row.manifest),manual:digest(strip(a)),probes:a.manual.compilations,full:b.manual.compilations,mode:a.manual.memory.mode,count:journal.entries.length})
 }
 await run(seed,{})
 // Touch every candidate, including tied coordinates, zeros and legal extremes.
 for(const path of expected){
   for(const value of (path.endsWith('radius')?[.01,3,100]:[-1000,0,1000])){
     const row=structuredClone(seed)
     const parts=path.slice(1).split('/')
     const owner=parts.slice(0,-1).reduce((v,k)=>v[k],row.manifest)
     owner[parts.at(-1)]=value
     await run(row,{[path]:value})
   }
 }
 let state=123110
 const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32)
 for(let i=0;i<32;i++){
   const row=structuredClone(seed),edit={}
   for(let j=0;j<2+i%4;j++){
     const path=expected[Math.floor(rnd()*expected.length)]
     const value=path.endsWith('radius')?+(rnd()*4+.01).toFixed(2):Math.floor(15*rnd())-7
     const parts=path.slice(1).split('/')
     parts.slice(0,-1).reduce((v,k)=>v[k],row.manifest)[parts.at(-1)]=value
     edit[path]=value
   }
   await run(row,edit)
 }
 await run(seed,{})
 await run(seed,{})
 const out=join(here,'check/stress.json')
 if(process.argv[4]==='capture')writeFileSync(out,JSON.stringify(log,null,1))
 else assert.deepEqual(log,JSON.parse(read(out)))
 const sum=k=>log.reduce((s,x)=>s+x[k],0)
 console.log('PASS',log.length,'comparisons',sum('probes'),'of',sum('full'),'probes')
}finally{rmSync(tmp,{recursive:true,force:true})}
