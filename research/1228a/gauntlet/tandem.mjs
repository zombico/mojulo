import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createWorld,templateWorld} from '../../../world/index.mjs'
import {checkpoint} from '../../../world/host.mjs'
import {importWorld} from '../../../world/restore.mjs'
import {isDeepStrictEqual as same} from 'node:util'

export const liftBrief={
 ask:'Make the load require a partner, and let trust decide whether the work can be completed.',
 vary:'Ren’s initial trust in Iva, from -1 to 0',want:['unfinished','joint'],
 keep:'Same body, total load, off-watch duty and seven units of initial work gas within each pair.',
 open:['What caused the distrust?','What should the two workers look like?']
}
export const loads=[30,80,101].map(kg=>({template:'tandem',kg,gas:7}))
export function liftSeed(seed,trust=0,extras={}){
 const d=templateWorld(seed.template)
 d.cosmos.freight.Cedar.kg=seed.kg-d.cosmos.freight.Peg.kg
 d.agency.Ren.gas=seed.gas;d.agency.Ren.trust.Iva=trust
 if(extras.watch)d.time.duties.Watch=['Ren']
 return d
}
// A single trust setting can be measured without running its counterfactual.
export function liftRun(seed,trust,extras={}){
 if(![-1,0].includes(trust))throw Error('Unknown trust setting')
 const dir=mkdtempSync(join(tmpdir(),'1228a-lift-'))
 let invariant=true
 try{
  const d=liftSeed(seed,trust,extras)
  const home=join(dir,'trial')
  const w=createWorld(home,d),wait={op:'wait'}
  while(w.current.tick<6)w.act(wait)
  const heir=importWorld(join(dir,'heir'),checkpoint(home))
  invariant=invariant&&same(w.current,heir.current)
  while(w.current.tick<10){w.act(wait);heir.act(wait)}
  invariant=invariant&&same(w.current,heir.current)
  const log=w.current.context.cosmos.history
  const completion=log.find(e=>e.trade.startsWith('install '))
  const outcome=!completion?'unfinished':completion.site.team?'joint':'solo'
  return {invariant,run:{trust,outcome,installed:completion?.turn??null,actions:log.map(e=>e.trade)}}
 }finally{rmSync(dir,{recursive:true,force:true})}
}
export function lift(seed,extras={}){
 const results=[-1,0].map(trust=>liftRun(seed,trust,extras))
 return {invariant:results.every(r=>r.invariant),runs:results.map(r=>r.run)}
}
