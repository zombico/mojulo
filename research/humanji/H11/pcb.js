function initStats(stats,old){
 all.forEach((p,i)=>{p.stat=stats[i];p.old=old[i];for(let a of [p.stat,p.old])a.max=a.max.map(x=>x??Infinity)})
}
function perform(p,t,active=true){
 const frame=t<0?Math.round(45+45*(t+1)):90+Math.round(t*p.duration*30)
 const gf=route(p).frames[frame]
 const j=Object.fromEntries(Object.entries(gf.target).map(([k,v])=>[k,mul(v,.001)]))
 const f=pose(p,active?Math.max(t,0):0)
 if(active){
 const reach=Math.max(0,Math.min(1,1+3*t)),blend=reach**2*(3-2*reach)
 j.wristR=mix(j.wristR,f.wrist,blend)
 j.elbowR=ik(j.shoulderR,j.wristR,U,V,mix(unit(sub(j.elbowR,j.shoulderR)),[.16,-.38,-1],blend))
 if(p.hands===2)for(let k of ['elbow','wrist']){
 const [x,y,z]=j[k+'R'];j[k+'L']=[-x,y,z]
 }
 }
 return {j,f,gf}
}
function decide(m,options={}){
 const before=rank(m,{...options,legacy:true}).winner?.p
 const r=rank(m,{...options,legacy:false}),p=r.winner?.p
 const inspect=q=>({id:q.id,plan:name(q),margin:margin(q,m),violations:q.stat.max.flatMap((v,i)=>v*m>(i<3?(options.scale??1):1)?[names[i]]:[])})
 const frames=[]
 if(p)for(let i=45;i<=90+30*p.duration;i++){
 const {j,f,gf}=perform(p,i<90?(i-90)/45:(i-90)/(30*p.duration))
 frames.push({frame:i,target:Object.fromEntries(Object.entries(j).map(([k,v])=>[k,mul(v,1000)])),contacts:gf.contacts,gameplay:gf.gameplay,caseMM:mul(f.pos,1000),loaded:i>=90})
 }
 return {previous:before?inspect(before):null,selected:p?inspect(p):null,closest:p?null:inspect(r.nearest.p),frames}
}
