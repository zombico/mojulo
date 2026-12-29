// Run only our freshly built HTML with the same blob-only loader as
// world/browser/standalone.test.mjs. No live browser or network required.
import assert from 'node:assert/strict'
import {resolveObjectURL} from 'node:buffer'
import vm from 'node:vm'
import {readCheckpoint} from '../../../world/checkpoint.mjs'

async function boot(html, localStorage) {
  let saved
  const nodes = Object.fromEntries([...html.split('id="payload"')[0].matchAll(/id="([^"]+)"/g)]
    .map(([,id]) => [id,{children:[],replaceChildren(){this.children=[]},appendChild(b){this.children.push(b)}}]))
  nodes.payload = {textContent:html.split('id="payload">')[1].split('</script>')[0]}
  const document = {
    body:{dataset:{}}, getElementById:id=>nodes[id],
    createElement:()=>({dataset:{},click(){saved=resolveObjectURL(this.href)}})
  }
  const context = vm.createContext({document,localStorage,navigator,URL,Blob,crypto,TextEncoder,
    structuredClone,DecompressionStream,Response,atob,setTimeout:()=>{}})
  const modules = new Map()
  async function link(url) {
    assert.ok(url.startsWith('blob:'))
    if (!modules.has(url)) modules.set(url,resolveObjectURL(url).text().then(compile))
    return modules.get(url)
  }
  function compile(code) {
    return new vm.SourceTextModule(code,{context,async importModuleDynamically(url) {
      const m = await link(url)
      await m.link(link)
      await m.evaluate()
      return m
    }})
  }
  const script = compile(html.split('<script type="module">')[1].split('</script>')[0])
  await script.link(link)
  await script.evaluate()
  return {
    status:nodes.status.textContent,
    current:()=>structuredClone(context.harbourReading().checkpoint),
    click:async cmd=>{
      const button = nodes.actions.children.find(b=>b.dataset.cmd===cmd)
      assert.ok(button,cmd+' / '+nodes.status.textContent)
      await button.onclick()
    },
    download:async id=>{ nodes[id].onclick(); return saved.text() }
  }
}

export async function offline(html,pending) {
  const items = new Map()
  const store = {getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)}
  const first = await boot(html,store)
  for (const cmd of ['learn-signals','walk-tower','learn-dispatch','walk-desk','offer']) await first.click(cmd)
  const resumed = await boot(html,store)
  assert.deepEqual(resumed.current(),pending)
  const file = await resumed.download('copy')
  assert.deepEqual(readCheckpoint(file),pending)
  assert.deepEqual(JSON.parse(await resumed.download('save')),pending)
  const parent = await boot(file)
  await parent.click('accept')
  const child = await boot(await parent.download('copy'))
  assert.equal(child.current().tick,6)
  assert.equal(child.current().desk.keeper,'W')
  assert.deepEqual((await boot(file)).current(),pending)
  const bad = structuredClone(pending)
  Object.assign(bad.desk,{keeper:'W',pending:null})
  assert.equal(items.size,1)
  items.set([...items.keys()][0],JSON.stringify(bad))
  assert.equal((await boot(html,store)).status,'Invalid RIVER checkpoint')
  console.log('Embedded Harbour controls, autosave, blocked storage, copy, return and invalid history passed.')
}
