const routes=new Map()
function approach(plan,cap,heightAt=()=>0){
 const travel=floors[plan.stance].base
 const local=Object.fromEntries(Object.entries(plan.body).map(([k,v])=>[k,mul(sub(v,[0,travel,0]),1000)]))
 for(const s of ['L','R']){
 const [x,y]=local['ankle'+s]
 local['toe'+s]=[x,y+Math.sqrt(135**2-45**2),0]
 local['heel'+s]=[x,y,45]
 }
 let calls=0
 const frames=groundfall(Array(240).fill(local),{travel,heightAt,resolveDistance:d=>{calls++;return Math.min(cap,d)}})
 const settled=frames[75],body=Object.fromEntries(Object.entries(settled.target).map(([k,v])=>[k,mul(v,.001)]))
 const reached=Math.abs(settled.gameplay.forward-travel)<1e-8&&settled.contacts.L&&settled.contacts.R
 return {frames,body,reached,calls,local}
}
function route(p,room=2){
 const key=[p.stance,p.lean,room].join('/')
 if(!routes.has(key))routes.set(key,approach(p,floors[room].base))
 return routes.get(key)
}
function projectedCOM(plan,f){
 const j=plan.body,point=v=>[v[1],v[2]]
 let J={pelvis:point(j.pelvisHub),neck:point(j.neckHub),head:point(j.headTop),shoulder:point(j.shoulderR)}
 for(let [u,k] of [['F','R'],['B','L']]){
 const idle=k==='L'&&plan.hands===1
 J['elbow'+u]=point(idle?j.elbowL:f.elbow)
 J['hand'+u]=J['fist'+u]=point(idle?j.wristL:f.wrist)
 J['knee'+u]=point(j['knee'+k]);J['ankle'+u]=point(j['ankle'+k]);J['toe'+u]=[j['ankle'+k][1]+.125,0]
 }
 return centreOfMass(null,J)[0]
}
function bounds(p){
 const mid=(p.body.ankleL[1]+p.body.ankleR[1])/2
 return [mid-.078,mid+.125]
}
function pressure(p,f,m,legacy=false){
 const body=setup.g*setup.body,load=m*(setup.g+f.acc[2])
 const com=legacy?floors[p.stance].base+.016*p.lean:projectedCOM(p,f)
 return (body*com+load*f.pos[1])/(body+load)
}
function margin(p,m,legacy=false){
 const [a,b]=bounds(p)
 let min=Infinity,when=0
 for(let i=0;i<=600;i++){
 let x=pressure(p,pose(p,i/600),m,legacy),d=Math.min(x-a,b-x)
 if(d<min){min=d;when=i/600*p.duration}
 }
 return {mm:1000*min,when}
}
