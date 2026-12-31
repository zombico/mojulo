// Run in the output directory of build.mjs. Dev-only Playwright, offline tabs.
const {chromium}=require('playwright')
const {writeFileSync}=require('node:fs')
const {pathToFileURL}=require('node:url')
const {join,resolve}=require('node:path')
const assert=require('node:assert/strict')
async function run(){
 const path=process.env.CHROME_DIR
 const browser=await chromium.launch({executablePath:path?join(path,'chromium'):undefined,
 args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface','--disable-gpu-watchdog','--disable-dev-shm-usage'],
 env:path?{...process.env,VK_ICD_FILENAMES:join(path,'vk_swiftshader_icd.json')}:process.env})
 const save=(file,data)=>writeFileSync(file+'.json',JSON.stringify(data,null,2))
 const errors=[]
 async function load(name){
   const p=await browser.newPage({offline:true,viewport:{width:1280,height:820}})
   p.setDefaultTimeout(90000)
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
   p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,180))})
   await p.goto(pathToFileURL(resolve(name+'.html')).href)
   return p
 }
 try{
  const p=await load('Bellwater-4.0')
  const label=p.locator('#backend')
  const wait=()=>p.waitForFunction(()=>document.getElementById('backend').textContent.includes('Bellwater')||
    document.getElementById('status').textContent.includes('Revision'))
  await wait()
  const initial=await label.textContent()
  console.log(initial)
  assert.match(initial,/Bellwater · initiate/)
  const frame=p.locator('canvas[aria-label="Bellwater crossing"]')
  await frame.screenshot({path:'before.png'})
  await p.getByRole('button',{name:/Learn signals/}).click()
  await p.waitForFunction(()=>document.getElementById('backend').textContent.includes('uniform'))
  const learned=await label.textContent()
  await frame.screenshot({path:'after.png'})
  const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#html').click()])
  await download.saveAs('continued.html')
  await p.close()
  const q=await load('continued')
  await q.waitForFunction(()=>document.getElementById('backend').textContent.includes('Bellwater'))
  const restored=await q.locator('#time').textContent()
  assert.match(restored,/TURN 1 /)
  const read=await q.evaluate(()=>({gems:mojuloFile.gems.length,learned:mojuloFile.checkpoint.learned}))
  assert.deepEqual(read,{gems:1,learned:['signals']})
  save('native',{initial,update:learned,restored,...read})
  console.log('Restored',restored,read)
  await q.close()
  const app=await load('The-Inheritance-of-Light')
  await app.waitForFunction(()=>ready)
  await app.evaluate(async()=>{resize(320);step();await Q.onSubmittedWorkDone();world.field[0]^=1;await checkNow();await checkNow()})
  const reports=await app.evaluate(()=>reports)
  save('negative',reports)
  assert.equal(reports[0].valid,false)
  assert.equal(reports[0].gpu.g,false)
  assert.equal(reports[1].valid,true)
  console.log('Detected stale cell and repaired')
  await app.close()
  const test=await load('proof')
  const rows=await test.evaluate(()=>window.test)
  save('gpu',rows)
  assert.equal(rows.length,7)
  assert.ok(rows.every(row=>row.diff===0&&Object.values(row.gpu).every(Boolean)&&row.bits.every(Boolean)))
  assert.equal(rows[4].vsOpening,0)
  assert.deepEqual(errors,[])
  console.log('Seven cold rebuilds matched')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
