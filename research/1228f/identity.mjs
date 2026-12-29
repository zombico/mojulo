// Exercise the recipient's installed commands, with a fresh home for each visit.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdirSync, mkdtempSync, readFileSync, rmSync, copyFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join, resolve} from 'node:path'

const [, , studio, output] = process.argv
if (!studio || process.argv.length > 4) throw Error('Pass the installed studio directory and optionally a new output directory')
const bin = resolve(studio, 'node_modules/.bin')
const root = mkdtempSync(join(tmpdir(), 'mojulo identity '))
function visit(name) {
  const cwd = join(root, name)
  mkdirSync(cwd)
  const env = {HOME:cwd, MOJULO_HOME:join(cwd,'home'), PATH:process.env.PATH,
    MOJULO_SEMANTIC_INDEX_DISABLED:'1', MOJULO_UI_NO_FETCH:'1', npm_config_offline:'true'}
  function run(command, ...args) {
    return execFileSync(join(bin,command),args,{cwd,env,encoding:'utf8',timeout:90000})
  }
  return {
    world: (...args) => JSON.parse(run('mojulo-world','--studio','harbour',...args)),
    agent: (op, fields={}) => JSON.parse(run('mojulo','call','prime_world','--json',
      JSON.stringify({op, ref:'harbour', ...fields})))
  }
}

function verifyParts(before, after) {
  assert.deepEqual(before.size,[1560,478,440])
  assert.deepEqual(after.previousSize,before.size)
  assert.deepEqual(after.size,[1740,478,440])
  const expected = structuredClone(before.collisions)
  assert.equal(expected.length,18)
  assert.equal(expected.filter(c=>c.part==='leg').length,4)
  const slats = expected.filter(c=>c.part==='slat')
  assert.equal(slats.length,5)
  for (const slat of slats) {
    assert.equal(slat.metres.size[0],1.56)
    slat.metres.size[0] = 1.74
  }
  // Check every position and the other thirteen components, including the legs.
  assert.deepEqual(after.collisions,expected)
}

try {
  const maker = visit('maker')
  const start = maker.agent('create',{template:'harbour'})
  const region = 'Quay'
  maker.agent('reviseObject',{region,tick:start.tick,revision:start.revision,
    change:{op:'bench',ref:'tide'}})
  const learned = maker.world('learn','Ren','signals')
  assert.equal(learned.tick,1)
  const first = maker.world('object',region)
  const file = name => join(root,name)
  maker.world('export',file('First.html'))

  const editor = visit('editor')
  editor.world('import',file('First.html'))
  const {tick, revision, object} = editor.agent('object',{region})
  assert.deepEqual(object,first.object)
  assert.deepEqual([tick,revision],[1,1])
  const {ref,source} = object
  source.parts.find(part=>part.id==='slat').size[0] = 1740
  editor.agent('reviseObject',{region,tick,revision,change:{op:'revise',
    ref,revision:object.revision,source}})
  const edited = editor.world('object',region)
  assert.deepEqual([edited.tick,edited.revision],[1,2])
  verifyParts(first.object,edited.object)
  assert.deepEqual(maker.world('object',region),first)
  editor.world('export',file('Quay.html'))

  const player = visit('player')
  player.world('import',file('Quay.html'))
  assert.deepEqual(player.world('object',region),edited)
  const resumed = player.world('look')
  assert.deepEqual([resumed.tick,resumed.gas,resumed.at],[1,23,region])
  assert.deepEqual(resumed.context.skills,['signals'])
  player.world('plate',region,file('Quay.svg'))
  assert.match(readFileSync(file('Quay.svg'),'utf8'),/>1740<\/text>/)
  const plate = player.world('stl',region,file('Quay.stl'),'1')
  assert.equal(plate.scale,10)
  const mesh = readFileSync(file('Quay.stl'))
  assert.equal(mesh.readUInt32LE(80),216)
  assert.equal(mesh.length,84+216*50)
  assert.equal(player.world('walk','Tower').at,'Tower')
  if (output) {
    mkdirSync(output)
    for (const name of ['First.html','Quay.html','Quay.svg','Quay.stl'])
      copyFileSync(file(name),join(output,name))
  }
  console.log('PASS 3 homes, 5 longer boards, 4 fixed legs, drawing and scale mesh, lesson retained and Tower reached')
} finally {
  rmSync(root,{recursive:true,force:true})
}
