// AGGREGATE/1. A branch is a revision-bound view over shared references.
export function aggregate(world,concern,members,relations,checks=[]){
 const refs=[...new Set(members)]
 for(const ref of refs)if(!Object.hasOwn(world.entities,ref))throw Error('unknown member '+ref)
 if(relations.some(([a,via,b])=>!via||!refs.includes(a)||!refs.includes(b)))throw Error('open relation')
 return Object.freeze({revision:world.revision,concern,members:Object.freeze(refs),relations:Object.freeze(relations.map(r=>Object.freeze([...r]))),checks:Object.freeze([...checks])})
}
export function focus(w,b,root){
 if(w.revision!==b.revision||!b.members.includes(root))throw Error('stale or absent focus')
 return {root,value:w.entities[root],adjacent:b.relations.filter(([a,,z])=>root===a||root===z)}
}
export function reconstitute(w,b,{add=[],drop=[],link=[],checks=b.checks}={}){
 return aggregate(w,b.concern,[...b.members.filter(x=>!drop.includes(x)),...add],[...b.relations.filter(([a,,z])=>!drop.includes(a)&&!drop.includes(z)),...link],checks)
}
export function assess(w,b,tests){
 if(w.revision!==b.revision)throw Error('stale revision')
 return Object.fromEntries(b.checks.map(k=>[k,tests[k](w,b)===true]))
}
export function dissolve(b){return null}
