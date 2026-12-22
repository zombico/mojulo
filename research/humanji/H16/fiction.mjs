// Policy applies to the whole procedural world, not only named principals.
export const fiction=Object.freeze({
 id:'fiction/1',scope:'all-procedural-worlds',inherited:true,
 notice:'All human inhabitants in Mojulo procedural simulations are fictional. Their identities, circumstances, relationships and appearances are procedurally generated. Any resemblance to an actual person, living or dead, is coincidental and unintended.',
 rawLikeness:'incidental',deliberateRealPersonBasis:false,
 identifiableOutput:'revise-before-reuse'
})
export function verifyFiction(record){
 const declared=record?.fiction
 if(!declared||Object.keys(declared).length!==Object.keys(fiction).length||
 Object.entries(fiction).some(([k,v])=>declared[k]!==v))throw Error('Fiction declaration missing or changed')
 if(!Array.isArray(record.inhabitants)||record.inhabitants.some(x=>!x?.id||x.origin!=='procedural-fiction'||x.realPersonBasis!==false||x.identifiableOutput!==false))throw Error('Fictional provenance required for every inhabitant')
 return true
}
export function seal(data,inhabitants){
 if('fiction' in data||'inhabitants' in data)throw Error('Cannot overwrite an existing declaration')
 const record={fiction,inhabitants,...data}
 verifyFiction(record)
 return record
}
