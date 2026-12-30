// Exercise the browser modules carried by each trusted HTML file without a DOM.
// Node 24 supplies module hooks. The player uses its in-memory storage fallback.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {join} from 'node:path'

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

for (const name of ['Bellwater','Bellglass','Gull-Light']) {
  for (const mode of ['Clear','Fog']) {
    const html = readFileSync(join(process.argv[2],name,mode+'.html'),'utf8')
    const data = JSON.parse(html.match(/id="payload">(.+?)<\/script>/)[1])
    const key = (name+mode).toLowerCase()
    files.set(key,data.bundle.modules)
    const {openFile} = await import('demo://'+key+'/world/browser/runtime.mjs')
    const {world} = await openFile(data)
    const d = world.constitution
    const stop = Object.keys(d.regions).find(k=>!['Quay','Tower','Desk'].includes(k))
    const from = Object.keys(d.inhabitants).find(k=>d.inhabitants[k].at===stop)
    const skill = d.inhabitants[from].has[0]
    // Compare only the illustrative pixels at a fixed angle. Labels, actions,
    // custom spatial recipes and GPU frame quality are outside this probe.
    const {createProjection} = await import('demo://'+key+'/world/render/frame.mjs')
    const project = createProjection()
    const picture = async ()=>{
      const frame = await world.render({angle:25,project})
      return frame.rgb ? Buffer.from(frame.rgb) : null
    }
    let atStop
    const walk = to=>world.act({op:'walk',to})
    assert.equal(world.checkpoint().at,'Quay')
    assert.equal(world.checkpoint().tick,1)
    if (mode==='Fog') {
      const denied = async ()=>{
        const prior = world.checkpoint()
        await assert.rejects(walk('Tower'),new RegExp('Requires '+skill))
        assert.deepEqual(world.checkpoint(),prior)
      }
      await denied()
      await walk(stop)
      atStop = await picture()
      await denied()
      await world.act({op:'learn',from,skill})
    }
    await walk('Tower')
    assert.equal(world.checkpoint().at,'Tower')
    assert.equal(world.checkpoint().tick,mode==='Clear'?2:4)
    console.log('PASS',name,mode,world.checkpoint().at,world.checkpoint().tick)
    if (mode==='Fog') {
      const atTower = await picture()
      console.log('  Stop and Tower share pixels at 25 degrees?',
        atStop && atTower ? atStop.equals(atTower) : 'separate frame renderer')
    }
  }
}
