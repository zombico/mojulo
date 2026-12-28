()=>{
const {views,floor,blocked}=study.world
const grid=5,points=views.map(([x,y,z])=>[Math.round(x*grid),Math.round(z*grid)])
const hash=(x,z)=>x+z*2000
const queue=[points[0]],path=new Map([[hash(...queue[0]),null]])
for(let k=0;k<queue.length;k++){
 const [x,z]=queue[k]
 for(const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){
 const h=hash(a,b)
 if(Math.abs(a)>130||Math.abs(b)>250||path.has(h)||blocked(a/grid,b/grid)||Math.abs(floor(a/grid,b/grid)-floor(x/grid,z/grid))>.39)continue
 path.set(h,[x,z]); queue.push([a,b])
 }
}
return points.map(([x,z],i)=>{
let p=queue.reduce((p,[a,b])=>Math.hypot(x-a,z-b)<Math.hypot(x-p[0],z-p[1])?[a,b]:p,points[0])
let len=0;const gap=Math.hypot(x-p[0],z-p[1])/grid
while(path.get(hash(...p))){len++;p=path.get(hash(...p))}
return {view:i+1,blocked:blocked(views[i][0],views[i][2]),gap,travel:len/grid}
})
}
