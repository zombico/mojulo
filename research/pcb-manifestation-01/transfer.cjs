// Use the original offline studies as fixtures. Keep authored geometry, camera,
// WGSL, render passes and full reference intact. Replace the decision points.
const {readFileSync,writeFileSync}=require('node:fs')
const {join,resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const shared=readFileSync(join(__dirname,'../../world/light.mjs'),'utf8').replaceAll('export function ','function ')
const dir=resolve(process.argv[2]||'.')
function load(file){return readFileSync(join(dir,file+'.html'),'utf8')}
function patch(src,from,to){
 const next=src.replace(from,()=>to)
 if(next===src)throw Error('Fixture changed '+from)
 return next
}
async function scenes(){
 await init()
 const rows=[]
 for(const key of ['sun','kuro','grass','ember']){
  world=key
  await materialize(key)
  size(320)
  const b=readBuffer()
  for(let i=0;i<2;i++){
   const s=poseAt(key,i,i*.5)
   const a=await capture('original',s,b),c=await capture('inherit',s,b)
   isValid(a.pixels)
   const reverse=i&&setup[key].hasVariant?compare(a.pixels,(await capture('unsafe',s,b)).pixels).mismatches:null
   rows.push({key,i,variant:setup[key].hasVariant,issued:c.stats.issued,
     triangles:c.stats.triangles,mirror:c.stats.mirrorTriangles,unsafeDifferences:reverse,
     ...compare(a.pixels,c.pixels)})
  }
  b.buffer.destroy()
 }
 return rows
}
async function models(){
 await init()
 size(320)
 const rows=[]
 for(const key of ['station','harbour']){
  world=await getModel(key)
  const b=readBuffer()
  for(let i=0;i<2;i++){
   const s=camera(.4,i)
   const a=await capture('shared',s,b),c=await capture('both',s,b)
   isValid(a.pixels)
   rows.push({key,i,draws:c.stats.draws,fast:c.stats.fast,unsafe:c.stats.unsafe,
     triangles:c.stats.mainTriangles,...compare(a.pixels,c.pixels)})
  }
  b.buffer.destroy()
 }
 return rows
}
function adapt(legacy){
 if(legacy){
  let s=patch(load('The-Inheritance-of-Discernment'),/function derive\(code\)[\s\S]*?async function materialize\(key\)/,shared+`
function derive(code){const t=now(),g=clipCandidate(code);return {...g,analysisMs:now()-t}}
function permits(rule,fact){return permitClip(!!rule.fast,fact)}
function useFast(key,fact){return key==='unsafe'?!!setup[world].hasVariant:key==='inherit'&&permitClip(setup[world].hasVariant,fact)}
async function materialize(key)`)
  return patch(s,'boot().catch(fail)','window.test=('+scenes.toString()+')()')
 }
 let s=patch(load('The-Measure-of-Equivalence'),"const guard='if m.data.z",shared+"\nconst guard='if m.data.z")
 s=patch(s,' for(const p of d.parts){\n  const m=d.materials.get(p.mi),set=',`
 const policy=materialLight(name,d.parts.map(p=>({material:p.mi,alpha:d.materials.get(p.mi).alpha})))
 for(const p of d.parts){
  const m=d.materials.get(p.mi),set=`)
 s=patch(s,"opaque:m.alpha==='OPAQUE'","opaque:policy.solid[w.draws.length]")
 return patch(s,/\(async\(\)=>\{lock\(true\);await init\(\);size\(\);events\(\);.*?catch\(fail\)/,'window.test=('+models.toString()+')()')
}
async function run(){
 const path=process.env.CHROME_DIR
 const browser=await chromium.launch({executablePath:path?join(path,'chromium'):undefined,
 args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface','--disable-gpu-watchdog','--disable-dev-shm-usage'],
 env:path?{...process.env,VK_ICD_FILENAMES:join(path,'vk_swiftshader_icd.json')}:process.env})
 try{
  for(const legacy of [true,false]){
   const name=legacy?'scenes':'models',file=resolve(name+'.html')
   writeFileSync(file,adapt(legacy))
   const page=await browser.newPage({offline:true})
   page.on('pageerror',e=>console.error(e.message))
   await page.goto(pathToFileURL(file).href)
   const rows=await page.evaluate(()=>window.test)
   writeFileSync(name+'.json',JSON.stringify(rows,null,2))
   console.log(name,rows.map(x=>[x.key,x.i,x.mismatches,x.unsafeDifferences,x.fast]))
   if(!rows.every(x=>x.exact&&!x.unsafe))process.exitCode=1
   await page.close()
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
