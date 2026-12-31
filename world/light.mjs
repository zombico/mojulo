// Shared by the World Tree, resident projection, and standalone WebGPU adapters.
// Gems contain data only. No cached image, device object or executable from a save.
export function indexLight(edges){
  const readers=new Map()
  for(const [source,target] of edges){
    if(typeof source!=='string'||typeof target!=='string'||!source||!target)throw Error('Invalid light binding')
    if(!readers.has(source))readers.set(source,new Set())
    readers.get(source).add(target)
  }
  return readers
}

// Ordered, duplicate-free invalidation, not evaluation. Even feedback terminates.
// The world gate index is bipartite. Gate names cannot become input facts.
export function propagateLight(readers,inputs,transitive=true){
  const visited=new Set(inputs),targets=new Set()
  let deliveries=0
  for(const key of visited){
    for(const target of readers.get(key)??[]){
      deliveries++
      targets.add(target)
      if(transitive)visited.add(target)
    }
  }
  return {targets,deliveries}
}

export function compileLight(identity,dependencies){
  if(typeof identity!=='string'||!identity)throw Error('Missing light identity')
  const edges=Object.entries(dependencies).flatMap(([key,list])=>{
    if(!Array.isArray(list))throw Error('Invalid light dependencies')
    return [...new Set(list)].map(target=>[key,target])
  })
  indexLight(edges)
  return {format:'mojulo.light/1',identity,edges}
}

export function bindLight(gem){
  if(gem?.format!=='mojulo.light/1'||typeof gem.identity!=='string'||!gem.identity)throw Error('Unsupported light gem')
  const readers=indexLight(gem.edges)
  const sources=indexLight(gem.edges.map(([a,b])=>[b,a]))
  function route(inputs){
    const keys=[...new Set(inputs)]
    if(keys.some(k=>!readers.has(k)))return {keys,jobs:['safe rebuild'],full:true}
    const {targets}=propagateLight(readers,keys)
    return {keys,jobs:[...new Set([...keys,...targets])],full:targets.has('layout')}
  }
  return {identity:gem.identity,route,causes:key=>[...propagateLight(sources,[key]).targets]}
}

// A proof for the particular authored shaders in the transfer study. This is
// intentionally not a parser for arbitrary WGSL or an automatic driver profile.
export function clipCandidate(code){
  const hits=[...code.matchAll(/\bif\s+(s\.(?:eye|sky)\.w)\s*<\s*0\.\s*&&\s*([a-z]+\.[yzw]\s*(?:<=|<|>)\s*-?\.\d+)\s*\{\s*(discard;|clip=vec4f\(2\.,2\.,2\.,1\.\);)\s*\}/g)]
  if(hits.length!==1||code.includes('/*')||code.split('\n').some(line=>line.split('//').slice(1).join('').includes(hits[0][0])))
    return {source:code,fast:null,reason:'No unique supported clip'}
  const m=hits[0],fast=code.slice(0,m.index)+code.slice(m.index+m[0].length)
  if(fast.slice(0,m.index)+m[0]+fast.slice(m.index)!==code)throw Error('Source restoration failed')
  return {source:code,fast,block:m[0],uniform:m[1],offset:m.index,restored:true}
}
export function permitClip(available,fact){
  return available===true&&Number.isFinite(fact)&&fact>=0
}
// Lossless is the default. A successful calibration belongs to this binding only.
export function qualifyLight(binding,checks){
  if(typeof binding!=='string'||!binding||!Array.isArray(checks)||!checks.length)return false
  return checks.every(c=>c?.binding===binding&&c.pixels>0&&Number.isSafeInteger(c.pixels)&&
    c.mismatches===0&&c.repeatMismatches===0&&c.recordsEqual===true&&
    Number.isFinite(c.referenceMs)&&Number.isFinite(c.candidateMs)&&c.candidateMs>0&&c.candidateMs<c.referenceMs)
}

// Freeze per-primitive decisions at import. Optional variants are candidates,
// never proof of equivalence. Unknown material modes retain the complete rule.
export function materialLight(identity,primitives){
  const graph={camera:['display']},solid=[]
  primitives.forEach(({material,alpha},i)=>{
    if(!Number.isSafeInteger(material))throw Error('Invalid material slot')
    const part='draw/'+i
    ;(graph['material/'+material]??=[]).push(part)
    graph[part]=['display']
    solid.push(alpha==='OPAQUE')
  })
  return {gem:compileLight(identity,graph),solid}
}

export function residentGem(region,digest,scope=''){
  return compileLight(JSON.stringify(['resident/1',region,digest,scope]),{
    recipe:['layout'],layout:['form','light'],assist:['form'],sun:['light'],
    form:['shadows'],shadows:['reconstruction'],light:['reconstruction'],
    reconstruction:['display'],camera:['display']
  })
}

export function residentGems(definition){
  return Object.entries(definition.recipes??{}).flatMap(([region,row])=>
    row.kind==='greybox'?[residentGem(region,row.digest)]:[])
}
