const plain={name:'Open court',start:1.35,reach:2.36,hit:71,step:.3,stride:10,check:12,wall:5.3,width:0,floor:'#415761',rings:[]}
const exams=Array.from({length:12},(_,i)=>({...plain,name:'Court '+(i+1),start:[1.08,1.28,1.47][i%3],reach:[2.23,2.31,2.4,2.47][Math.floor(i/3)],step:[.19,.32,.25,.22][i%4],check:11+i%6,hit:58+(i*7)%29,stride:8+i%7}))
function trial(r,p){
 const v=openRoom(r)
 v.t=v.age=r.hit-27
 let stopped=false,early=false,wall=false,at=null
 while(v.status==='play'){
  let j=v.t-r.hit,d=-v.y
  if(!stopped&&(j>=0|| (p.type==='time'?j+27>=p.n:d>=r.reach-p.n))){
   stopped=true;at=j+27;early=d<r.reach
  }
  let u=stopped?[0,0,false,j===p.tap]:[0,-1,p.b,false]
  tick(v,u)
  if(Math.hypot(v.x-v.foe.x,v.y-v.foe.y)>=r.wall-1e-6)wall=true
 }
 return {won:+(v.status==='touch'),target:+(v.status==='touch'&&early&&!wall&&v.k.label==='Harpoon'),at,wall,early,result:v.status,move:v.k.label}
}
