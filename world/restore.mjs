import {verified} from './recipe-node.mjs'
import {saveUpkeep,saveLandscape,saveMotion,saveWork,saveBody,saveEvidence,saveClocks} from './store.mjs'
import {DatabaseSync} from 'node:sqlite'
import {existsSync,mkdirSync,mkdtempSync,renameSync,rmSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {isDeepStrictEqual} from 'node:util'
import {createWorld,openWorld} from './index.mjs'
import {bridge,checkpoint} from './host.mjs'
import {validate,readCheckpoint} from './checkpoint.mjs'
import {riverKey,rules,names,change} from './river-rules.mjs'
import {openSessionMemory} from '../control/lib/world/session-memory.js'
import {machine} from '../docs/pcb-04/engine.mjs'

function withDB(path,fn){
  const db=new DatabaseSync(path)
  try{return fn(db)}finally{db.close()}
}

// Check that some legal sequence of this length can yield the public desk.
// Keep only the returned evidence window, never manufacture an event history.
function checkDesk(target){
  const initial={rev:0,keeper:'E',water:'E',pending:null,accounts:{Bea:null,Ren:null}}
  let states=[initial]
  for(let rev=0;rev<target.rev;rev++){
    const next=new Map()
    for(const {accounts,...desk} of states){
      const other=x=>x==='E'?'W':'E'
      const commands=[{op:'turn',to:other(desk.water)},desk.pending?
        {op:'accept',by:desk.pending}:{op:'offer',to:other(desk.keeper)},
        ...names.flatMap(who=>[true,false].map(value=>({op:'report',who,value})))]
      for(const cmd of commands){
        const {keeper,water,pending}=change({...desk,linked:true,flowSince:0,request:'W'},{...cmd,rev})
        const reports=cmd.op==='turn'?initial.accounts:cmd.op==='report'?
          {...accounts,[cmd.who]:cmd.value}:accounts
        const state={rev:rev+1,keeper,water,pending,accounts:reports}
        next.set(JSON.stringify(state),state)
      }
    }
    states=[...next.values()]
  }
  if(!states.some(s=>isDeepStrictEqual(s,target)))throw Error('Invalid RIVER checkpoint')
}
function restoreDesk(db,{accounts,...state}){
  const desk={...state,request:'W',linked:true,flowSince:state.rev}
  const {trace}=machine(rules)({...desk,...accounts})
  const event=(key,answer)=>({key,answer,kind:'match',source:'checkpoint',detail:'Imported public snapshot'})
  openSessionMemory(db).record([
    event(riverKey('publication',0),JSON.stringify({desk,trace})),
    ...names.filter(n=>accounts[n]!==null).map(n=>event(riverKey(n,desk.flowSince),accounts[n]))
  ])
}
function hydrate(root,data){
  createWorld(root,data.definition)
  const {who,at,tick,authorRevision,learned,walk,guidedSteps,bell,desk}=data
  withDB(join(root,'delta.sqlite'),db=>{
    if(data.upkeep)saveUpkeep(db,data.upkeep)
    if(data.land)saveLandscape(db,data.land)
    if(data.motion)saveMotion(db,data.motion)
    if(data.work)saveWork(db,data.work)
    if(data.physical)saveBody(db,data.physical)
    if(data.memory)saveEvidence(db,data.memory)
    if(data.clocks)saveClocks(db,data.clocks)
    const {b,r}=db.prepare('SELECT b,r FROM resident').get()
    db.prepare('UPDATE resident SET tick=?,at=?').run(tick,at)
    db.prepare('UPDATE constitution SET learned=?').run(JSON.stringify(learned))
    db.exec('CREATE TABLE author_revision (revision INTEGER NOT NULL) STRICT')
    db.prepare('INSERT INTO author_revision VALUES (?)').run(authorRevision)
    // v1 records an aggregate, not which individual crossings were guided.
    db.exec('CREATE TABLE imported_guidance (runs INTEGER NOT NULL) STRICT')
    db.prepare('INSERT INTO imported_guidance VALUES (?)').run(guidedSteps)
    const step=db.prepare('INSERT INTO crossing VALUES (?,?,0)')
    walk.slice(1).forEach((to,i)=>step.run(i+1,to))
    if(desk)withDB(join(root,r,'river.sqlite'),db=>restoreDesk(db,desk))
    if(bell){
      const dir=join(root,b)
      withDB(join(dir,'bellwater.db'),regional=>{
        regional.prepare("UPDATE world SET data=json_set(data,'$.instance',?) WHERE singleton=1").run(who)
      })
      if(bell.reviews)bridge(dir,{op:'review'})
    }
  })
  if(!isDeepStrictEqual(checkpoint(root),data))throw Error('Inconsistent world checkpoint')
  openWorld(root)
}

export function importWorld(directory,input){
  const dest=resolve(directory)
  if(existsSync(dest))throw Error('Already initialized or reserved. Choose a new save name.')
  const data=typeof input==='string'?readCheckpoint(input):structuredClone(input)
  validate(data)
  if(data.definition.shrine)verified(data.definition)
  if(data.desk)checkDesk(data.desk)
  mkdirSync(dirname(dest),{recursive:true})
  const stage=mkdtempSync(join(dirname(dest),'.return-'))
  try{
    hydrate(stage,data)
    if(existsSync(dest))throw Error('Already initialized or reserved. Choose a new save name.')
    renameSync(stage,dest)
  }catch(error){
    rmSync(stage,{force:true,recursive:true})
    throw error
  }
  return openWorld(dest)
}
