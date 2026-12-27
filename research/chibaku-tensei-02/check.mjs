import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {mkdtempSync, cpSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorld, openWorld, templateWorld} from '../../world/index.mjs'
import {checkpoint} from '../../world/host.mjs'

const seed = () => templateWorld('tandem')
const start = dir => createWorld(dir, seed())
const wait = w => w.act({op:'wait'})
const walk = (w,to) => w.act({op:'walk',to})
const history = w => w.current.context.cosmos.history.map(e=>[e.turn,e.trade])
const view = w => [w.constitution,w.revision,w.current]
const mark = w => [w.current.at,w.current.tick,w.revision]
const brace = w => {
  for(let i=0;i<6;i++) wait(w)
  assert.deepEqual(history(w),[[5,'prepare Cedar#1 Peg#1'],[6,'brace P5']])
  const lot = w.current.context.cosmos.objects.find(o=>o.id==='P5')
  assert.deepEqual([lot.kg,lot.parents,lot.carrier],[80,['Cedar#1','Peg#1'],null])
}
if(process.argv[2]==='child-brace'){
  brace(start(process.argv[3]))
} else {
  const root = mkdtempSync(join(tmpdir(),'consequence-'))
  const path = name => join(root,name)
  const same = (a,b) => {
    assert.deepEqual(checkpoint(path(a)),checkpoint(path(b)))
    assert.deepEqual(view(openWorld(path(a))),view(openWorld(path(b))))
  }
  try {
    const a=start(path('A'))
    const before=checkpoint(path('A'))
    const quiet=openWorld(path('A'))
    assert.equal(quiet.propagation.rebuilt,true)
    assert.deepEqual(view(quiet),view(a))
    assert.deepEqual(checkpoint(path('A')),before)
    console.log('A rebuilt',mark(quiet))

    const b=start(path('B'))
    b.look()
    assert.equal(b.propagation.rebuilt,false)
    assert.throws(()=>walk(b,'Garden'),/No link/)
    b.look()
    assert.equal(b.propagation.rebuilt,true)
    same('A','B')
    assert.deepEqual(view(b),view(a))
    console.log('B rejected',mark(b))

    const c=start(path('C'))
    walk(c,'Teahouse')
    assert.deepEqual(mark(c),['Teahouse',1,0])
    assert.deepEqual(view(openWorld(path('C'))),view(c))
    console.log('C moved',mark(c))

    const d=start(path('D')), stale=openWorld(path('D'))
    const change=d.constitution
    change.capabilities.push('sing')
    d.edit(change)
    assert.deepEqual(mark(d),['Garden',0,1])
    assert.deepEqual(d.current,a.current)
    assert.ok(d.constitution.capabilities.includes('sing'))
    assert.throws(()=>walk(stale,'Teahouse'),/Stale revision/)
    assert.deepEqual(view(openWorld(path('D'))),view(d))
    console.log('D revised',mark(d))

    const live=start(path('control'))
    brace(live)
    execFileSync(process.execPath,[fileURLToPath(import.meta.url),'child-brace',path('E')])
    same('control','E')
    cpSync(path('E'),path('away'),{recursive:true})
    const resumed=openWorld(path('E'))
    const staleBrace=openWorld(path('E'))
    assert.deepEqual(view(resumed),view(live))
    wait(live)
    wait(resumed)
    assert.throws(()=>wait(staleBrace),/Stale tick/)
    same('control','E')
    assert.deepEqual(view(live),view(resumed))
    const installed=[[5,'prepare Cedar#1 Peg#1'],[6,'brace P5'],[7,'install P5']]
    assert.deepEqual(history(resumed),installed)
    const work=checkpoint(path('E')).work
    assert.deepEqual(work.map(e=>[e.who,e.site.team.other,e.site.witness]),
      [[ 'Ren','Iva',false ],[ 'Ren','Iva',false ],[ 'Ren','Iva',true ]])
    wait(live)
    wait(openWorld(path('E')))
    same('control','E')
    assert.deepEqual(history(openWorld(path('E'))),installed)
    console.log('E resumed',installed)

    const away=openWorld(path('away'))
    walk(away,'Teahouse')
    wait(away)
    walk(away,'Garden')
    assert.deepEqual(history(away),installed.slice(0,2))
    wait(away)
    wait(away)
    assert.deepEqual(history(openWorld(path('away'))),
      [...installed.slice(0,2),[10,'brace P5'],[11,'install P5']])
    console.log('E alternate',history(away))
  } finally {
    rmSync(root,{recursive:true,force:true})
  }
}
