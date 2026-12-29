// Repeat the three local examples against a recipient's installation.
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {join, resolve} from 'node:path'
import {tmpdir} from 'node:os'

const [, , studio, output] = process.argv
if (!studio || process.argv.length > 4) throw Error('Pass installed studio and optionally a fresh export directory')
const bin = resolve(studio, 'node_modules/.bin')
const root = mkdtempSync(join(tmpdir(), 'discovery '))
function operator(name) {
  const cwd = join(root, name)
  mkdirSync(cwd)
  const env = {HOME:cwd,MOJULO_HOME:join(cwd,'home'),PATH:process.env.PATH,
    MOJULO_SEMANTIC_INDEX_DISABLED:'1',MOJULO_UI_NO_FETCH:'1',npm_config_offline:'true'}
  const run = (program,args,input) => JSON.parse(execFileSync(join(bin,program),args,
    {input,env,cwd,encoding:'utf8',timeout:90000}))
  return {
    world: (...args) => run('mojulo-world',['--studio','visit',...args]),
    call: (tool,args) => run('mojulo',['call',tool,'--json',JSON.stringify(args)]),
    instrument: (args,input) => run('mojulo-world',['--instrument',...args],JSON.stringify(input))
  }
}
function millimetres(path) {
  const mesh = readFileSync(path)
  const count = mesh.readUInt32LE(80)
  assert.equal(mesh.length,84+count*50)
  const min = [Infinity,Infinity,Infinity], max = min.map(x=>-x)
  for (let i=0;i<count;i++) {
    for (let j=0;j<9;j++) {
      const x = mesh.readFloatLE(84+i*50+12+j*4)
      min[j%3] = Math.min(min[j%3],x)
      max[j%3] = Math.max(max[j%3],x)
    }
  }
  return max.map((v,i)=>v-min[i])
}
try {
  const maker = operator('maker'), guest = operator('guest')
  const path = file => join(root,file)
  maker.world('create','harbour')
  maker.world('learn','Ren','signals')
  maker.world('walk','Tower')
  maker.world('learn','Bea','dispatch')
  maker.world('walk','Desk')
  const offer = maker.world('offer','W')
  assert.deepEqual([offer.tick,offer.local.keeper,offer.local.pending],[5,'E','W'])
  maker.world('export',path('Pending.html'))
  assert.deepEqual(guest.world('import',path('Pending.html')),offer)
  const answer = guest.world('accept','W')
  assert.deepEqual([answer.tick,answer.local.keeper,answer.local.pending],[6,'W',null])
  assert.deepEqual(maker.world('look'),offer)
  console.log('PASS Pending offer survived HTML transfer. Only guest advanced.')

  const test = maker.instrument(['measure','hydro','-',path('Water.json')],
    {base:{head:60,inflow:100,turbine:20,spill:80},change:{turbine:40}})
  const replay = guest.instrument(['replay',path('Water.json')])
  assert.deepEqual(replay.changed,['turbine'])
  for (const key of ['reference','trial']) assert.deepEqual(test[key],replay[key])
  assert.deepEqual([test.reference.delta_m3,test.trial.delta_m3],[0,-1200])
  console.log('PASS Water model replayed the same paired readings.')

  const {ref} = maker.call('mint_solid',{kind:'workbench',title:'Drawer tray',
    spec:{units:'mm',extrudes:[{profile:{rect:{w:183,h:91,r:6}},axisFrom:{x:0,y:0,z:0},
      axisTo:{x:0,y:0,z:24},wallThickness:3,floorThickness:3}]}})
  assert.ok(ref)
  const tray = maker.call('export_model',{ref,format:'stl'})
  assert.deepEqual(millimetres(tray.path),[183,91,24])
  assert.equal(tray.closure.closed,true)
  console.log('PASS STL measured 183 × 91 × 24 mm. Closure audit passed.')
  if (output) {
    mkdirSync(output)
    for (const file of ['Pending.html','Water.json']) copyFileSync(path(file),join(output,file))
    copyFileSync(tray.path,join(output,'Tray.stl'))
  }
} finally {
  rmSync(root,{recursive:true,force:true})
}
