import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {load,stamp,revision,commission} from './geo.mjs'
import {options,apply} from './edits.mjs'
import {questions,survey} from './shape.mjs'
import {geometry,reference} from './reference.mjs'
import {timing,solve,roles} from './wheel.mjs'
import {budget} from '../07/recover.mjs'

const [root,dir]=process.argv.slice(2)
for(const path of ['arena-map/read-geocube','arena-map/map','arena-map/laws','era/programs','era/geocube','era/stage']){
  const file='lib/graph/'+path+'.js'
  assert.deepEqual(readFileSync(join(root,file)),execFileSync('git',['show',revision+':control/'+file]))
}
const api=await load(root),base=survey(api),source=stamp(api.source)
const result={revision,commission,source,style:api.style,budget,roles,calls:[]}
assert.equal(readdirSync(dir).length,12)
const all=[...options(base,4)]
assert.equal(new Set(all.map(p=>stamp(apply(base.stage,p)))).size,all.length)
const names=Object.keys(questions)
const read=file=>readFileSync(join(dir,file),'utf8')
const answers=names.map((name,i)=>{
  assert.equal(read((i+1)+'.request'),name)
  const a=JSON.parse(read((i+1)+'.json'))
  assert.deepEqual([a.name,a.q,a.revision,a.source,a.style],[name,questions[name],revision,source,api.style])
  return a
})
const failures=site=>api.checks(site).filter(l=>!l.ok).map(l=>l.id)
const original=failures(base)
const archive=stage=>stage.links.filter(l=>[l.from,l.to].includes('chamber-2'))
const trials=answers.map(()=>({considered:0,protected:0,law:0,reached:0,won:0,winners:[]}))
const sweep=Array.from({length:6},(_,phase)=>({phase,exposed:0,pickup:0,win:0}))
let maxPhases=0
for(const patch of all){
  const stage=apply(base.stage,patch)
  const locked=stamp(archive(stage))!==stamp(archive(base.stage))
  const native=locked?null:api.read(stage,3)
  const lost=!locked&&failures(native).some(id=>!original.includes(id))
  let full=null
  for(const [i,{q,best}] of answers.entries()){
    if(patch.cost>q.cost)continue
    const a=trials[i]
    a.considered++
    if(locked){a.protected++;continue}
    if(lost){a.law++;continue}
    if(q.full&&!full){
      full=api.read(stage,1,true)
      geometry(full)
      let wins=0
      for(const sample of sweep){
        const test=reference(full,sample.phase)
        if(test.exposedAtStart)sample.exposed++
        if(test.reached!=null)sample.pickup++
        if(test.ticks!=null){sample.win++;wins++}
      }
      maxPhases=Math.max(maxPhases,wins)
    }
    const site=q.full?full:q.cell===3?native:api.read(stage,1)
    const selected=best?.stage===stamp(stage)
    const r=reference(site,q.phase,0,selected?best.route:null)
    if(r.reached!==null)a.reached++
    if(r.ticks===null)continue
    a.won++
    a.winners.push({patch,ticks:r.ticks,pickup:r.pickup})
  }
}
for(const [i,{name,q,best,counts}] of answers.entries()){
  const {winners,...stats}=trials[i]
  const {cut,played,...reported}=counts
  assert.deepEqual(stats,reported)
  assert.equal(cut+played,stats.considered-stats.protected-stats.law)
  const [first]=winners.sort((a,b)=>a.patch.cost-b.patch.cost||a.patch.area-b.patch.area||
    (a.patch.travel||0)-(b.patch.travel||0)||a.ticks-b.ticks)
  if(!first)assert.equal(best,null)
  else{
    assert.deepEqual(first.patch,best.patch)
    assert.equal(best.stage,stamp(apply(base.stage,best.patch)))
    assert.equal(first.ticks,best.ticks)
    assert.equal(best.turns,Math.ceil(first.ticks*q.cell/3))
    assert(first.pickup)
  }
  result.calls.push({name,q,counts,minimum:first?{...first,stage:best.stage}:null})
}

const snapped=answers[2].best,chosen=answers[4].best
const stage=JSON.parse(JSON.stringify(apply(api.source,chosen.patch)))
assert.equal(stamp(stage),chosen.stage)
assert.deepEqual(stage.rooms.slice(0,-1),api.source.rooms)
assert.deepEqual(archive(stage),archive(api.source))
const site=api.read(stage,1,true)
const clock=timing(site,{phase:3})
const ref=reference(site,3,0,chosen.route)
const wrong=api.read(apply(api.source,snapped.patch),1,true)
const timingWrong=timing(wrong,{phase:3})
const firstSeen=snapped.route.findIndex((id,t)=>timingWrong.seen(t,id))
assert(firstSeen>0)
assert.equal(reference(wrong,3).ticks,null)
const dropSlide={...chosen.patch}
delete dropSlide.slide
const centre=structuredClone(chosen.patch)
for(const l of centre.links)delete l.along
const ablate=p=>reference(api.read(apply(api.source,p),1,true),3)
const variants={unchanged:ablate(all[0]),noSlide:ablate(dropSlide),centred:ablate(centre)}
assert.equal(variants.unchanged.reached,null)
assert.equal(variants.noSlide.ticks,null)
assert.equal(variants.centred.ticks,null)
assert.equal(answers[4].counts.won,sweep[3].win)
assert.equal(answers[5].counts.won,sweep[0].win)
const phases=Array.from({length:6},(_,phase)=>Array.from({length:4},(_,keeper)=>{
  const x=reference(site,phase,keeper)
  const y=solve(site,{phase,keeper})
  assert.equal(y.ticks??null,x.ticks)
  assert.equal(y.reached??null,x.reached)
  return x.exposedAtStart?"exposed":x.ticks??(x.reached?'pickup':null)
}))
const moves=chosen.route.slice(1).map((id,i)=>{
  const [x,y]=site.index.at.get(id),[a,b]=site.index.at.get(chosen.route[i])
  return ({0:'.',1:'E','-1':'W',10:'N','-10':'S'})[(x-a)+10*(y-b)]
}).join('')
assert.equal(moves.length,chosen.ticks)
result.audit={originalFailures:original,afterFailures:failures(api.read(stage,3)),
  firstExposed:{tick:firstSeen,courier:snapped.route[firstSeen],guard:timingWrong.guard(firstSeen)},
  openings:site.plan.links,ref,moves,variants,phases,sweep,maxPhases}
assert(clock.covered)
assert.equal(stamp(api.source),source)
console.log(JSON.stringify(result,null,2))
