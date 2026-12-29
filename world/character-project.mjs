import {readProject} from '../research/1228e/character/identity/project.mjs'
import {authorCharacter} from './character.mjs'
import {validate} from './checkpoint.mjs'

// Fork just the selected world's resident. Never infer a binding by display name.
export function characterCheckpoint(input,worldRef){
  const project=readProject(input)
  const s=project.worlds.find(w=>w.ref===worldRef)?.checkpoint
  if(!s)throw Error('Select a project world by reference')
  validate(s)
  const role=s.definition.resident
  const binding=project.bindings.find(b=>b.world===worldRef&&b.slot===role)
  if(!binding)throw Error('Project has no character in the resident role')
  const record=project.characters.find(r=>r.ref===binding.ref)
  authorCharacter(s,{op:'bind',role,record})
  return s
}
