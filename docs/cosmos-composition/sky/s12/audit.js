()=>{
 let cases=[],assert=(b,msg)=>{if(!b)throw Error(msg)},near=(a,b)=>Math.abs(a-b)<.00001
 for(let size of [2,3,4]){
 const slider=document.querySelector('#count');slider.value=size;slider.dispatchEvent(new Event('input'))
 for(let i=0;i<5;i++){
 app.stage(i)
 const r=app.claims
 for(let [k,a] of r.entries()){
 assert(a.x>=109&&a.x+a.w<=117.00001&&a.z>=78&&a.z+a.d<=84.00001,'bounds')
 for(let b of r.slice(k+1)){
 let intersection=(q,w)=>Math.min(a[q]+a[w],b[q]+b[w])-Math.max(a[q],b[q])
 assert(intersection('x','w')<.00001||intersection('z','d')<.00001,'overlap')
 }}
 const rows=app.ledgers[i]
 assert(near(rows[2],rows[3].reduce((s,x)=>s+x[1],0)),'area')
 let samples=0
 for(let j=-7;j<=7;j++)for(let k=0;k<=110;k++){
 let x=113+j*.097,z=75+.1*k
 if(i){assert(app.valid(x,z),'passage');samples++}
 else if(z>=78&&z<=84)assert(!app.valid(x,z),'control')
 }
 if(i){
 app.jump(11);app.move(0,-11.45);assert(near(app.state.z,75),'inbound')
 app.move(0,11.45);assert(near(app.state.z,86.45),'outbound')
 app.move(0,-5.45);app.move(6,0);assert(near(app.state.z,81)&&app.state.x<= (i>=3?115.321:116.521),'east stop')
 app.move(-10,0);assert(app.state.x>=(i>=3?110.679:109.479),'west stop')
 app.jump(10)}
 cases.push({size,stage:i,ledger:rows,claims:r,samples})
 }}
 let quay=0
 for(let i=0;i<=320;i++)for(let j=0;j<5;j++){assert(app.valid(80+i/8,85.56+j*.5),'quay');quay++}
 return {cases,quay}
}
