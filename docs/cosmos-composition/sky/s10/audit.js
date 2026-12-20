()=>{
 const {G,valid,ledgers,move,jump}=app
 const assert=(b,s)=>{if(!b)throw Error(s)}
 let totals=[],routes=[],snapshots=[]
 for(let i=0;i<5;i++){
 app.stage(i)
 let [n,u,t,rows]=ledgers[i]
 let spent=rows.reduce((a,r)=>a+r[1],0)
 assert(Math.abs(t-spent)<1e-6,n)
 totals.push({n,t,spent,triangles:app.state.faces})
 }
 for(let partition of [G.pieces,G.zones]){
 let sum=0
 for(let p of partition){
 let area=0
 for(let [[a,b],[c,d],[e,f]] of p.tri)area+=Math.abs((a-e)*(d-f)-(b-f)*(c-e))*.5
 assert(Math.abs(area-p.area)<1e-6,p.name)
 sum+=area}
 assert(Math.abs(sum-G.total)<1e-6,'ground')
 }
 jump(3)
 function go(x,z){
 let before=app.state
 move(x-before.x,z-before.z)
 let s=app.state
 assert(Math.hypot(s.x-x,s.z-z)<.001,'blocked '+JSON.stringify({before,x,z,s}))
 routes.push([s.x,s.z,s.y])}
 go(75,86.56);go(75,75);go(120,75);go(120,86.56)
 for(let x of [85.5,96.5,107.5]){go(x,86.56);go(x,75);go(x,86.56)}
 for(let x of G.xs){go(x,86.56);go(x,96.8);go(x,86.56)}
 let arc=G.arc.slice().reverse()
 go(arc[0][0],86.56)
 for(let [x,z] of arc.slice(0,-1))go(x,z)
 for(let k=0;k<=60;k++){let a=k*Math.PI/30;go(55+3*Math.cos(a),121+3*Math.sin(a))}
 jump(3);go(102,86.56);move(0,-5);assert(app.state.z>=85.49,'market')
 jump(3);go(113,86.56);move(0,-5);assert(app.state.z>=84.29,'house')
 jump(3);move(0,10);assert(app.state.z<87.71,'edge')
 let samples=0
 for(let i=0;i<=320;i++)for(let j=0;j<5;j++){assert(valid(80+i/8,85.56+j*.5),'lane');samples++}
 return {totals,routes,samples,ledgers}
}
