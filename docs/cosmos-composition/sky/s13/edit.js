const original='ochre/04/rack/tier-3/crate-1',replacement='ochre/04/new-crate-01',home=[109.88,5.38,79.5],landing=[111.2,3.412,79.5]
const round=n=>+n.toFixed(8),makeRect=([x,y,z])=>({name:'West bay crate',x:round(x-.35),z:round(z-.35),w:.7,d:.7,area:.49,c:6})
const states=['Intact','Removed','Moved','Replaced','Restored']
function admissible(m,d,walker){
 if(!Array.isArray(d)||d.length!==3||!d.every(Number.isFinite)||d[1]!==3.412)return 'Choose the packing house floor.'
 const r=makeRect(d)
 if(r.x<109.18||r.x+.7>116.82000001||r.z<78.18||r.z+.7>83.82000001)return 'The crate would cross a wall or threshold.'
 for(let b of m.reservations){
 if(r.x+.7>b.x+1e-8&&r.x<b.x+b.w-1e-8&&r.z+.7>b.z+1e-8&&r.z<b.z+b.d-1e-8)return b.name+' is reserved.'}
 if(walker&&Math.hypot(walker[0]-cl(walker[0],r.x,r.x+.7),walker[1]-cl(walker[1],r.z,r.z+.7))<.30)return 'The walker occupies that spot.'
 return ''
}
function scenario(which,position=landing,walker=null){
 if(!states.includes(which))throw Error('Unknown revision')
 const down=['Moved','Replaced'].includes(which),fresh=which==='Replaced'
 const m=physical({panels:which==='Intact'||which==='Restored'?'intact':'removed'})
 if(which==='Restored')m.physicalRevision='ochre/04/cargo-4/removed/restore-original'
 let dest=down?position:home
 if(down){
 let warning=admissible(m,dest,walker);if(warning)throw Error(warning)
 const delta=dest.map((a,i)=>round(a-home[i])),movePoint=q=>q.map((n,i)=>round(n+delta[i]))
 let custom=dest.some((a,i)=>a!==landing[i]),claim=makeRect(dest)
 const side=dest[0]<113?'west':'east'
 claim.name=(side==='west'?'West':'East')+' bay crate'
 m.physicalRevision+='/'+(fresh?'replace':'move')+'-01'+(custom?'/'+dest[0]+'-'+dest[2]:'')
 m.reservations.push(claim)
 for(let p of m.patches)if(p.substrate===original){
 p.origin=movePoint(p.origin);p.corners=p.corners.map(movePoint);p.parentClaim='ochre/04/'+side+'-bay-crate'
 if(fresh){p.id=p.id.replace(original,replacement);p.substrate=replacement;p.stateKey=p.id+'@cargo-4'}
 }}
 const id=fresh?replacement:original
 const top=m.patches.find(p=>p.id===id+'/top')
 const sample=(sheet,u,v)=>sheet.origin.map((n,i)=>round(n+sheet.u[i]*u+sheet.v[i]*v))
 const diff=compareToIntact(m)
 let trace={diff,object:id,keys:m.patches.filter(p=>p.substrate===id).map(p=>p.stateKey),uv:[.55,.37],point:sample(top,.55,.37),
 referenceToken:diff.samples[0]?.value??null,support:down?'floor':'shelf',pose:dest,source:column(m,[109.9,79.54])[0],target:column(m,[position[0],position[2]])[0],
 freeFloor:round(31.8096-8-(down?.49:0)),freeShelf:round(12-(down?11:12)*.49-20*.072**2),passage:12,
 detached:diff.dormant.length}
 return {which,model:m,trace}
}
// Read identity by comparing exported addresses, without consulting the selected UI case.
let originIndex
function compareToIntact(m){
 if(!originIndex){
  const seed=physical(),marked=seed.patches.find(p=>p.id===original+'/top')
  originIndex={byKey:new Map(seed.patches.map(p=>[p.stateKey,p])),samples:new Map([[marked.stateKey,{uv:[.55,.37],value:'A17'}]])}
 }
 const current=new Map(m.patches.map(p=>[p.stateKey,p])),before=originIndex.byKey
 if(current.size!==m.patches.length)throw Error('Duplicate state keys')
 const dormant=[],retired=[],created=[],translated=[],samples=[]
 let unchanged=0
 for(let [key,p] of before)if(!current.has(key)){
 if(p.parentClaim==='ochre/04/roof')dormant.push(key)
 else retired.push(key)
 }
 for(let [key,p] of current){
  const old=before.get(key)
  if(!old)created.push(key)
  else if(p.origin.some((n,i)=>n!==old.origin[i]))translated.push(key)
  else unchanged++
  const saved=originIndex.samples.get(key)
  if(saved)samples.push({key,...saved,point:p.origin.map((n,i)=>round(n+p.u[i]*saved.uv[0]+p.v[i]*saved.uv[1]))})
 }
 return {baseline:'ochre/04/cargo-4/intact',unchanged,translated,dormant,retired,created,samples}
}
