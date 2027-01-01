import {inheritConcept,simulateConcept} from '../../../control/lib/world/concept.js'
import {budget} from './recover.mjs'

// Goal-directed assembly. Each writer supplies one fact. Dependency order
// also defines the instructions shipped in each target. No genre argument.
export const offers=[
  ['act','soul',[]],['beat','time',['act']],
  ['lit','space',['beat']],['stride','power',['act']],['exposed','mind',['lit','stride'],'signal'],
  ['passage','power',['stride'],'progress'],['crossing','reality',['passage','exposed']],
  ['chamber','space',['act']],['torch','power',['chamber']],['firing','mind',['torch'],'signal'],
  ['glaze','power',['torch'],'progress'],['glass','reality',['glaze','firing','overheat']],['overheat','power',['chamber'],'hazard'],
  ['hue','reality',['chamber']],['portrait','reality',[]],
  ['finish','reality',['beat']],
  ['warning','reality',['rupture']],['result','power',['progress','rupture','beat','hazard']]
]
export function gather(wants,catalogue=offers){
  const rows=new Map(),chosen=new Map(),pending=new Set()
  for(const [key,facet,reads,role] of catalogue){
    if(rows.has(key))throw Error('Ambiguous '+key)
    rows.set(key,{key,facet,reads,...(role?{role}:{})})
  }
  function pull(key){
    if(chosen.has(key))return
    if(pending.has(key))throw Error('Cycle at '+key)
    const row=rows.get(key)
    if(!row)throw Error('Missing '+key)
    pending.add(key)
    row.reads.forEach(pull)
    pending.delete(key)
    chosen.set(key,row)
  }
  wants.forEach(pull)
  return [...chosen.values()]
}
// Bind only the requested outcome. Its producer declares which signal
// matters. Introducing a second signal requires an explicit resolution.
// Adapter for one verified 3.3 resonance. Other combinations remain gaps.
export function faculty(studies){
  const matches=studies.filter(r=>r.of.includes('mind')&&r.of.includes('power')&&
    r.when.some(x=>x.startsWith('mind.perception='))&&r.when.includes('power.mechanics=unseen'))
  if(matches.length!==1)throw Error('Need a verified perception terminal')
  return {study:matches[0],provides:[['episodes','mind',['signal','beat']],['rupture','power',['episodes']]]}
}
export function assemble(want,binding,catalogue=offers){
  const core=gather([want],catalogue)
  const resolve=(role,optional=false)=>{
    const found=core.filter(r=>r.role===role)
    if(!found.length&&optional)return []
    if(found.length!==1)throw Error('Unresolved '+role)
    return [found[0].key]
  }
  return gather([want,'warning','result'],[...catalogue,...binding.provides,
    ['signal','mind',resolve('signal')],['progress','power',resolve('progress')],
    ['hazard','power',resolve('hazard',true)]])
}

export function seedOf(rule){
  if(!/^gap[1-5]$/.test(rule.kind)||!Number.isInteger(rule.limit)||rule.limit<2||rule.limit>5)
    throw Error('No validated binding for this law')
  const gap=Number(rule.kind.slice(3)),limit=rule.limit
  const add=['if',['and','signal',['>=','quiet',gap]],1,0]
  const count=['+','count',add]
  // 4.0 dependency inheritance removes source-only state.
  return inheritConcept({at:0,observe:['count','broken'],stepUnit:'one decision',
    assumptions:['One binary stimulus per beat. Stop at failure. No hidden second source.'],
    units:{quiet:'beats',count:'episodes',trailMetres:'metres'},
    model:{initial:{signal:false,count:0,quiet:gap,broken:false,trailMetres:6},
      next:{count,quiet:['if','signal',0,['min',gap,['+','quiet',1]]],broken:['>=',count,limit]},
      steps:budget,every:1}})
}
// Bake the reachable states by executing the inherited concept. The page
// needs only the small table. State numbers have no game-specific meaning.
export function bake(seed){
  const {initial,next}=seed.resume.model
  const nodes=[],ids=new Map()
  function put(s){
    const key=[s.count,s.quiet,s.broken].join('/')
    if(!ids.has(key)){
      ids.set(key,nodes.length)
      nodes.push({count:s.count,quiet:s.quiet,broken:s.broken})
    }
    return ids.get(key)
  }
  put(initial)
  for(const s of nodes){
    if(nodes.length>64)throw Error('State ceiling')
    if(!s.broken)s.to=[false,true].map(signal=>put(simulateConcept({
      initial:{count:s.count,quiet:s.quiet,broken:s.broken,signal},next,steps:1
    }).trace[1].state))
  }
  return nodes
}
