// Exercise the Studio script, guarded routes and real embedded ESM graph.
// Only the DOM, Canvas2D presentation and download click are test doubles.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import vm from 'node:vm'
import {createHash} from 'node:crypto'
import {GET,POST} from '../control/app/prime-world/route.js'
import {checkpoint} from './host.mjs'
import {openWorld} from './index.mjs'
import {createProjection,cpuFrame,createMaterials} from './render/frame.mjs'
import {runWithScope} from '../control/lib/roles/scope.js'

if(!vm.SourceTextModule){
  execFileSync(process.execPath,['--experimental-vm-modules','--import',
    fileURLToPath(new URL('../research/rendering-24a/guard.mjs',import.meta.url)),fileURLToPath(import.meta.url)],{stdio:'inherit'})
}else{
  const root=mkdtempSync(join(tmpdir(),'studio-render-')),cwd=process.cwd()
  try{
    process.chdir(fileURLToPath(new URL('../control',import.meta.url)))
    process.env.SQLITE_PATH=join(root,'test.db')
    delete process.env.CONTROL_PLANE_USER
    delete process.env.CONTROL_PLANE_PASSWORD
    const origin='http://localhost',href=origin+'/prime-world'
    const dir=process.env.SQLITE_PATH+'.prime-world/port'
    const save=()=>checkpoint(dir)
    let offline=false
    const seen=[]
    async function fetch(url,opts){
      const req=new Request(new URL(url,origin),opts)
      assert.equal(new URL(req.url).pathname,'/prime-world')
      if(offline&&req.method==='POST'&&JSON.parse(opts.body).op==='previewRecipe')
        return Response.json({error:'Offline'},{status:404})
      if(req.method==='POST')return POST(req)
      seen.push(req.url)
      return GET(req)
    }
    const post=x=>fetch(href,{method:'POST',body:JSON.stringify(x),
      headers:{origin,'X-Prime-World':'studio','Content-Type':'application/json'}})
    assert.equal((await runWithScope({spaceId:'guest'},()=>fetch(href+'?native=world/render/frame.mjs'))).status,403)
    assert.equal((await fetch(href+'?native=../world/studio.mjs')).status,404)
    const html=await (await fetch(href)).text()
    assert.ok(!html.includes('__mojCapture'))
    const element=()=>({value:'',children:[],append(x){this.children.push(x)},replaceChildren(...items){this.children=items}})
    const nodes=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],element()]))
    let pixels,download
    const canvas=nodes.cpuCanvas
    canvas.getContext=()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
      putImageData:image=>{pixels=Buffer.from(image.data)}})
    canvas.toDataURL=()=>'data:image/png;base64,test'
    const document={body:{classList:{add(){},remove(){}}},getElementById:id=>nodes[id],
      createElement:()=>({...element(),click(){download=this.download}})}
    const context=vm.createContext({structuredClone,document,window:{},location:{origin,href},history:{replaceState(){}},
      setTimeout:()=>{},clearTimeout:()=>{},confirm:()=>true,Option:function(){},URL,Blob,fetch,atob,TextEncoder,Math,Number,Uint8Array,Uint8ClampedArray,Float32Array})
    const cache=new Map()
    function link(url){
      if(!cache.has(url))cache.set(url,(async()=>{
        const response=await fetch(url)
        assert.equal(response.status,200,url)
        assert.match(response.headers.get('content-type'),/javascript/)
        return new vm.SourceTextModule(await response.text(),{context,identifier:url})
      })())
      return cache.get(url)
    }
    // Serialise linking so the two entry points share one cyclic-safe graph.
    let linking=Promise.resolve()
    const load=url=>linking=linking.then(async()=>{
      const mod=await link(url)
      if(mod.status==='unlinked')await mod.link(link)
      await mod.evaluate()
      return mod
    })
    const script=html.split('<script type="module">')[1].split('</script>')[0]
    await vm.runInContext('(async()=>{'+script+';window.ready=()=>queue})()',context,{importModuleDynamically:load})
    const ready=async()=>{
      await context.window.ready()
      assert.equal(nodes.draftNote.textContent,'')
      assert.equal(nodes.nativeNote.textContent,'')
    }
    const click=async key=>{await nodes[key].onclick();await ready()}
    const hash=()=>createHash('sha256').update(pixels).digest('hex')
    function record(name){
      if(process.env.FRAMES)writeFileSync(join(process.env.FRAMES,name+'.rgba'),pixels)
    }
    nodes.name.value='port'
    await nodes.create.onsubmit({preventDefault(){}})
    const before=save()
    await click('design')
    await click('detailedHarbour')
    assert.equal(nodes.live.src,'about:blank')
    assert.equal(typeof nodes.benchmark.onclick,'function')
    assert.match(nodes.backend.textContent,/CPU/)
    const overview=hash()
    record('draft')
    await click('frameBlock')
    assert.notEqual(hash(),overview)
    await click('orbitRight')
    await click('overview')
    assert.equal(hash(),overview)
    assert.deepEqual(save(),before)
    await click('applyLocal')
    assert.equal(nodes.where.textContent,'Iva at Quay',nodes.notice.textContent)
    assert.equal(save().authorRevision,1)
    const first=hash(),url=seen.find(x=>x.includes('eyes=port'))
    record('open')
    const material=await link('/prime-world?native=world/browser/stillwater.mjs')
    const {rgb}=cpuFrame(createProjection()(openWorld(dir).current),
      createMaterials(Buffer.from(material.namespace.default,'base64')))
    for(let y=0;y<620;y++){
      const row=pixels.subarray(y*4800,(y+1)*4800).filter((_,i)=>i%4!==3)
      assert.ok(row.equals(rgb.subarray(y*3601+1,(y+1)*3601)))
    }
    await click('down')
    assert.notEqual(hash(),first)
    await click('switchView')
    assert.equal(nodes.nativeView.hidden,true)
    await click('switchView')
    assert.equal(hash(),first)
    await click('capture')
    assert.equal(download,'port-resident-0.png')
    const action=async label=>{
      const b=nodes.actions.children.find(x=>x.textContent.startsWith(label))
      assert.ok(b&&!b.disabled,label)
      await b.onclick();await ready()
    }
    for(const label of ['Learn signals','Walk to Tower','Walk to Quay'])await action(label)
    const previous=save()
    await click('design')
    nodes.block.value='7'
    nodes.block.onchange()
    nodes.bx.value='0';nodes.by.value='0'
    nodes.bx.oninput()
    await ready()
    assert.notEqual(hash(),overview)
    assert.deepEqual(save(),previous)
    await click('applyLocal')
    assert.ok(nodes.actions.children.find(x=>x.textContent.startsWith('Walk to Tower')).disabled)
    assert.match(nodes.facts.textContent,/Crossed on turn 2/)
    const stopped=hash()
    record('blocked')
    assert.notEqual(stopped,first)
    const after=save()
    assert.equal(after.tick,3)
    assert.equal(after.authorRevision,2)
    assert.deepEqual(after.learned,['signals'])
    assert.equal((await fetch(url)).status,409)
    const draft={op:'bindDraft',ref:'port',tick:3,revision:1,region:'Quay',source:{manifest:previous.definition.recipes.Quay.manifest}}
    assert.equal((await post(draft)).status,409)
    assert.equal((await post({...draft,revision:2,source:{manifest:{kind:'greybox',blocks:[]}}})).status,400)
    await click('reload')
    assert.equal(hash(),stopped)
    assert.deepEqual(save(),after)
    assert.ok(!seen.some(url=>/three|sketches/i.test(url)))
    assert.equal((await fetch(href+'?eyes=port')).status,400)
    nodes.name.value='generated'
    nodes.template.value='shrine'
    await nodes.create.onsubmit({preventDefault(){}})
    await ready()
    assert.equal(nodes.nativeView.hidden,false)
    const intent=JSON.parse(nodes.draft.value)
    assert.equal(intent.shrine.at,'Quay')
    assert.equal(intent.recipes,undefined)
    record('shrine')
    await click('design')
    assert.match(nodes.compare.textContent,/Benevolent Shrine/)
    await click('inhabit')
    nodes['shore-cargo'].value='unloading'
    nodes['shore-cargo'].onchange()
    assert.equal(JSON.parse(nodes.draft.value).shrine.cargo,'unloading')
    await click('apply')
    record('unloading')
    assert.ok(nodes.actions.children.find(x=>x.textContent.startsWith('Walk to Tower')).disabled)
    for(const label of ['Move North','Reach for Crate','Slide Crate east'])await action(label)
    assert.match(nodes.reuseLog.textContent,/harbour-v1\/cargo · pose/)
    assert.match(nodes.reuseLog.textContent,/402 visibility tests · 13266 reused/)
    assert.match(nodes.reuseLog.textContent,/WebGPU estimate only · 57 of 340 faces · 356454 pixels in redraw area/)
    assert.match(nodes.backend.textContent,/Iva slid block 4 east .* [1-9][0-9]+ pixels reused/)
    offline=true
    nodes.name.value='other'
    nodes.template.value='reciprocal'
    await nodes.create.onsubmit({preventDefault(){}})
    await click('design')
    assert.match(nodes.notice.textContent,/Editing a copy/)
    assert.equal(nodes.saveRecipe.hidden,true)
    assert.equal(nodes.nativeView.hidden,false)
    console.log('PASS Studio author, orbit, frame, CPU parity, camera, map, crossing, edited crate, stale guard and return',cache.size,'modules')
  }finally{process.chdir(cwd);rmSync(root,{recursive:true,force:true})}
}
