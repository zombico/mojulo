// Exercise the browser modules carried by each trusted HTML file without a DOM.
// Node 24 supplies module hooks. The player uses its in-memory storage fallback.
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync,writeFileSync,mkdirSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'

const files = new Map()
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('@embedded/')) {
      const id = new URL(context.parentURL).hostname
      return {url: 'demo://' + id + '/' + specifier.slice(10), shortCircuit: true}
    }
    if (specifier.startsWith('demo://')) return {url:specifier, shortCircuit:true}
    return next(specifier,context)
  },
  load(url, context, next) {
    if (!url.startsWith('demo://')) return next(url,context)
    const {hostname,pathname} = new URL(url)
    const source = files.get(hostname)[pathname.slice(1)]
    assert.ok(source, url)
    return {source,format:'module',shortCircuit:true}
  }
})

if(process.argv.length!==4)throw Error('Pass the installed studio and a new output directory')
const root=resolve(process.argv[2],'node_modules/@mojulo/world-runtime')
const {createWorld,importWorld,exportHTML,constitute}=await import(pathToFileURL(join(root,'index.mjs')))
const {png}=await import(pathToFileURL(join(root,'world/virtual-gpu.mjs')))
const output=resolve(process.argv[3])
mkdirSync(output)
const load=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
const prior=load('../demonstration/encounters.json')
const trials=load('./encounters.json')
const edit=calls=>JSON.parse(calls.find(c=>c.at(-1).includes('"op":"edit"')).at(-1)).definition
const proposal=n=>edit(trials[n-1].calls.map(c=>c.argv))
const initial=edit(prior[6].calls)
const revised=proposal(4)
const {presentation,...untouched}=revised
assert.deepEqual(initial,untouched)
for(const i of [5,6])assert.deepEqual(proposal(i),revised)
// The short form proposed in the third original encounter also works.
// Invalid prose or unknown top-level keys must still be rejected.
assert.deepEqual(constitute(proposal(3)),proposal(3))
for(const i of [1,2])assert.throws(()=>constitute(proposal(i)),/Invalid constitution/)
for(const bad of [
  null,{}, {regions:[]},{regions:{Unknown:{landmark:'reef'}}},
  {regions:{Desk:{landmark:'reef'}}},{regions:{Quay:{landmark:'unknown'}}},
  {fog:{until:{who:'Ren',skill:'signals'}}},{fog:{until:{who:'Iva',skill:'missing'}}},
  {fog:{until:{who:'Iva',skill:'signals'},code:'untrusted'}}
])assert.throws(()=>constitute({...initial,presentation:bad}),/Invalid constitution/)
const angles=[-50,25,115]
const walk=to=>({op:'walk',to})
const lesson={op:'learn',from:'Sol',skill:'soundings'}
const frames=async (world,browser=false)=>{
  const focus=world.current.at==='Tower'?'Desk':'Tower'
  const before=world.current,images=[]
  for(const angle of angles){
    const shot=await world.render({angle,focus})
    images.push(browser?png(shot.w,shot.h,shot.rgb):Buffer.from(shot.svg.match(/base64,([^"]+)/)[1],'base64'))
  }
  assert.deepEqual(world.current,before)
  return images
}
const same=(a,b)=>a.forEach((image,i)=>assert.ok(image.equals(b[i]),'expected identical pixels'))
const different=(a,b)=>a.forEach((image,i)=>assert.ok(!image.equals(b[i]),'expected distinct pixels'))
const tmp=mkdtempSync(join(tmpdir(),'coast-'))
try{
  const dir=join(tmp,'maker')
  const w=createWorld(dir,JSON.parse(readFileSync(join(root,'world/harbour.json'),'utf8')))
  w.edit(edit(prior[0].calls))
  w.act({op:'learn',from:'Ren',skill:'signals'})
  w.edit(initial)
  assert.equal(w.revision,2)
  const before=w.current
  const baselineHTML=exportHTML(dir)
  const old=importWorld(join(tmp,'old'),baselineHTML)
  old.act(walk('Bellreef'))
  const original=await frames(old)
  old.act(lesson)
  old.act(walk('Tower'))
  // The same unblocked focus is needed to isolate the illustrative scenery.
  const oldImages=[]
  for(const angle of angles){
    const {svg}=await old.render({angle,focus:'Desk'})
    oldImages.push(Buffer.from(svg.match(/base64,([^"]+)/)[1],'base64'))
  }
  // Before the lesson Tower was blocked, so compare with an open return exit.
  const baseline=importWorld(join(tmp,'baseline'),baselineHTML)
  baseline.act(walk('Bellreef'))
  for(const [i,angle] of angles.entries()){
    const {svg}=await baseline.render({angle,focus:'Quay'})
    const open=Buffer.from(svg.match(/base64,([^"]+)/)[1],'base64')
    assert.ok(open.equals(oldImages[i])&&!open.equals(original[i]))
  }
  w.edit(revised)
  const state=structuredClone(w.current)
  assert.deepEqual(state.context.illustration,{landmark:'quay',fog:true})
  delete state.context.illustration
  assert.deepEqual(state,before)
  assert.equal(w.revision,3)
  const html=exportHTML(dir)
  writeFileSync(join(output,'Bellwater.html'),html)
  const data=JSON.parse(html.match(/id="payload">(.+?)<\/script>/)[1])
  files.set('coast',data.bundle.modules)
  const {openFile}=await import('demo://coast/world/browser/runtime.mjs')
  const {world:player}=await openFile(data)
  const native=importWorld(join(tmp,'restored'),html)
  const check=async name=>{
    assert.deepEqual(native.current,player.current)
    const images=await frames(native)
    same(images,await frames(player,true))
    writeFileSync(join(output,name+'.png'),images[1])
    return images
  }
  const advance=async action=>{
    native.act(action)
    await player.act(action)
  }
  const denied=async()=>{
    const prior=native.current
    assert.throws(()=>native.act(walk('Tower')),/Requires soundings/)
    await assert.rejects(player.act(walk('Tower')),/Requires soundings/)
    assert.deepEqual(native.current,prior)
    assert.deepEqual(player.current,prior)
  }
  const quay=await check('01-Quay')
  await denied()
  await advance(walk('Bellreef'))
  const fog=await check('02-Reef')
  different(quay,fog)
  await denied()
  same(fog,await frames(native))
  // Extra movement without a lesson leaves the view unchanged.
  w.act(walk('Bellreef'))
  w.act(walk('Quay'))
  same(quay,await frames(w))
  w.act(walk('Bellreef'))
  same(fog,await frames(w))
  await advance(lesson)
  assert.equal(player.current.context.illustration.fog,false)
  const clear=await check('03-Soundings')
  different(fog,clear)
  // Keep the Tower closed with the same lesson learned. Clear air must
  // still follow knowledge. A change in the exit signal alone cannot pass.
  const blocked=structuredClone(revised)
  blocked.laws.find(l=>l.at==='Tower').requires='dispatch'
  w.edit(blocked)
  same(fog,await frames(w))
  w.act(lesson)
  assert.throws(()=>w.act(walk('Tower')),/Requires dispatch/)
  different(fog,await frames(w))
  const again=importWorld(join(tmp,'return'),player.checkpoint())
  same(clear,await frames(again))
  await advance(walk('Tower'))
  const tower=await check('04-Tower')
  different(clear,tower)
  await advance({op:'learn',from:'Bea',skill:'dispatch'})
  await advance(walk('Desk'))
  assert.equal(player.current.tick,6)
  assert.deepEqual(native.current,player.current)
  console.log('PASS saved progress, independent fog and entry rules, three angles, native and embedded pixels, return trip')
}finally{
  rmSync(tmp,{recursive:true,force:true})
}
