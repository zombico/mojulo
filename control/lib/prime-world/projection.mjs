// A reviewed mapping from one boolean observation to an existing painted block.
// The source clock belongs to the projection. No resident or renderer runs here.
import {getDb} from '../db/index.js'
import {SketchRepository} from '../db/repositories/sketches.js'
import {inheritConcept} from '../world/concept.js'
import {digest} from './inherit.mjs'
import {libraryRevision} from './revision.mjs'

const guide = {
  inspect:'Use projection with recipeRef to find the sources of a sketch, or with id for the source, original input, bindings and status. No world ref or game tick.',
  create:'previewProjection with a new lowercase id and change {source,targets}. The source is {model,at,observe,stepUnit,units,assumptions} as in inheritConcept. Observe one boolean at an exact step. Supply 1–8 separate local greyboxes.',
  target:'Each target is {recipeRef,block,mode,whenTrue,whenFalse}. Use a one-based painted block number, mode "snapshot" or "linked" and two #RRGGBB colours. Snapshots are painted once.',
  revise:'previewProjection with id and change {basis:"fromStart",initial:{variable:value}}. Replay from the beginning. Only linked targets are eligible. A changed panel needs manual review. To release all links without repainting use change {detach:true}.',
  commit:'Review the source and targets. On approval use applyProjection with the identical id and change, plus the preview revision and digest. Reopen via projection. Inspect export_model with observe:true for each requested view.'
}
const need = (test,message)=>{if(!test)throw Error(message)}
const record = v=>v && typeof v==='object' && !Array.isArray(v)
function fields(v,keys){
  need(record(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k)),
    'Expected fields '+keys.join(', '))
}
function observation(source){
  const {resume,reads}=inheritConcept(source)
  const [name]=resume.observe, value=resume.model.initial[name]
  need(resume.observe.length===1 && typeof value==='boolean','Observe one boolean for paint.')
  return {at:resume.at,name,value,reads}
}
function local(ref){
  const row=getDb().prepare('SELECT id FROM sketches WHERE ref=? AND workshop_space_id IS NULL').get(ref)
  return row && SketchRepository.getByRef(ref)
}
function panel(row,block){
  const m=row?.manifest
  if(m?.kind!=='greybox'||!Array.isArray(m.blocks)||!Number.isInteger(block)||block<1)return
  const part=m.blocks[block-1]
  if(!record(part)||typeof part.paint!=='string'||!/^#[a-f\d]{6}$/i.test(part.paint))return
  return part
}
function bind(target){
  fields(target,['recipeRef','block','mode','whenTrue','whenFalse'])
  const {recipeRef,block,mode,whenTrue,whenFalse}=target
  need(typeof recipeRef==='string' && /^[a-zA-Z0-9_.:-]{1,128}$/.test(recipeRef),'Choose a library sketch ref.')
  need(['snapshot','linked'].includes(mode),'Choose linked or snapshot.')
  need([whenTrue,whenFalse].every(v=>typeof v==='string'&&/^#[a-f\d]{6}$/i.test(v)),'Use #RRGGBB paints.')
  const part=panel(local(recipeRef),block)
  need(part,'Choose an existing painted block in a local greybox.')
  return {...target,expected:digest(part)}
}
function load(db,id){
  const row=db.prepare('SELECT * FROM concept_projections WHERE id=?').get(id)
  if(!row)return
  const targets=db.prepare('SELECT * FROM concept_targets WHERE projection=? ORDER BY original_ref').all(id)
    .map(t=>({...JSON.parse(t.binding_json),missing:t.recipe_ref===null}))
  return {revision:row.revision,source:JSON.parse(row.source_json),original:JSON.parse(row.original_json),targets}
}
function status(t){
  const part=!t.missing && panel(local(t.recipeRef),t.block)
  return !part?'missing':digest(part)!==t.expected?'edited':'unchanged'
}
function revised(source,change){
  fields(change,['basis','initial'])
  need(change.basis==='fromStart','Specify fromStart. Continuing an elapsed shift has different semantics.')
  need(record(change.initial)&&Object.keys(change.initial).length,'Supply changed initial values.')
  const next=structuredClone(source)
  for(const [name,value] of Object.entries(change.initial)){
    const initial=next.model.initial
    need(Object.hasOwn(initial,name)&&typeof initial[name]===typeof value,'Keep existing input names and types.')
    initial[name]=value
  }
  need(digest(source)!==digest(next),'No input changed.')
  return next
}

function review(db,{id,change},saved){
  const revision=saved?.revision??0
  const detach=change?.detach===true
  let source,targets
  if(!saved){
    fields(change,['source','targets'])
    source=change.source
    need(Array.isArray(change.targets)&&change.targets.length>=1&&change.targets.length<=8,'Choose 1–8 targets.')
    targets=change.targets.map(bind)
    need(new Set(targets.map(t=>t.recipeRef)).size===targets.length,'Use distinct sketches.')
  }else{
    targets=saved.targets.filter(t=>t.mode==='linked')
    need(targets.length,'Snapshots have no refreshable links.')
    if(detach)fields(change,['detach'])
    source=detach?saved.source:revised(saved.source,change)
  }
  const observed=observation(source)
  const writes=[],reviewed=[]
  for(const t of targets){
    const {recipeRef,block,mode}=t
    if(detach){
      reviewed.push({recipeRef,block,mode:'snapshot',action:'release'})
      continue
    }
    if(!saved)need(!db.prepare('SELECT 1 FROM concept_targets WHERE recipe_ref=? AND linked=1').get(recipeRef),
      'A different projection owns this sketch.')
    const row=!t.missing && local(recipeRef)
    const part=panel(row,block)
    need(part && digest(part)===t.expected,'Missing or edited target. Inspect the sketch or detach before continuing.')
    const before=part.paint, after=observed.value?t.whenTrue:t.whenFalse
    reviewed.push({recipeRef,block,mode,before,after,action:before===after?'keep':'paint',head:libraryRevision(row)})
    if(before!==after){
      part.paint=after
      writes.push(row)
    }
    t.expected=digest(part)
    // The source can advance while a deliberate snapshot stays on an older observation.
    t.evaluated={revision:revision+1,value:observed.value}
  }
  const plan={id,revision,source,observed,targets:reviewed}
  return {plan:{...plan,digest:digest(['projection-1',plan,change])},writes,targets,detach}
}

export function projectConcept(input){
  const {op,id,recipeRef}=input
  const db=getDb()
  if(op==='projection'&&recipeRef!==undefined){
    need(id===undefined && typeof recipeRef==='string' && recipeRef.length<=128,'Choose one sketch ref or one projection id.')
    const items=db.prepare(`SELECT p.id,p.revision,t.linked,t.binding_json
      FROM concept_targets t JOIN concept_projections p ON p.id=t.projection
      JOIN sketches s ON s.ref=t.recipe_ref
      WHERE s.workshop_space_id IS NULL AND t.recipe_ref=? ORDER BY p.id`).all(recipeRef)
    return {recipeRef,items:items.map(({id,revision,linked,binding_json})=>({
      id,revision,mode:linked?'linked':'snapshot',evaluated:JSON.parse(binding_json).evaluated
    }))}
  }
  if(op==='projection'&&id===undefined)
    return {guide,items:db.prepare('SELECT id,revision FROM concept_projections ORDER BY id').all()}
  need(typeof id==='string'&&/^[a-z][a-z0-9-]{0,39}$/.test(id),'Choose a lowercase projection id.')
  const commit=op==='applyProjection'
  const transaction=db.transaction(()=>{
    const saved=load(db,id)
    if(op==='projection'){
      need(saved,'Unknown projection.')
      // Let a successor review the edit contract while checking the source.
      // The index is only needed when the caller lacks a source id.
      const next=saved.targets.some(t=>t.mode==='linked')
        ? {revise:guide.revise,commit:guide.commit}
        : {inspect:'All targets are snapshots. There is no link to refresh.'}
      return {id,...saved,guide:next,observed:observation(saved.source),
        targets:saved.targets.map(t=>({...t,status:status(t)}))}
    }
    if(commit)need(input.revision===(saved?.revision??0),'Stale source revision. Preview again.')
    const {plan,writes,targets,detach}=review(db,input,saved)
    if(!commit)return plan
    need(input.digest===plan.digest,'Stale projection. Preview again.')
    const json=JSON.stringify(plan.source)
    if(!saved){
      db.prepare('INSERT INTO concept_projections(id,revision,original_json,source_json) VALUES (?,1,?,?)').run(id,json,json)
      const add=db.prepare('INSERT INTO concept_targets(projection,original_ref,recipe_ref,binding_json,linked) VALUES (?,?,?,?,?)')
      for(const t of targets)add.run(id,t.recipeRef,t.recipeRef,JSON.stringify(t),Number(t.mode==='linked'))
    }else{
      db.prepare('UPDATE concept_projections SET revision=revision+1,source_json=? WHERE id=?').run(json,id)
      const update=db.prepare('UPDATE concept_targets SET binding_json=?,linked=? WHERE projection=? AND original_ref=?')
      for(const t of targets){
        if(detach)t.mode='snapshot'
        update.run(JSON.stringify(t),Number(!detach),id,t.recipeRef)
      }
    }
    for(const {ref,manifest} of writes)need(SketchRepository.update({ref,manifest}),'Target disappeared.')
    return {id,revision:plan.revision+1,observed:plan.observed,targets:plan.targets,painted:writes.map(r=>r.ref)}
  })
  // Read the current source and sketch heads again under the same write lock.
  return commit?transaction.immediate():transaction()
}
