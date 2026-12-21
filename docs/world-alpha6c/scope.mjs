// Explicit write permissions, independent of the image. The rectangles are
// measurement windows on the original pose. They never reach a shader.
export const scope={
 facade:{rect:[8,306,243,635],map:'near'},
 paving:{rect:[255,759,560,997],map:'near'},
 supports:{rect:[252,362,443,667],map:'near'},
 gallery:{rect:[446,492,540,664],map:'far'}
}
export function authorize(parts,maps){
 for(const p of parts)if(!Object.hasOwn(scope,p))throw Error('Outside commission: '+p)
 for(const m of maps)if(!['near','far','sky'].includes(m))throw Error('Unknown light: '+m)
 return {parts,maps}
}
export function plan(id,values){
 const all=Object.keys(scope),lights=['near','far','sky']
 if(id==='E'||id==='F'){
  const parts=all.sort((a,b)=>values[b]-values[a]).slice(0,2)
  return authorize(parts,id==='E'?[scope[parts[0]].map]:[scope[parts[0]].map,'sky'])
 }
 if(!['A','B','C','D'].includes(id))throw Error('Unknown treatment')
 return authorize('CD'.includes(id)?all:[],'BD'.includes(id)?lights:[])
}
