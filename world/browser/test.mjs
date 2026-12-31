import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {inflateSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {createWorld,shrineWorld} from '../index.mjs'
import {checkpoint} from '../host.mjs'

const root=process.argv[2]
if(!root){
  const dir=mkdtempSync(join(tmpdir(),'local-world-'))
  try{
    execFileSync(process.execPath,[fileURLToPath(new URL('./build.mjs',import.meta.url)),join(dir,'static')])
    execFileSync(process.execPath,['--experimental-webstorage','--localstorage-file='+join(dir,'storage'),
      fileURLToPath(import.meta.url),dir],{stdio:'inherit'})
  }finally{rmSync(dir,{recursive:true,force:true})}
}else{
  const browser=await import(pathToFileURL(join(root,'static/world/browser/runtime.mjs')))
  {
    const yard=join(root,'yard')
    const shop=await browser.createWorld('yard',browser.harbour),nativeYard=createWorld(yard,browser.harbour)
    const change={op:'bench',ref:'tide'}
    await shop.reviseObject('Quay',change)
    nativeYard.reviseObject('Quay',change)
    assert.deepEqual(shop.object('Quay'),nativeYard.object('Quay'))
    const {ref,revision,source}=shop.object('Quay')
    source.parts.at(-1).size[0]=1740
    source.ink=[[[0,0],[1,1]]]
    const revision2={op:'revise',ref,revision,source}
    nativeYard.reviseObject('Quay',revision2)
    await shop.reviseObject('Quay',revision2)
    assert.deepEqual(shop.checkpoint(),checkpoint(yard))
    assert.deepEqual((await browser.openWorld('yard')).object('Quay'),nativeYard.object('Quay'))
    console.log('PASS object mount, annotation, revision and browser return')
    localStorage.clear()
  }
  const intent=shrineWorld()
  const generated=await browser.createWorld('shrine',intent)
  const shore=join(root,'shrine')
  const w=createWorld(shore,intent)
  assert.deepEqual(generated.checkpoint(),checkpoint(shore))
  intent.shrine.material='stone'
  intent.shrine.water='channel'
  w.edit(intent)
  await generated.edit(intent)
  assert.deepEqual(generated.checkpoint(),checkpoint(shore))
  assert.deepEqual((await browser.openWorld('shrine')).current,w.current)
  const lens={format:'view',angle:32,pitch:-12,sun:'#aaddff'}
  const nativeView=await w.render(lens)
  const residentView=await generated.render({format:'view',record:JSON.parse(JSON.stringify(nativeView.record))})
  assert.deepEqual(residentView.record,nativeView.record)
  assert.deepEqual(residentView.frame.packet,nativeView.frame.packet)
  assert.deepEqual((await w.render({format:'view',record:residentView.record})).record,nativeView.record)
  assert.deepEqual(generated.checkpoint(),checkpoint(shore))
  console.log('PASS browser Shrine creation, regeneration and two-way resident view')
  for(const name of ['harbour','long','short']){
    const path=join(root,name)
    const native=createWorld(path,name==='harbour'?browser.harbour:{...browser.primeWorld(),edition:name})
    const local=name==='harbour'?await browser.createWorld(name,browser.harbour):await browser.restoreWorld(name,checkpoint(path))
    const other=await browser.openWorld(name)
    const check=async()=>{
      assert.deepEqual(local.current,native.current)
      assert.deepEqual(local.checkpoint(),checkpoint(path))
      assert.deepEqual((await browser.openWorld(name)).current,native.current)
    }
    const act=async action=>{
      assert.deepEqual(await local.act(action),native.act(action))
      await check()
    }
    const frame=async()=>{
      const a=await native.render(),b=await local.render()
      assert.deepEqual(b.world,a.world)
      assert.deepEqual(b.view,a.view)
      const png=Buffer.from(a.svg.match(/base64,([^"]+)/)[1],'base64')
      assert.ok(inflateSync(png.subarray(41,41+png.readUInt32BE(33))).equals(b.rgb),'pixel parity '+name)
    }
    await check()
    await frame()
    if(name==='harbour'){
      await assert.rejects(local.act({op:'walk',to:'Tower'}),/signals/)
      await check()
      await act({op:'learn',from:'Ren',skill:'signals'})
      await assert.rejects(other.act({op:'walk',to:'Tower'}),/Stale/)
      await act({op:'walk',to:'Tower'})
      const d=local.constitution
      d.links.push(['Desk','Quay'])
      assert.deepEqual(await local.edit(d),native.edit(d))
      await check()
      await act({op:'learn',from:'Bea',skill:'dispatch'})
      await act({op:'walk',to:'Desk'})
      for(const cmd of [{op:'offer',to:'W'},{op:'accept',by:'W'},{op:'report',who:'Ren',value:true},{op:'turn',to:'W'}])
        await act({op:'river',cmd:{rev:local.current.local.rev,...cmd}})
      await frame()
    }else{
      await act({op:'review'})
      await act({op:'review'})
      await act({op:'walk',to:'V'})
      while(!local.current.local.won)await act({op:'pilot'})
      await frame()
    }
    execFileSync(process.execPath,[fileURLToPath(new URL('../cli.mjs',import.meta.url)),path,'export','--browser',path+'.json'])
    const copy=await browser.restoreWorld(name+'-copy',JSON.parse(readFileSync(path+'.json')))
    assert.deepEqual(copy.current,native.current)
    console.log(name,'state, save and frame parity')
  }

  // Exercise the distributed page bindings with a minimal DOM and canvas.
  const html=readFileSync(join(root,'static/index.html'),'utf8')
  const nodes=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,{
    attributes:{},setAttribute(key,value){this.attributes[key]=String(value)},
    children:[],replaceChildren(...items){this.children=items},append(item){this.children.push(item)}
  }]))
  globalThis.document={body:{classList:{add(){},remove(){}}},getElementById:id=>nodes[id],createElement:()=>({children:[],replaceChildren(...items){this.children=items},append(...items){this.children.push(...items)},})}
  globalThis.Option=function(label,value){return {label,value}}
  nodes.frame.getContext=()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData:image=>assert.equal(image.data[3],255)})
  await import(pathToFileURL(join(root,'static/world/browser/client.mjs')))
  await nodes.create.onclick()
  assert.equal(nodes.place.textContent,'Quay',nodes.status.textContent)
  assert.equal(nodes.focus.attributes['aria-label'],'Look toward',nodes.status.textContent)
  assert.ok(nodes.actions.children[1].disabled)
  await nodes.actions.children[0].onclick()
  assert.equal(nodes.actions.children[0].disabled,false)
  await nodes.actions.children[0].onclick()
  assert.equal(nodes.place.textContent,'Tower')
  await nodes.load.onclick()
  assert.equal(nodes.place.textContent,'Tower')
  console.log('PASS local controls, actions and return')

  nodes.name.value='lens'
  nodes.template.value='shrine'
  await nodes.create.onclick()
  assert.equal(nodes.residentTools.hidden,false,nodes.status.textContent)
  const localView=await browser.openWorld('lens')
  const before=localView.checkpoint()
  const {record}=await localView.render({format:'view',angle:30,pitch:-14,sun:'#abc123'})
  const reopen=async()=>{
    nodes.viewFile.files=[{text:async()=>JSON.stringify(record)}]
    await nodes.viewFile.onchange()
  }
  nodes.gasLimit.value='0'
  await reopen()
  assert.match(nodes.status.textContent,/View verified/)
  assert.equal(nodes.sunTint.value,'#abc123')
  assert.equal(nodes.gasLimit.value,'0')
  await nodes.daylight.onclick()
  assert.equal(nodes.sunTint.value,'#ffdda2')
  assert.deepEqual((await browser.openWorld('lens')).checkpoint(),before)
  await nodes.actions.children[0].onclick()
  await reopen()
  assert.match(nodes.status.textContent,/another turn/)
  assert.equal(nodes.sunTint.value,'#ffdda2')
  console.log('PASS local tint, budget, verified lens and stale view refusal')
  nodes.name.value='guide'
  nodes.template.value='harbour'
  await nodes.create.onclick()
  nodes.destination.value='Desk'
  const port=createWorld(join(root,'guide-port'),browser.harbour)
  const route=await port.guide('Desk')
  nodes.noteFile.files=[{text:async()=>JSON.stringify(route.note)}]
  await nodes.noteFile.onchange()
  assert.match(nodes.recheck.textContent,/verified/,nodes.status.textContent)
  assert.equal(nodes.routeSteps.children.length,3)
  const other=await browser.openWorld('guide')
  await nodes.takeStep.onclick()
  assert.equal(nodes.routeSteps.children.length,2,nodes.status.textContent)
  assert.throws(()=>other.guide('Desk'),/Stale/)
  await port.step('Desk',route.note)
  assert.deepEqual((await browser.openWorld('guide')).checkpoint(),checkpoint(join(root,'guide-port')))
  console.log('PASS browser route note, explicit step, stale tab and native parity')
}
