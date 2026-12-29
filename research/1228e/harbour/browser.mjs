// Optional live check. Requires Playwright and a Chromium executable.
import {createRequire} from 'node:module'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {buildHarbour} from './build.mjs'
import {importWorld} from '../../../world/restore.mjs'
import {checkpoint} from '../../../world/host.mjs'

const {chromium} = createRequire(import.meta.url)('playwright')
const work = mkdtempSync(join(tmpdir(),'harbour-browser-'))
let browser, server
try {
  const {web} = buildHarbour(join(work,'out'), work)
  const html = readFileSync(join(web,'index.html'))
  server = createServer((req,res)=>{
    if (req.url === '/estuary/') res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html)
    else res.writeHead(404).end()
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  browser = await chromium.launch({executablePath:process.env.CHROME})
  const page = await browser.newPage()
  const read = p => p.evaluate(()=>harbourReading().checkpoint)
  const ready = p => p.waitForFunction(()=>!!window.harbourReading)
  async function act(p,cmd) {
    const step = await p.evaluate(()=>harbourReading().step)
    await p.locator('[data-cmd="'+cmd+'"]').click()
    await p.waitForFunction(n=>harbourReading().step>n,step)
  }
  async function save(p,button,name) {
    const downloaded = p.waitForEvent('download')
    await p.click('#'+button)
    await (await downloaded).saveAs(join(work,name))
  }
  await page.goto('http://127.0.0.1:'+server.address().port+'/estuary/')
  await ready(page)
  for (const cmd of ['learn-signals','walk-tower','learn-dispatch','walk-desk','offer']) await act(page,cmd)
  const pending = await read(page)
  assert.equal(pending.tick,5)
  assert.equal(pending.desk.pending,'W')
  await page.reload()
  await ready(page)
  assert.deepEqual(await read(page),pending)
  for (const [button,name] of [['copy','out.html'],['save','out.json']]) {
    await save(page,button,name)
    const dir = join(work,name+'-return')
    importWorld(dir,readFileSync(join(work,name),'utf8'))
    assert.deepEqual(checkpoint(dir),pending)
  }
  await page.evaluate(data=>{
    data.desk.keeper='W'
    data.desk.pending=null
    localStorage.setItem(data.format+':'+mojuloFile.id,JSON.stringify(data))
  },pending)
  await page.reload()
  await page.waitForFunction(()=>document.querySelector('#status').textContent==='Invalid RIVER checkpoint')
  assert.equal(await page.evaluate(()=>!!window.harbourReading),false)

  const offline = await browser.newContext({offline:true,viewport:{width:375,height:820}})
  await offline.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('No storage')}}))
  const p = await offline.newPage()
  async function open(name) {
    await p.goto(pathToFileURL(join(work,name)).href)
    await ready(p)
    assert.ok(await p.evaluate(()=>!harbourReading().persistent && document.documentElement.scrollWidth<=innerWidth))
    return read(p)
  }
  assert.deepEqual(await open('out.html'),pending)
  await act(p,'accept')
  const accepted = await read(p)
  assert.equal(accepted.tick,6)
  assert.equal(accepted.desk.keeper,'W')
  assert.equal(accepted.desk.water,'E')
  await save(p,'copy','child.html')
  assert.deepEqual(await open('out.html'),pending)
  assert.deepEqual(await open('child.html'),accepted)
  console.log('Chromium',browser.version(),'passed subpath, reload, native return, invalid save and offline child.')
} finally {
  await browser?.close()
  server?.close()
  rmSync(work,{force:true,recursive:true})
}
