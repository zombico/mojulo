import assert from 'node:assert/strict'
import {release} from '../../research/1228e/games.mjs'
import { execFileSync,spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const cwd=mkdtempSync(join(tmpdir(),'CLI outside checkout '))
try {
  const pack=JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL('./pack.mjs',import.meta.url)),cwd],{cwd}))
  writeFileSync(join(cwd,'package.json'),'{"private":true}')
  execFileSync('npm',['install','--offline','--ignore-scripts','--no-audit','--no-fund',pack.archive],{cwd})
  const bin=join(cwd,'node_modules','.bin','mojulo-world')
  function run(args,input,fail=false){
    const p=spawnSync(bin,args,{cwd,encoding:'utf8',input:JSON.stringify(input),env:{...process.env,NODE_PATH:''}})
    assert.equal(p.status,fail?1:0,p.stderr||p.error?.message)
    return fail?JSON.parse(p.stderr).error:JSON.parse(p.stdout)
  }
  assert.equal(execFileSync(bin,['--version'],{cwd,encoding:'utf8'}).trim(),pack.version)
  const instruments=run(['--instrument','list'])
  assert.equal(instruments.length,9)
  for(const {name} of instruments){
    const file=name+'.json'
    const measured=run(['--instrument','measure',name,file])
    const replayed=run(['--instrument','replay',file])
    assert.equal(replayed.basis,'mojulo.observation/1')
    assert.deepEqual(replayed.trial,measured.trial)
    assert.equal(replayed.revision,measured.revision)
  }
  assert.match(run(['--instrument','measure','bridge','hydro.json'],null,true),/EEXIST/)
  const mixed=run(['--instrument','measure','grove','-','transfer.json'],{body:'after/a',controller:'before/a'})
  assert.equal(mixed.trial.ticks,19)
  assert.deepEqual(run(['--instrument','compare','grove.json','transfer.json']).changed,['body'])
  assert.match(run(['--instrument','compare','arm.json','hydro.json'],null,true),/instruments/)
  run(['--instrument','notebook','Grove.html','grove.json','transfer.json'])
  assert.ok(readFileSync(join(cwd,'Grove.html'),'utf8').includes('Willowmere grove'))
  const game=await release('ward')
  writeFileSync(join(cwd,'game.html'),game)
  const info=run(['--game','inspect','game.html'])
  assert.equal(info.game,'kurotani-village')
  assert.equal(info.visit,null)
  const moment={kind:'mojulo.visit/1',game:info.game,version:1,generation:2,
    visit:{clock:5,rules:{hz:60},revision:info.revision,state:{time:1,game:{clock:5,flags:{},streak:[],s:{p:{x:1,z:2}}}}}}
  const slot='id="mojulo-visit-data">'
  writeFileSync(join(cwd,'visit.html'),game.replace(slot,()=>slot+JSON.stringify(moment)))
  const resume=['--game','resume','game.html','visit.html','next.html']
  assert.deepEqual(run(resume).visit,{clock:5,generation:2})
  assert.match(run(resume,null,true),/EEXIST/)
  assert.equal(run(['--game','inspect','next.html']).revision,info.revision)
  const recipe={ref:'watch',manifest:JSON.parse(readFileSync(join(cwd,'node_modules/@mojulo/world-runtime/world/harbour-recipe.json')))}
  run(['actor','create','harbour'])
  const change={op:'create',role:'Iva',base:'sola',ref:'courier'}
  const author=['actor','character','-']
  assert.match(run(author,{change},true),/Stale/)
  const bound=run(author,{tick:0,revision:0,change})
  assert.equal(bound.state.character.record.ref,'courier')
  assert.match(run(author,{tick:0,revision:0,change},true),/Stale revision/)
  run(['actor','learn','Ren','signals'])
  const reached=run(['actor','walk','Tower'])
  assert.equal(reached.character.record.practice.length,16)
  run(['actor','export','--browser','actor.json'])
  assert.deepEqual(run(['other','import','actor.json']).character,reached.character)
  run(['actor','export','--private','fork'])
  assert.deepEqual(run(['fork','look']).character,reached.character)
  const take={id:'wave',fps:24,clips:[{clip:'reach',frames:48,step:2}],
    shots:[{start:0,camera:'portrait',yaw:12,rigRegister:'cel'}]}
  run(author,{tick:reached.tick,revision:1,change:{op:'approve',ref:'courier',revision:reached.character.record.revision,take}})
  assert.equal(run(['actor','perform','wave','17']).sourceFrame,16)
  run(['actor','order2d','wave','wave.json'])
  assert.equal(JSON.parse(readFileSync(join(cwd,'wave.json'))).bible.cast.resident.identity,'courier')
  run(['yard','create','harbour'])
  const mount={tick:0,revision:0,change:{op:'bench',ref:'tide'}}
  const object=run(['yard','object','Quay','-'],mount)
  assert.equal(object.object.revision,1)
  assert.match(run(['yard','object','Quay','-'],mount,true),/Stale/)
  assert.equal(run(['yard','object','Quay']).object.collisions.length,18)
  assert.equal(run(['yard','bed','Quay']).plateCount,1)
  run(['yard','plate','Quay','tide.svg'])
  assert.match(readFileSync(join(cwd,'tide.svg'),'utf8'),/Tide Bench/)
  assert.equal(run(['yard','stl','Quay','tide.stl']).triangleCount,216)
  assert.equal(readFileSync(join(cwd,'tide.stl')).readUInt32LE(80),216)
  run(['pier','create','harbour'])
  const preview=run(['pier','recipe','Quay','-'],recipe)
  writeFileSync(join(cwd,'review.json'),JSON.stringify(preview))
  const bind=['pier','bind','-','review.json']
  assert.match(run(bind,{...recipe,manifest:{...recipe.manifest,title:'changed'}},true),/Stale recipe/)
  assert.equal(run(bind,recipe).definition.recipes.Quay.digest,preview.pin.digest)
  assert.match(run(bind,recipe,true),/Stale revision/)
  assert.deepEqual(run(['pier','move','0','-1']).context.space.position,[0,-1,0])
  assert.match(run(['pier','move','10','-1'],null,true),/Blocked by Lamp/)
  assert.match(run(['pier','move','0','-10'],null,true),/Gap in floor/)
  assert.equal(run(['pier','look']).tick,1)
  const ref='My harbour'
  const cli=(...args)=>run([ref,...args])
  cli('create','harbour')
  const draft=cli('inspect')
  draft.definition.regions.Garden='place'
  draft.definition.links.push(['Tower','Garden'])
  writeFileSync(join(cwd,'draft.json'),JSON.stringify(draft))
  const edited=cli('edit','draft.json')
  assert.equal(edited.tick,0)
  assert.equal(edited.revision,1)
  assert.match(run([ref,'edit','draft.json'],null,true),/Stale revision/)
  assert.match(run([ref,'walk','Tower'],null,true),/Requires signals/)
  cli('render','before.svg','Tower')
  const action={tick:0,revision:1,action:{op:'learn',from:'Ren',skill:'signals'}}
  const learned=run([ref,'execute','-'],action)
  assert.deepEqual(learned.propagation.changed,['Tower:enter'])
  assert.match(run([ref,'execute','-'],action,true),/Stale tick/)
  cli('render','after.svg','Tower','32')
  const read=file=>readFileSync(join(cwd,file),'utf8')
  assert.notEqual(read('before.svg'),read('after.svg'))
  assert.match(run([ref,'render','after.svg'],null,true),/EEXIST/)
  cli('walk','Tower')
  cli('learn','Bea','dispatch')
  cli('walk','Desk')
  cli('offer','W')
  cli('export','layout.json')
  const fresh=run(['fresh','create','layout.json'])
  assert.equal(fresh.tick,0)
  assert.deepEqual(fresh.context.skills,[])
  assert.deepEqual(JSON.parse(read('layout.json')),draft.definition)
  writeFileSync(join(cwd,ref,'unrelated.txt'),'exclude me')
  cli('export','--private','continued')
  assert.equal(existsSync(join(cwd,'continued','unrelated.txt')),false)
  assert.deepEqual(run(['continued','inspect']),cli('inspect'))
  assert.match(run([ref,'export','--private','continued'],null,true),/EEXIST/)
  run(['continued','accept','W'])
  assert.equal(cli('look').local.rev,1)
  run(['prime','create'])
  run(['prime','export','--private','bell'])
  run(['bell','review'])
  assert.ok(run(['bell','walk','V']).local.pilot)
  assert.equal(run(['prime','look']).local.reviews,0)
  console.log('PASS installed binary, edits, stale guards, renders, both exports and independent resume',pack.integrity)
} finally { rmSync(cwd,{recursive:true,force:true}) }
