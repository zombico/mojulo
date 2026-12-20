// Narrow proposal for the current Earth receiver family. Only upright 0/180 yaw.
const requireThat=(ok,msg)=>{if(!ok)throw Error(msg)}
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const close=(a,b)=>a.length===3&&b.length===3&&a.every((v,i)=>Number.isFinite(v)&&Math.abs(v-b[i])<1e-6)
const map=m=>{
 const r=new Map(m.patches.map(f=>[f.stateKey,f]))
 requireThat(r.size===m.patches.length&&new Set(m.patches.map(p=>p.id)).size===r.size,'duplicate')
 return r
}
const faces=(m,id)=>m.patches.filter(p=>p.id.startsWith(id+'/'))
const keys=(m,id)=>faces(m,id).map(p=>p.stateKey).sort()
const yaw=a=>a.rotationQuaternionXYZW??[0,0,0,1]
const assigned=(m,id)=>m.assignments.find(q=>q.id===id)
export function propose(a,b){
 const groups=a.assignments.map(p=>{
  const q=assigned(b,p.id)
  const same=eq(keys(a,p.id),keys(b,p.id))
  return {id:p.id,policy:same?'preserve-local-uv':'reset',from:p.to,to:q.to,rotationQuaternionXYZW:eq(yaw(p),yaw(q))?[0,0,0,1]:[0,1,0,0],priorSupport:p.support,support:q.support,priorKeys:keys(a,p.id),keys:keys(b,p.id)}
 })
 return {proposal:'sky.rigid-yaw/0.1',source:a.physicalRevision,target:b.physicalRevision,groups}
}
export function verify(a,b,d){
 requireThat(d.proposal==='sky.rigid-yaw/0.1'&&d.source===a.physicalRevision&&d.target===b.physicalRevision&&d.source!==d.target,'revision')
 requireThat(eq(a.frame,b.frame)&&a.frame.units==='m'&&eq(a.frame.axes,['east','up','south']),'frame')
 const old=map(a),now=map(b),claimed=new Set()
 requireThat(d.groups.length===a.assignments.length&&new Set(d.groups.map(g=>g.id)).size===d.groups.length,'groups')
 let count=0,reset=0
 for(let g of d.groups){
  const p=assigned(a,g.id),q=assigned(b,g.id)
  requireThat(p&&q&&eq(p.to,g.from)&&eq(q.to,g.to)&&p.support===g.priorSupport&&q.support===g.support,'anchor')
  requireThat(eq(g.priorKeys,keys(a,g.id))&&eq(g.keys,keys(b,g.id))&&g.keys.length>0,'membership')
  const turn=eq(g.rotationQuaternionXYZW,[0,1,0,0])
  requireThat(turn||eq(g.rotationQuaternionXYZW,[0,0,0,1]),'rotation')
  const R=x=>x.map((v,i)=>turn&&i!==1?-v:v)
  const T=x=>R(x.map((v,i)=>v-g.from[i])).map((v,i)=>v+g.to[i])
  if(g.policy==='reset'){
   requireThat(g.keys.every(k=>!old.has(k))&&g.priorKeys.every(k=>!now.has(k)),'identity')
   reset+=g.keys.length;continue
  }
  requireThat(g.policy==='preserve-local-uv'&&eq(g.keys,g.priorKeys),'identity')
  for(const k of g.keys){
   const f=old.get(k),t=now.get(k)
   requireThat(!claimed.has(k),'duplicate');claimed.add(k)
   for(const field of ['id','substrate','materialRef','role','kind'])requireThat(t[field]===f[field],field)
   for(const field of ['u','v','outward'])requireThat(close(t[field],R(f[field])),field)
   requireThat(close(t.origin,T(f.origin)),'origin')
   requireThat(t.corners.length===f.corners.length&&t.corners.every((c,i)=>close(c,T(f.corners[i]))),'corners')
   count++
  }
 }
 for(const [k,p] of old)if(now.has(k)&&!claimed.has(k))requireThat(eq(p,now.get(k)),'undeclared')
 return {preserved:count,reset}
}
