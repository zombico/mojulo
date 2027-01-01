import {editTakes,validateTakes} from './performance.mjs'
import {readCharacter,newCharacter,editCharacter,materializeCharacter} from '../research/1228e/character/identity/character.mjs'
import {poseConfig} from '../research/1228e/character/shared/config.mjs'
import {crossingSample} from '../research/1228e/character/action/observe.mjs'

function fields(value,keys){
  if(!value||Object.keys(value).length!==keys.length||!keys.every(k=>Object.hasOwn(value,k)))
    throw Error('Invalid character fields')
}

export function validateCharacter(s){
  if(!Object.hasOwn(s,'character'))return
  if(Object.values(s.definition.recipes??{}).some(p=>p.performer))
    throw Error('The resident already has a layered stage performer')
  const linked=Object.hasOwn(s.character??{},'hero')
  const takes=Object.hasOwn(s.character??{},'takes')
  fields(s.character,['role','record',...(linked?['hero']:[]),...(takes?['takes']:[])])
  if(linked){
    const hero=s.character.hero
    fields(hero,['ref','name'])
    if(typeof hero.ref!=='string'||!/^[a-zA-Z0-9_.:-]{1,128}$/.test(hero.ref)||
      typeof hero.name!=='string'||!hero.name.trim()||hero.name.length>40||/[\u0000-\u001f]/.test(hero.name))
      throw Error('Invalid character source')
  }
  if(s.character.role!==s.definition.resident)throw Error('Wrong resident role')
  const r=readCharacter(s.character.record)
  if(takes)validateTakes(s.character)
  // Reserve enough history for every remaining turn. Never evict earlier practice.
  const remaining=24-s.tick
  if(r.practice.length+remaining>512||r.revision+remaining>=Number.MAX_SAFE_INTEGER)
    throw Error('Insufficient character history capacity')
}

const edits={rename:['name'],dress:['fit'],tailor:['kit'],lineage:['source'],atelier:['source','slot','style']}
export function authorCharacter(s,change){
  if(s.authorRevision>=Number.MAX_SAFE_INTEGER-1)throw Error('Author revision limit')
  if(change?.op==='approve'||change?.op==='recut'){
    editTakes(s.character,change)
  }else if(change?.op==='hero'){
    fields(change,['op','ref','revision','recipeRef','name'])
    if(!s.character||s.character.record.ref!==change.ref)throw Error('Unknown character')
    if(s.character.hero&&s.character.hero.ref!==change.recipeRef)throw Error('Keep the linked hero')
    s.character.record=editCharacter(s.character.record,change.revision,{op:'rename',name:change.name})
    s.character.hero={ref:change.recipeRef,name:change.name}
  }else if(change?.op==='edit'){
    fields(change,['op','ref','revision','edit'])
    const {ref,revision,edit}=change
    if(!s.character||s.character.record.ref!==ref)throw Error('Unknown character')
    if(!Object.hasOwn(edits,edit?.op))throw Error('Unsupported character edit')
    fields(edit,['op',...edits[edit.op]])
    s.character.record=editCharacter(s.character.record,revision,edit)
  }else{
    if(s.character)throw Error('Resident already bound')
    const create=change?.op==='create'
    if(!create&&change?.op!=='bind')throw Error('Unknown character operation')
    fields(change,create?['op','role','base','ref']:['op','role','record'])
    const index=['sola','iri','brann'].indexOf(change.base)
    if(create&&(index<0||typeof change.ref!=='string'))throw Error('Supply a base and character reference')
    s.character={role:change.role,record:create?newCharacter(index,change.ref):readCharacter(change.record)}
  }
  validateCharacter(s)
  s.authorRevision++
}

// Only a successful world traversal can append a sample. Use the same pair of
// steps as the C controller, without allocating a head mesh or running a viewer.
export function practiceCrossing({record}){
  const {person,art}=materializeCharacter(record)
  const config=poseConfig(person,{clip:'pair15',art:art||{},fast:true,balance:1,repair:true})
  return editCharacter(record,record.revision,{op:'practice',sample:crossingSample(config)})
}
