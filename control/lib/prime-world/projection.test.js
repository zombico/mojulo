import {it,expect,beforeEach,afterEach} from 'vitest'
import {closeDb,getDb} from '../db/index.js'
import {SketchRepository as sketches} from '../db/repositories/sketches.js'
import {primeWorldHandler as call} from '../mcp/tools/prime-world.js'
import {runWithScope} from '../roles/scope.js'

const id='quay'
const fixture=()=>({
  source:{model:{initial:{open:false,n:0,limit:2,spare:4},
    next:{n:['+','n',1],open:['>=','n','limit']},steps:6,every:3},
    at:2,observe:['open'],stepUnit:'one wait',units:{n:'turns',limit:'turns'},assumptions:['Count from zero.']},
  targets:['snapshot','linked'].map((mode,i)=>({recipeRef:'art'+i,block:2,mode,whenTrue:'#1122ff',whenFalse:'#ff1100'}))
})
const paint=ref=>sketches.getByRef(ref).manifest.blocks[1].paint
const edit=(ref,index,paint)=>{
  const {manifest}=sketches.getByRef(ref)
  manifest.blocks[index].paint=paint
  sketches.update({ref,manifest})
}
const inspect=()=>call({op:'projection',id})
const preview=change=>call({op:'previewProjection',id,change})
const apply=(change,{digest,revision})=>call({op:'applyProjection',id,change,digest,revision})
const commit=async change=>apply(change,await preview(change))
const resize={basis:'fromStart',initial:{limit:1}}
const mint=ref=>sketches.create({ref,title:ref,manifest:{kind:'greybox',blocks:
  [0,1].map(x=>({at:[x,0,0],size:[1,1,1],tone:'prop',paint:'#777777'}))}})

beforeEach(()=>{
  closeDb()
  process.env.SQLITE_PATH=':memory:'
  mint('art0')
  mint('art1')
})
afterEach(closeDb)

it('checks an off-grid step, writes only linked paint and preserves independent work',async()=>{
  const source=fixture()
  const plan=await preview(source)
  expect(plan.observed).toMatchObject({at:2,name:'open',value:false})
  expect(plan.observed.reads).not.toHaveProperty('spare')
  expect(paint('art1')).toBe('#777777')
  expect((await call({op:'projection'})).items).toEqual([])
  await apply(source,plan)
  expect(paint('art0')).toBe('#ff1100')
  edit('art1',0,'#abcdef')
  edit('art0',1,'#111111')
  const result=await commit(resize)
  expect(result.painted).toEqual(['art1'])
  expect(paint('art0')).toBe('#111111')
  expect(paint('art1')).toBe('#1122ff')
  expect(sketches.getByRef('art1').manifest.blocks[0].paint).toBe('#abcdef')
  const inspection=await inspect()
  expect(inspection.original).toEqual(source.source)
  expect(inspection.guide.revise).toContain('fromStart')
  expect(inspection.guide.commit).toContain('applyProjection')
  expect((await call({op:'projection',recipeRef:'art1'})).items).toEqual([{id,revision:2,mode:'linked',evaluated:{revision:2,value:true}}])
  expect((await call({op:'projection',recipeRef:'art0'})).items).toEqual([{id,revision:2,mode:'snapshot',evaluated:{revision:1,value:false}}])
  await expect(call({op:'projection',id,recipeRef:'art1'})).rejects.toThrow('Choose one')
  expect((await inspect()).targets[0].status).toBe('edited')
  expect((await call({op:'projection'})).items).toEqual([{id,revision:2}])
})
it('rejects stale source even when a newer input left the picture unchanged',async()=>{
  await commit(fixture())
  const old=await preview(resize)
  const before=sketches.getByRef('art1')
  const noPaint=await commit({basis:'fromStart',initial:{spare:9}})
  expect(noPaint.painted).toEqual([])
  expect(sketches.getByRef('art1')).toEqual(before)
  await expect(apply(resize,old)).rejects.toThrow('Stale source')
  expect((await inspect()).source.model.initial.limit).toBe(2)
})
it('rejects stale artwork and substituted inputs, then accepts a fresh preview',async()=>{
  await commit(fixture())
  const plan=await preview(resize)
  await expect(apply({basis:'fromStart',initial:{limit:0}},plan)).rejects.toThrow('Stale projection')
  edit('art1',0,'#ffee11')
  await expect(apply(resize,plan)).rejects.toThrow('Stale projection')
  expect((await inspect()).revision).toBe(1)
  await commit(resize)
  expect(sketches.getByRef('art1').manifest.blocks[0].paint).toBe('#ffee11')
})
it('protects direct art direction and permits reviewed release without repainting',async()=>{
  await commit(fixture())
  const plan=await preview(resize)
  edit('art1',1,'#ffee11')
  await expect(apply(resize,plan)).rejects.toThrow('edited target')
  await expect(preview(resize)).rejects.toThrow('edited target')
  expect((await commit({detach:true})).painted).toEqual([])
  expect(paint('art1')).toBe('#ffee11')
  expect((await inspect()).guide.revise).toBeUndefined()
  await expect(preview(resize)).rejects.toThrow('no refreshable')
})
it('keeps a deleted reference broken even if the name and paint are reused',async()=>{
  await commit(fixture())
  getDb().prepare('DELETE FROM sketches WHERE ref=?').run('art1')
  mint('art1')
  edit('art1',1,'#ff1100')
  expect((await inspect()).targets[1].status).toBe('missing')
  expect((await call({op:'projection',recipeRef:'art1'})).items).toEqual([])
  await expect(preview(resize)).rejects.toThrow('Missing')
  await commit({detach:true})
})
it('rolls back the source and first panel if the last write fails',async()=>{
  const setup=fixture()
  setup.targets[0].mode='linked'
  await commit(setup)
  getDb().exec("CREATE TRIGGER fail_last BEFORE UPDATE ON sketches WHEN OLD.ref='art1' BEGIN SELECT RAISE(ABORT,'test interruption'); END")
  await expect(commit(resize)).rejects.toThrow('test interruption')
  expect(paint('art0')).toBe('#ff1100')
  expect((await inspect()).revision).toBe(1)
  expect((await inspect()).targets.every(t=>t.status==='unchanged')).toBe(true)
})
it('requires explicit semantics, exact bindings, distinct targets and a single owner',async()=>{
  const bad=fixture()
  bad.targets[0].block=0
  await expect(preview(bad)).rejects.toThrow('painted block')
  const duplicate=fixture()
  duplicate.targets[0].recipeRef='art1'
  await expect(preview(duplicate)).rejects.toThrow('distinct')
  const numeric=fixture()
  numeric.source.observe=['n']
  await expect(preview(numeric)).rejects.toThrow('boolean')
  await commit(fixture())
  await expect(preview({basis:'now',initial:{limit:3}})).rejects.toThrow('fromStart')
  await expect(preview({basis:'fromStart',initial:{unseen:1}})).rejects.toThrow('names and types')
  await expect(call({op:'previewProjection',id:'other',change:fixture()})).rejects.toThrow('owns')
})
it('keeps the local operator and workshop boundaries',async()=>{
  await expect(call({op:'projection'},{userRole:'viewer'})).rejects.toThrow('local operator')
  await expect(runWithScope({spaceId:'delegated'},inspect)).rejects.toThrow('local operator')
  getDb().prepare('UPDATE sketches SET workshop_space_id=? WHERE ref=?').run('private','art0')
  await expect(preview(fixture())).rejects.toThrow('local greybox')
})
