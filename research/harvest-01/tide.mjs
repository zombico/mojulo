import {resourceMargin,planarRate} from '../../world/level/motion.mjs'
// Local rules for a short passage. No sun, renderer, pilot or camera.
export function makeSound(heightField){
 const {sin,cos,sqrt,exp,max,min}=Math
 const hills=[
  [-24,11,8,6.5,5],[-29,7,6,6,4],[-21,14,7,4,6],[-26,19,10,7,6],
  [23,-9,7.6,6.4,4.1],[27,-15,8,7,6],[23,-16,4,4,6],
  [-23,-16,13,8,8],[-12,-18,8,6,6],[-31,-11,5,11,5],
  [14,20,12,7,7],[23,17,9,7,7],[12,15,4,4,5],
  [-1,-12,3.7,3.1,4.4],[1,11,3.2,3.2,4],[8,-24,16,6,6],
  [-9,19,10,5,4],[32,6,5,7,4],[-34,11,9,12,5]]
 const width=257,depth=193,step=.3125,x=-40,z=-30
 const bed=new Float32Array(width*depth)
 for(let j=0;j<depth;j++)for(let i=0;i<width;i++){
  const a=x+step*i,b=z+step*j
  const m=.18*sin(1.3*a+.6*b)+.22*cos(b+.25*a)+.07*sin(4*a-2*b)
  let h=-6+.55*cos(a*.47+b*.23)+.2*sin(b*.9)
  for(const [u,v,rx,rz,peak] of hills){
   const d=sqrt(((a-u+m)/rx)**2+((b-v-.6*m)/rz)**2)
   h=max(h,peak-min(25,3.8*d**3.5)+.91*m)
  }
  // A north/south bank, with a permanent deep-water gap on either end.
  const side=a-1.38*sin(.43*b)-.28*b
  const shoal=.59-.122*side**2-.155*max(0,Math.abs(b)-2.25)**2+.42*m
  h=max(h,shoal)
  bed[j*width+i]=h
 }
 return heightField(bed,{width,depth,x,z,step})
}

export function passage(field,rules){
 const start=[-17,5],finish=[15,-5],hz=60
 const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
 const clearance=(p,tide)=>resourceMargin(tide-rules.draft,field.height(...p)).margin
 const inside=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=23&&Math.abs(p[1])<=12
 const tideOK=t=>Number.isFinite(t)&&t>=0&&t<=2
 const delivered=p=>distance(p,finish)<.69
 let s
 function reset(){
  s={tick:0,pos:[...start],course:null,tide:rules.tide,heading:Math.atan2(-10,32),log:0}
 }
 function setTide(t){if(!tideOK(t))throw Error('Invalid tide');s.tide=t}
 function steer(p){
  if(p!==null&&!inside(p))throw Error('Course outside the chart')
  if(!delivered(s.pos))s.course=p&&[...p]
 }
 function step(){
  if(delivered(s.pos))return 'delivered'
  if(!s.course)return 'idle'
  const d=distance(s.pos,s.course),travel=Math.min(d,rules.speed/hz)
  if(!d){s.course=null;return 'idle'}
  const delta=planarRate(s.course[0]-s.pos[0],s.course[1]-s.pos[1],travel,d)
  const next=[s.pos[0]+delta.x,s.pos[1]+delta.z]
  if(clearance(s.pos,s.tide)<0||clearance(next,s.tide)<0)return 'shoal'
  s.heading=Math.atan2(next[1]-s.pos[1],next[0]-s.pos[0])
  s.tick++;s.log+=travel;s.pos=next
  if(d===travel||delivered(s.pos))s.course=null
  return delivered(s.pos)?'delivered':'sailing'
 }
 function capture(){return {clock:s.tick,rules:{...rules},state:{...s,pos:[...s.pos],course:s.course&&[...s.course]}}}
 function restore(v){
  const a=v.state
  if(!Number.isSafeInteger(a?.tick)||a.tick!==v.clock||a.tick<0||!inside(a.pos)||
     !(a.course===null||inside(a.course))||!tideOK(a.tide)||!Number.isFinite(a.heading)||
     !(Number.isFinite(a.log)&&a.log>=0)||!Object.keys(rules).every(k=>v.rules[k]===rules[k]))
    throw Error('Incompatible passage')
  s={...a,pos:[...a.pos],course:a.course&&[...a.course]}
 }
 reset()
 return {start,finish,step,steer,setTide,capture,restore,reset,clearance,get state(){return s},get done(){return delivered(s.pos)}}
}
