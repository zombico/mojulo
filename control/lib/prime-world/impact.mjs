// A question about one current binding. Never send a speculative digest to refresh.
// Derive candidates from the installed observer, then compile the exact edit even
// when the neighbouring values sampled by the observer had no effect.
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {loadRuntime} from './runtime.mjs'
import {inherit} from './inherit.mjs'
import {manual,outputs} from './manual.mjs'

function modeOf(q){
  if(q && typeof q==='object' && !Array.isArray(q)){
    const keys=Object.keys(q).sort().join(',')
    if(Object.keys(q).some(k=>!['path','value','effect','offset'].includes(k)))throw Error('Unexpected change field.')
    if(!Object.keys(q).length)return 'list'
    if((keys==='effect'||keys==='effect,offset')&&typeof q.effect==='string'&&q.effect.length<=160&&q.effect.trim()&&
        Number.isSafeInteger(q.offset??0)&&(q.offset??0)>=0&&q.offset!==null)return 'find'
    if(keys==='path,value'&&typeof q.path==='string'&&q.path.startsWith('/')&&q.path.length<=160&&Number.isFinite(q.value))
      return 'test'
  }
  throw Error('Use change {}, {effect,offset?} or {path,value} with one finite number.')
}

export async function impact(snapshot,row,request,q,planRefresh){
  const mode=modeOf(q)
  const evidence=await manual(row,request)
  const {fields,manual:report}=evidence
  if(!['partial','sampled'].includes(report.status))throw Error('No sampled dependencies. Read the full preview without change.')
  const {applyManifestPatch}=await import('../mcp/tools/manifest-patch.js')
  const {root}=await loadRuntime()
  const api=await import(pathToFileURL(join(root,'world/participation.mjs')).href)
  // Compare like-for-like projections. A real refresh also stamps progress
  // and clocks. Such bookkeeping must not masquerade as an effect of the edit.
  const project=async m=>outputs((await inherit(request,()=>({...row,manifest:m}))).definition,api)
  let before
  async function compare(path,value){
    const {manifest}=applyManifestPatch(row.manifest,[{op:'set',path,value}])
    const {review}=await planRefresh(snapshot,{...row,manifest})
    before??=await project(row.manifest)
    const after=await project(manifest)
    const keys=[...new Set([...Object.keys(before),...Object.keys(after)])]
    return {review,keys,changed:keys.filter(key=>before[key]!==after[key])}
  }
  // Saturated inputs can look inert in a small neighbourhood. Spend at
  // most eight extra probes per reverse lookup. Never promote a refusal.
  const candidates=[...fields]
  const quiet=(evidence.unconfirmed??[]).filter(f=>f.reason==='no measured change')
  let probes=0
  if(mode!=='test')for(const {path,value} of quiet.slice(0,4)){
    const delta=Math.max(2,Math.abs(value))
    for(const sample of [value+delta,value-delta]){
      if(!Number.isFinite(sample))continue
      probes++
      try{
        const {changed}=await compare(path,sample)
        if(changed.length){
          candidates.push({path,value,sample,effects:changed})
          break
        }
      }catch{ /* A refused probe cannot establish an effect. */ }
    }
  }
  const base={ref:request.ref,recipeRef:row.ref,saved:false,coverage:report.status,
    ...(mode!=='test'?{widerProbes:probes}:{}),
    full:'Omit change for the full preview. Recheck the source and world before any write.'}
  if(mode==='list'){
    const effects=new Map()
    for(const f of candidates)for(const key of f.effects)effects.set(key,(effects.get(key)??0)+1)
    return {...base,effects:Object.fromEntries(effects),
      next:'Use change {effect} for candidate paths. Counts reflect samples only.'}
  }
  if(mode==='find'){
    const paths=candidates.filter(f=>f.effects.includes(q.effect))
    const start=q.offset??0
    if(!paths.length||start>=paths.length)throw Error('No sample on this page. Use change {} for available effects.')
    return {...base,effect:q.effect,count:paths.length,paths:paths.slice(start,start+4),
      ...(start+4<paths.length?{nextOffset:start+4}:{}),
      next:'Samples can miss thresholds. Use change {path,value} to test the intended number.'}
  }
  const field=[...fields,...(evidence.unconfirmed??[])].find(f=>f.path===q.path)
  if(!field||field.value===q.value)throw Error('Select a sampled numeric path and a different value.')
  const {review,keys,changed}=await compare(q.path,q.value)
  const {digest,previous,tick,revision,regions,recipeRef,ref,status,...consequences}=review
  return {...base,path:q.path,from:field.value,to:q.value,...(field.unit?{unit:field.unit}:{}),
    changed,unchanged:keys.filter(key=>!changed.includes(key)),consequences,
    basis:'Compared compiled outputs and sampled resident inputs. No action, rendering or studio save validation. After an authorized edit preview again without change.'}
}
