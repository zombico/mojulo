import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import vm from 'node:vm'
import {resolveObjectURL} from 'node:buffer'
import {createWorld} from '../index.mjs'
import {exportHTML} from '../standalone.mjs'

// Execute only the exported script and its embedded blob graph. No fetch,
// filesystem, network, checkout modules or host imports in the player context.
async function play(html,storage=localStorage){
  assert.equal(html.split('</script>').length,3)
  assert.ok(!html.includes('<script src='))
  const nodes=Object.fromEntries([...html.split('id="payload"')[0].matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,{
    children:[],replaceChildren(...items){this.children=items},append(item){this.children.push(item)}
  }]))
  nodes.payload={textContent:html.split('id="payload">')[1].split('</script>')[0]}
  let saved
  const document={body:{classList:{add(){},remove(){}}},getElementById:id=>nodes[id],
    createElement:()=>({click(){saved=resolveObjectURL(this.href)}})}
  nodes.frame.getContext=()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData:image=>assert.equal(image.data[3],255)})
  const context=vm.createContext({document,localStorage:storage,navigator,URL,Blob,crypto,structuredClone,
    DecompressionStream,Response,atob,setTimeout:()=>{},Option:function(){}})
  const cache=new Map()
  async function link(url){
    assert.ok(url.startsWith('blob:'),url)
    if(!cache.has(url))cache.set(url,resolveObjectURL(url).text().then(source=>compile(source)))
    return cache.get(url)
  }
  function compile(code){
    return new vm.SourceTextModule(code,{context,async importModuleDynamically(url){
      const module=await link(url)
      await module.link(link)
      await module.evaluate()
      return module
    }})
  }
  const boot=compile(html.split('<script type="module">')[1].split('</script>')[0])
  await boot.link(link)
  await boot.evaluate()
  assert.ok(nodes.place.textContent,nodes.status.textContent)
  return {nodes,click:async label=>{
    const button=nodes.actions.children.find(b=>b.textContent.startsWith(label))
    assert.ok(button&&!button.disabled,label+' / '+nodes.status.textContent)
    await button.onclick()
  },save:async()=>{await nodes.html.onclick();return saved.text()}}
}
const root=process.argv[2]
if(!root){
  const dir=mkdtempSync(join(tmpdir(),'html-world-'))
  try{
    execFileSync(process.execPath,['--experimental-vm-modules','--experimental-webstorage',
      '--localstorage-file='+join(dir,'storage'),fileURLToPath(import.meta.url),dir],{stdio:'inherit'})
  }finally{rmSync(dir,{recursive:true,force:true})}
}else{
  const path=join(root,'harbour'),out=path+'.html'
  const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url))
  const run=(...args)=>execFileSync(process.execPath,[cli,path,...args],{stdio:'pipe'})
  run('create','harbour')
  run('export',out)
  assert.throws(()=>run('export',out))
  const html=readFileSync(out,'utf8')
  const a=await play(html)
  await a.click('Learn signals')
  await a.click('Walk to Tower')
  const b=await play(html)
  assert.equal(b.nodes.place.textContent,'Tower')
  const copy=await b.save()
  await b.click('Learn dispatch')
  assert.match((await play(copy)).nodes.time.textContent,/TURN 2 /)
  const blocked=await play(copy,{setItem(){throw Error('Storage unavailable')}})
  assert.match(blocked.nodes.storage.textContent,/Temporary/)
  await blocked.click('Learn dispatch')
  assert.match((await play(await blocked.save())).nodes.time.textContent,/TURN 3 /)
  const prime=join(root,'prime')
  const w=createWorld(prime)
  w.act({op:'review'})
  const p=await play(exportHTML(prime))
  await p.click('Walk to V')
  await p.click('Pilot')
  assert.match(p.nodes.time.textContent,/TURN 3 /)
  console.log('PASS isolated HTML boot, autosave, fork, blocked storage, Bellwater and pilot')
}
