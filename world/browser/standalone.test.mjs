import harbourRecipe from '../detailed-harbour.json' with {type:'json'}
import {bindRecipe,previewRecipe,harbourWorld} from '../index.mjs'
import {importWorld} from '../restore.mjs'
import {checkpoint} from '../host.mjs'
import {readCheckpoint} from '../checkpoint.mjs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {writeFileSync,mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import vm from 'node:vm'
import {resolveObjectURL} from 'node:buffer'
import {createWorld,inheritanceWorld,workshopWorld,marketWorld,commonsWorld,ferryWorld,wharfWorld,schoolWorld,livingWorld} from '../index.mjs'
import {exportHTML} from '../standalone.mjs'

// Execute only the exported script and its embedded blob graph. No fetch,
// filesystem, network, checkout modules or host imports in the player context.
async function play(html,storage=localStorage){
  assert.equal(html.split('</script>').length,3)
  assert.ok(!html.includes('<script src='))
  const nodes=Object.fromEntries([...html.split('id="payload"')[0].matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,{
    children:[],setAttribute(key,value){this[key]=value},replaceChildren(...items){this.children=items},append(item){this.children.push(item)}
  }]))
  nodes.payload={textContent:html.split('id="payload">')[1].split('</script>')[0]}
  let saved
  const document={body:{classList:{add(){},remove(){}}},getElementById:id=>nodes[id],
    createElement:()=>({children:[],replaceChildren(...items){this.children=items},append(...items){this.children.push(...items)},setAttribute(){},click(){saved=resolveObjectURL(this.href)}})}
  nodes.frame.getContext=()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData:image=>{assert.equal(image.data[3],255);nodes.frame.pixels=Buffer.from(image.data)}})
  const context=vm.createContext({document,localStorage:storage,navigator,URL,Blob,crypto,TextEncoder,structuredClone,
    DecompressionStream,Response,atob,setTimeout:()=>{},clearTimeout:()=>{},Option:function(){}})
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
if(process.argv[3]==='performance'){
  const a=await play(readFileSync(join(root,'review.html'),'utf8'))
  assert.equal(a.nodes.takeList.value,'watch')
  a.nodes.performancePanel.open=true
  a.nodes.takeFrame.value='17'
  await a.nodes.performancePanel.ontoggle()
  assert.match(a.nodes.takeStatus.textContent,/frame 17 .*pose 16/)
  a.nodes.takeCamera.value='profile'
  await a.nodes.takeCut.onclick()
  const saved=await a.save()
  const b=await play(saved)
  assert.equal(b.nodes.takeList.value,'watch')
  writeFileSync(join(root,'recut.html'),saved)
}else if(process.argv[3]==='character'){
  const html=readFileSync(join(root,'brann.html'),'utf8')
  const a=await play(html)
  assert.match(a.nodes.resident.textContent,/Brann as Scout/)
  const original=a.nodes.frame.pixels
  a.nodes.characterFit.value='0'
  await a.nodes.characterDress.onclick()
  assert.equal(readCheckpoint(await a.save()).character.record.appearance.kit.fit,0)
  assert.ok(!a.nodes.frame.pixels.equals(original))
  await a.click('Walk to Pass')
  const b=await play(await a.save())
  assert.match(b.nodes.characterInfo.textContent,/17 practice samples/)
  b.nodes.characterName.value='Brann </script>'
  await b.nodes.characterRename.onclick()
  const saved=await b.save()
  assert.equal((await play(saved)).nodes.characterName.value,'Brann </script>')
  writeFileSync(join(root,'continued.html'),saved)
}else if(process.argv[3]==='shrine'){
  const html=readFileSync(join(root,'shrine.html'),'utf8')
  const a=await play(html)
  const intent=JSON.parse(a.nodes.draft.value)
  assert.equal(intent.recipes,undefined)
  assert.equal(intent.shrine.kind,'harbour-v1')
  const start=a.nodes.frame.pixels
  await a.click('Learn signals')
  assert.equal(a.nodes.shrineFields.hidden,false)
  for(const [id,value] of [['shore-water','channel'],['shore-cargo','unloading']]){
    a.nodes[id].value=value
    a.nodes[id].onchange()
  }
  await a.nodes.apply.onclick()
  assert.ok(!start.equals(a.nodes.frame.pixels))
  const resumed=importWorld(join(root,'returned'),await a.save())
  assert.equal(resumed.constitution.shrine.water,'channel')
  assert.equal(resumed.current.tick,1)
  assert.throws(()=>resumed.act({op:'walk',to:'Tower'}),/Blocked/)
  for(const label of ['Move North','Reach for Crate','Slide Crate east'])await a.click(label)
  assert.match(a.nodes.reuseLog.textContent,/harbour-v1\/cargo · pose/)
  assert.match(a.nodes.backend.textContent,/Iva slid block 4 east .* [1-9][0-9]+ pixels reused/)
  const back=importWorld(join(root,'moved'),await a.save())
  assert.equal(back.current.context.space.paths[0].blocked,null)
  assert.equal(back.current.context.recipe.parts[3],'cargo')
  console.log('PASS isolated Shrine player, edit, export, return and obstruction')
}else if(process.argv[3]==='studio'){
  const html=readFileSync(join(root,'offline.html'),'utf8')
  const a=await play(html)
  for(const label of ['Learn signals','Walk to Tower','Learn dispatch'])await a.click(label)
  const d=JSON.parse(a.nodes.draft.value)
  d.regions.Garden='place'
  d.links.push(['Tower','Garden'])
  a.nodes.draft.value=JSON.stringify(d)
  await a.nodes.apply.onclick()
  for(const label of ['Walk to Desk','Offer to W','Ren reports yes'])await a.click(label)
  const saved=await a.save()
  assert.equal(readCheckpoint(saved).tick,6)
  writeFileSync(join(root,'returned.html'),saved)
}else if(!root){
  const dir=mkdtempSync(join(tmpdir(),'html-world-'))
  try{
    // Each VM owns a complete player and blob registry. Release them between
    // independent stories, keeping the same storage through each return trip.
    for(const story of ['pier','harbour','commons','time']){
      execFileSync(process.execPath,['--experimental-vm-modules','--experimental-webstorage',
        '--localstorage-file='+join(dir,'storage-'+story),fileURLToPath(import.meta.url),dir,story],{stdio:'inherit'})
    }
  }finally{rmSync(dir,{recursive:true,force:true})}
}else if(process.argv[3]==='pier'){
  const pier=join(root,'pier')
  const pinned=createWorld(pier,harbourWorld())
  const sketch={ref:'wharf',manifest:{...harbourRecipe,note:'</script> ⚓'}}
  const {pin}=previewRecipe(pinned.constitution,'Quay',sketch)
  bindRecipe(pinned,'Quay',sketch,pin.digest)
  const offline=await play(exportHTML(pier))
  assert.ok(offline.nodes.captions.textContent.includes(pin.digest.slice(7,19)))
  const first=offline.nodes.frame.pixels
  assert.equal(offline.nodes.gaze.hidden,false)
  await offline.nodes.down.onclick()
  assert.ok(!Buffer.from(first).equals(offline.nodes.frame.pixels))
  await offline.nodes.centre.onclick()
  assert.ok(Buffer.from(first).equals(offline.nodes.frame.pixels))
  await offline.nodes.switchView.onclick()
  assert.equal(offline.nodes.gaze.hidden,true)
  await offline.nodes.switchView.onclick()
  assert.ok(Buffer.from(first).equals(offline.nodes.frame.pixels))
  await offline.click('Learn signals')
  const returnedPin=importWorld(join(root,'pin-return'),await offline.save())
  assert.deepEqual(returnedPin.constitution.recipes.Quay,pin)
  assert.equal(returnedPin.current.tick,1)
  returnedPin.act({op:'walk',to:'Tower'})
  returnedPin.act({op:'walk',to:'Quay'})
  const movedCrate=structuredClone(sketch)
  movedCrate.manifest.blocks[7].at=[0,0,0]
  bindRecipe(returnedPin,'Quay',movedCrate,previewRecipe(returnedPin.constitution,'Quay',movedCrate).pin.digest)
  const cratePlayer=await play(exportHTML(join(root,'pin-return')))
  assert.ok(!Buffer.from(first).equals(cratePlayer.nodes.frame.pixels))
  const exit=cratePlayer.nodes.actions.children.find(b=>b.textContent.startsWith('Walk to Tower'))
  assert.ok(exit.disabled&&exit.textContent.includes('Crate'))
  assert.match(cratePlayer.nodes.captions.textContent,/Crossed on turn 2/)
  await cratePlayer.click('Move North')
  const standing=importWorld(join(root,'standing'),await cratePlayer.save())
  assert.deepEqual(standing.current.context.space.position,[0,-1,0])
  assert.throws(()=>standing.act({op:'move',x:0,y:1}),/Crate/)
  const gripPlayer=await play(await cratePlayer.save())
  await gripPlayer.click('Reach for Crate')
  const hand=await play(await gripPlayer.save())
  assert.match(hand.nodes.captions.textContent,/Holding Crate/)
  const beforeSlide=hand.nodes.frame.pixels
  await hand.click('Slide Crate east')
  assert.ok(!beforeSlide.equals(hand.nodes.frame.pixels))
  const cleared=importWorld(join(root,'cleared'),await hand.save())
  assert.deepEqual(cleared.current.context.recipe.blocks[7].at,[.85,0,0])
  assert.equal(cleared.current.context.space.paths[0].blocked,null)
  await hand.click('Walk to Tower')
  assert.equal(readCheckpoint(await hand.save()).at,'Tower')
  console.log('PASS offline grip, save, slide, studio return and crossing')
  const load=structuredClone(movedCrate)
  load.manifest.blocks[7].massKg=80
  bindRecipe(returnedPin,'Quay',load,previewRecipe(returnedPin.constitution,'Quay',load).pin.digest)
  const heavy=await play(exportHTML(join(root,'pin-return')))
  for(const label of ['Move North','Reach for Crate','Slide Crate east'])await heavy.click(label)
  assert.match(heavy.nodes.captions.textContent,/Needs help/)
  const tired=await play(await heavy.save())
  await tired.click('Ask Ren for help')
  const team=await play(await tired.save())
  assert.match(team.nodes.captions.textContent,/Ren joined/)
  const joined=importWorld(join(root,'joined'),await team.save())
  assert.equal(joined.current.context.space.assist.who,'Ren')
  await team.click('Slide Crate east with Ren')
  await team.click('Walk to Tower')
  await team.click('Walk to Quay')
  const landed=importWorld(join(root,'landed'),await team.save())
  assert.equal(landed.current.context.space.paths[0].blocked,null)
  assert.equal(landed.current.context.space.effort.who,'Ren')
  console.log('PASS offline effort, recruitment, shared move and return')
  const social=returnedPin.constitution
  social.agency={Ren:{gas:4,reserve:1,trust:{Iva:0}}}
  social.time={sun:{phases:['Dawn','Day'],every:7},moons:{},wake:{Bea:{clock:'Sun',during:['Day']}},duties:{Watch:['Bea','Ren']}}
  social.capabilities.push('draw')
  social.inhabitants.Iva.has.push('draw')
  social.cosmos={at:'Quay',households:{Iva:{need:'Bread',capacity:3,start:3},Ren:{need:'Water',capacity:3,start:0}},
    trades:{DrawWater:{skill:'draw',makes:'Water',when:null}}}
  returnedPin.edit(social)
  const port=await play(exportHTML(join(root,'pin-return')))
  for(const label of ['Move North','Reach for Crate','Slide Crate east','Ask Ren for help'])await port.click(label)
  assert.match(port.nodes.captions.textContent,/Watch duty/)
  await port.click('Ask Ren for help')
  assert.match(port.nodes.captions.textContent,/need Water/)
  const resume=await play(await port.save())
  for(const label of ['Step one turn','Reach for Crate','Ask Ren for help'])await resume.click(label)
  assert.match(resume.nodes.captions.textContent,/You helped me/)
  for(const label of ['Slide Crate east with Ren','Walk to Tower','Walk to Quay'])await resume.click(label)
  const helped=importWorld(join(root,'reciprocal'),await resume.save())
  assert.deepEqual(helped.current.context.space.replies.map(x=>x.decision),['duty','need','accept'])
  assert.equal(helped.current.context.space.reply.remaining,2)
  console.log('PASS offline duty, refusal, delivery, consent, joint slide and studio return')
  for(const label of ['Move East','Move North','Move North','Walk to Tower'])await cratePlayer.click(label)
  assert.equal(readCheckpoint(await cratePlayer.save()).at,'Tower')
  console.log('PASS blocked path, offline detour and saved position')
}else if(process.argv[3]==='harbour'){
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
  const edited=JSON.parse(blocked.nodes.draft.value)
  edited.regions.Garden='place'
  edited.links.push(['Tower','Garden'])
  blocked.nodes.draft.value=JSON.stringify(edited)
  await blocked.nodes.apply.onclick()
  await blocked.click('Walk to Desk')
  await blocked.click('Offer to W')
  await blocked.click('Ren reports yes')
  const played=await blocked.save()
  const dest=join(root,'returned')
  const resumed=importWorld(dest,played)
  assert.deepEqual(checkpoint(dest),readCheckpoint(played))
  assert.equal(resumed.revision,1)
  assert.deepEqual(resumed.constitution,edited)
  assert.equal(resumed.current.local.accounts.Ren,true)
  resumed.act({op:'river',cmd:{op:'accept',by:'W',rev:2}})
  resumed.act({op:'river',cmd:{op:'turn',to:'W',rev:3}})
  assert.equal(resumed.current.local.accounts.Ren,null)
  resumed.act({op:'walk',to:'Tower'})
  resumed.act({op:'walk',to:'Garden'})
  assert.throws(()=>importWorld(dest,played),/Already/)
  assert.equal(checkpoint(path).tick,0)
  console.log('PASS isolated HTML boot, autosave, fork, blocked storage and RIVER return')
}else if(process.argv[3]==='commons'){
  const mill14=join(root,'inheritance')
  const maker=createWorld(mill14,inheritanceWorld())
  maker.act({op:'spin',limit:1})
  const departed=maker.constitution
  departed.inhabitants.Iva.at='Harbour'
  maker.edit(departed)
  const heir=await play(exportHTML(mill14))
  await heir.click('Step one turn')
  assert.match(heir.nodes.commons.textContent,/G2 · Bea made P2/)
  const reopened=importWorld(join(root,'heir'),await heir.save())
  assert.deepEqual(reopened.current,maker.act({op:'spin',limit:1}))
  await heir.click('Split P2')
  assert.deepEqual(importWorld(join(root,'split'),await heir.save()).current,reopened.act({op:'split',lot:'P2'}))
  const lab=join(root,'workshop')
  const inventor=createWorld(lab,workshopWorld())
  const bench=await play(exportHTML(lab))
  await bench.click('Run up to 6 turns')
  assert.match(bench.nodes.commons.textContent,/Beans[+]Grain from Iva/)
  const pupil=importWorld(join(root,'pupil'),await bench.save())
  assert.deepEqual(pupil.current,inventor.act({op:'spin',limit:6}))
  await bench.click('Step one turn')
  assert.match(bench.nodes.commons.textContent,/Beans[+]Grain from Iva · uses 1/)
  assert.deepEqual(importWorld(join(root,'practice'),await bench.save()).current,pupil.act({op:'spin',limit:1}))
  const market=join(root,'market')
  const baseline=createWorld(market,marketWorld())
  const square=await play(exportHTML(market))
  await square.click('Run up to 6 turns')
  assert.match(square.nodes.commons.textContent,/Water failed for Fatigue/)
  const continued=importWorld(join(root,'returned-market'),await square.save())
  assert.deepEqual(continued.current,baseline.act({op:'spin',limit:6}))
  await square.click('Run until rest')
  const endMarket=importWorld(join(root,'end-market'),await square.save())
  assert.deepEqual(endMarket.current,continued.act({op:'spin',limit:24}))
  const mill=join(root,'mill')
  const nativeMill=createWorld(mill,commonsWorld())
  const village=await play(exportHTML(mill))
  await village.click('Run up to 6 turns')
  assert.match(village.nodes.commons.textContent,/5 contributions/)
  const returnedMill=importWorld(join(root,'returned-mill'),await village.save())
  assert.deepEqual(returnedMill.current,nativeMill.act({op:'spin',limit:6}))
  await village.click('Run until rest')
  assert.match(village.nodes.commons.textContent,/No room for batch/)
  const atRest=importWorld(join(root,'rest'),await village.save())
  assert.deepEqual(atRest.current,returnedMill.act({op:'spin',limit:24}))

  const ferry=join(root,'ferry')
  const watch=createWorld(ferry,ferryWorld())
  const sailor=await play(exportHTML(ferry))
  await sailor.click('Let Iva decide')
  assert.match(sailor.nodes.attention.textContent,/Observed gain 3/)
  const resumedWatch=importWorld(join(root,'watch'),await sailor.save())
  watch.act({op:'attend',who:'Iva'})
  assert.deepEqual(resumedWatch.perspective('Iva'),watch.perspective('Iva'))
  resumedWatch.act({op:'walk',to:'East'})

  const wharf=join(root,'wharf')
  const fitted=createWorld(wharf,wharfWorld())
  fitted.act({op:'review'})
  fitted.act({op:'walk',to:'V'})
  const actor=await play(exportHTML(wharf))
  await actor.click('Fit Iva · Short')
  assert.match(actor.nodes.bodyText.textContent,/0.355 mm beyond reach/)
  assert.ok(actor.nodes.actions.children.find(b=>b.textContent.startsWith('Pilot')).disabled)
  await actor.click('Fit Iva · OneHand')
  await actor.click('Ring as Iva')
  const restored=importWorld(join(root,'fitted'),await actor.save())
  assert.deepEqual(restored.current,JSON.parse(actor.nodes.state.textContent).state)
  assert.throws(()=>restored.act({op:'pilot'}),/Needs 2 hands/)
  restored.act({op:'fit',who:'Iva',body:'Full'})
  assert.equal(restored.act({op:'pilot'}).local.guidedSteps,1)
  console.log('PASS portable fit, contact and retained Stand')
}else if(process.argv[3]==='time'){
  const school=join(root,'school')
  createWorld(school,schoolWorld())
  const lesson=await play(exportHTML(school))
  for(const label of ['Ren observes Flow','Ren teaches Iva','Turn water to W','Iva observes Flow','Iva teaches Bea'])
    await lesson.click(label)
  assert.match(lesson.nodes.notes.textContent,/revised/)
  lesson.nodes.group.value='witness'
  lesson.nodes.group.onchange()
  assert.match(lesson.nodes.notes.textContent,/witness Iva, T4/)
  const successor=importWorld(join(root,'school-copy'),await lesson.save())
  assert.deepEqual(successor.current,JSON.parse(lesson.nodes.state.textContent).state)
  successor.act({op:'walk',to:'West'})
  console.log('PASS offline evidence revision and succession')
  const timed=join(root,'timed')
  const native=createWorld(timed,livingWorld())
  const clock=await play(exportHTML(timed))
  assert.match(clock.nodes.future.textContent,/Start Kiln/)
  for(const [label,cmd] of [['Start Kiln',{op:'start',clock:'Kiln'}],['Walk to Kilnhouse',{op:'walk',to:'Kilnhouse'}],
    ['Learn glazing',{op:'learn',skill:'glazing',from:'Apprentice'}],['Walk to Quay',{op:'walk',to:'Quay'}]]){
    await clock.click(label)
    native.act(cmd)
    assert.deepEqual(JSON.parse(clock.nodes.state.textContent).state,native.current)
  }
  assert.match(clock.nodes.watch.textContent,/Ren → Bea/)
  const timedCopy=importWorld(join(root,'returned-time'),await clock.save())
  assert.deepEqual(timedCopy.current,native.current)
  assert.deepEqual(timedCopy.act({op:'wait'}),native.act({op:'wait'}))
  console.log('PASS standalone time, forecast, lesson, watch handoff and return')
  const prime=join(root,'prime')
  const w=createWorld(prime)
  w.act({op:'review'})
  const p=await play(exportHTML(prime))
  await p.click('Walk to V')
  await p.click('Pilot')
  assert.match(p.nodes.time.textContent,/TURN 3 /)
  const back=join(root,'pilot')
  const saved=await p.save()
  const bad=readCheckpoint(saved)
  bad.bell.pending.ticket='untrusted'
  assert.throws(()=>importWorld(back,bad),/Inconsistent/)
  const pilot=importWorld(back,saved)
  assert.deepEqual(checkpoint(back),readCheckpoint(saved))
  pilot.act({op:'pilot'})
  assert.equal(pilot.current.local.guidedSteps,2)
  assert.deepEqual((await play(exportHTML(back))).nodes.time.textContent,'TURN 4 / 20 TURNS LEFT')
  console.log('PASS guidance, collision and rollback')
  console.log('PASS Bellwater and pilot')
}else throw Error('Unknown standalone test story')
