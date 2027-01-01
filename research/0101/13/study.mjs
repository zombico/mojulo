import {readFileSync} from 'node:fs'
import {instrument} from './witness.mjs'
export const games=['mill','stealth','racing','farming','tactics','rhythm','story']
export function source(name){
  const load=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)))
  if(name==='mill')return load('../12/mill.json').play
  return load('../12-rails/'+name+'.json').calls.filter(c=>c.endings).at(-1).args.play
}

// Find every inclusion-minimal set by shrinking a winning set, then
// excluding each member in turn. Any other minimum omits at least one.
function sufficient(items,test){
  const found=new Map(),cache=new Map(),visited=new Set()
  function check(set){
    const key=JSON.stringify(set)
    if(!cache.has(key))cache.set(key,test(set))
    return cache.get(key)
  }
  function visit(set){
    const key=JSON.stringify(set)
    if(visited.has(key))return
    visited.add(key)
    if(!check(set))return
    let small=set
    for(const k of set){
      const fewer=small.filter(item=>item!==k)
      if(check(fewer))small=fewer
    }
    found.set(JSON.stringify(small),{set:small,tapes:check(small)})
    for(const k of small)visit(set.filter(item=>item!==k))
  }
  if(check([]))return [{set:[],tapes:check([])}]
  visit(items)
  return [...found.values()].sort((a,b)=>a.set.length-b.set.length)
}

export function study(play){
  const {rules:{see,actions}}=play
  const {solve,metrics}=instrument(play)
  const fixed=solve({mode:'fixed',fields:[]})
  const cues=mode=>sufficient(see,fields=>solve({mode,fields}))
  const opening=fixed?[]:cues('opening'),current=fixed?[]:cues(1),history=fixed?[]:cues('history')
  const blindControls=fixed?sufficient([...actions],keys=>solve({mode:'fixed',fields:[],keys:keys.join('')})):[]
  const controls=sufficient([...actions],keys=>solve({keys:keys.join('')}))
  if(!controls.length)throw Error('No guaranteed win with the declared observations')
  const mandatoryFields=fixed?[]:see.filter(k=>history.every(r=>r.set.includes(k)))
  const mandatoryKeys=[...actions].filter(k=>controls.every(r=>r.set.includes(k))).join('')
  // Minimum controls and minimum perception are separate experiments.
  // Intersect them, since a shortcut may spend an otherwise optional key.
  for(const kit of controls){
    const keys=kit.set.join('')
    if(keys===actions)continue
    kit.current=sufficient(see,fields=>solve({mode:1,fields,keys}))
    kit.history=sufficient(see,fields=>solve({fields,keys}))
  }
  return {starts:Object.keys(play.locations).length,fixed,...(!fixed && {opening,current,history}),
    blindControls,controls,mandatoryFields,mandatoryKeys,cost:metrics()}
}
