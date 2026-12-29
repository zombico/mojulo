// A take is independent of the skeletal clip. Sampled poses are reversible.
const clamp=x=>min(1,max(0,x))
function ease(a,b,x){
 const t=clamp((x-a)/(b-a))
 return t*t*(3-2*t)
}
function take(t,expression){
 const windowed=(a,b,c,d)=>ease(a,b,t)*(1-ease(c,d,t))
 const beat=windowed(1.02,1.37,1.83,2.45)
 const smile=windowed(2.08,2.82,4.65,5.72)
 const laugh=windowed(2.62,3.08,3.77,4.38)
 const close=max(windowed(.61,.72,.74,.88),windowed(2.76,2.95,3.89,4.13),windowed(5.14,5.24,5.27,5.4))
 const sequence={
  x:-4.7+5.4*windowed(.87,1.02,4.95,5.4), y:1.4*beat,
  lift:beat,smile,laugh:laugh*(.91+.09*cos(t*18)),close,
  tilt:.105*windowed(.98,1.82,3.88,5.35)-.075*smile,
  nod:.052*beat-.064*smile+.083*laugh+.019*laugh*sin(t*18),
  turn:-.14+.18*windowed(.96,1.53,4.58,5.84)
 }
 if(expression==='scene')return sequence
 const rest={x:0,y:0,lift:0,smile:0,laugh:0,close:0,tilt:0,nod:0,turn:0}
 return Object.assign(rest,({
  gaze:{x:-4.2,tilt:-.05},surprise:{lift:1,y:1,nod:.04},
  joy:{laugh:1,smile:1,close:1,tilt:.08,nod:.05},
  warm:{smile:.83,tilt:.07,nod:-.03}
 })[expression])
}
const atlas=document.createElement('canvas')
atlas.width=1024;atlas.height=768
const brush=atlas.getContext('2d'),expressionMap=new T.CanvasTexture(atlas)
expressionMap.anisotropy=4
let prevInk
function act(p){
 const {close,lift,smile,laugh}=p
 const key=Object.values(p).slice(0,6).map(v=>Math.round(v*45)).join()
 if(key===prevInk)return
 prevInk=key
 const c=brush
 c.setTransform(6,0,0,-6,512,168)
 c.clearRect(-90,-105,180,140)
 function fill(path,col){c.fillStyle=col;c.fill(new Path2D(path))}
 function stroke(path,col,w){c.strokeStyle=col;c.lineWidth=w;c.stroke(new Path2D(path))}
 function oval(x,y,a,b,color,angle=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,angle,0,TAU);c.fill()
 }
 function fade(x,y,r,a,b){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,a);g.addColorStop(1,b);return g
 }
 function ramp(y1,y2,stops){
  const g=c.createLinearGradient(0,y1,0,y2)
  for(const [s,x] of stops)g.addColorStop(s,x)
  return g
 }
 const plum='#32142c'
 for(const side of [-1,1]){
  c.save();c.scale(side,1)
  oval(49,-43,29,25,fade(49,-43,25,smile>.5?'#ff596869':'#fc5a6e4a','#ff998600'))
  for(let i=0;i<7;i++)oval(42+i*2.14,-43+sin(i*.48),.22,2.25,'#c5405245',-.5)
  c.save();c.translate(0,lift*7+smile*1.4+side*1.5)
  c.rotate((side*.015-lift*.069)*.8)
  fill('M14 -9 Q16 -1 30 0 Q48 1 63 -4 Q43 -1 33 -3 Q19 -5 14 -9',plum)
  fill('M15 -8 Q17 2 48 -1 Q29 -2 15 -8','#76508c')
  c.restore()
  const raised=lift*4-smile*1.1
  c.save();c.translate(0,raised)
  fill('M14 -22 Q21 -7 44 -10 Q23 -12 14 -22','#b96968')
  fill('M15 -21 Q22 -7 47 -11 Q20 -10 15 -21','#9f584d')
  c.restore()
  // The eye closes into a new lash silhouette. The iris stays spherical.
  const top=-15+raised-close*13,corner=-15+raised*.55-close*12
  const bottom=-35-lift*3+smile*2+close*5
  const mask='M13 -33 Q23 '+top+' 46 '+(top-1)+' L57 '+corner+' Q53 '+(bottom+1)+' 29 '+bottom+' Q21 '+bottom+' 13 -33'
  if(close<.86){
   c.save();c.clip(new Path2D(mask))
   fill(mask,ramp(top,bottom,[[0,'#b1758a'],[.34,'#f5cfc4'],[.56,'#fff8f0'],[1,'#fff4ef']]))
   c.translate(34+p.x*side,-24.7+p.y+raised*.32)
   c.scale(1-lift*.09,1-lift*.07)
   oval(0,0,12,12.35,'#341536')
   oval(0,0,11.1,11.65,ramp(10,-12,[[0,'#27143e'],[.32,'#162551'],[.62,'#057795'],[.86,'#45e7e9'],[1,'#ffef99']]))
   for(let i=0;i<19;i++){
    const a=i*.169+.05
    oval(9*cos(a),-9*sin(a),i%3===0?.62:.3,1.8,'#ccffff8c',PI/2-a)
   }
   oval(0,0,4.7,7.4,'#151337')
   oval(0,-1,3,5,'#07315b')
   fill('M0 0 L1.8 -5 L0 -9 L-2 -5 Z','#91ecff')
   fill('M-10 -3 Q-7 -10 -2 -10 L-6 -5 Z M3 -10 L6 -5 L9 -5 L7 -9 Z','#ffda66')
   oval(-4.7*side,3,2.15,2.65,'#fffade',.32)
   oval(-7*side,-.1,.72,.79,'white')
   oval(6*side,-5,1.05,.97,'#fff')
   c.restore()
   stroke('M22 '+(bottom+1)+' Q48 '+(bottom-2)+' 55 '+(corner-5),'#983e4a',.64)
   for(let i=0;i<3;i++){
    const x=39+i*4.6,y=bottom+1+i*i*.84
    fill('M'+x+' '+y+' l3 -3 l-1.5 3Z','#75303c')
   }
  }
  c.save()
  c.translate(0,close*2.4+smile*.55)
  const h=top-1+close*3.4
  if(close<.86){
   fill(`M12 -34 Q22 ${h+5} 48 ${h+5} Q57 ${h+5} 64 ${h+11} L59 ${h+5} L68 ${h+8} Q64 ${h+1} 57 ${h-3} L64 ${h-2} Q58 ${h-7} 53 ${h-7} L49 ${h-12} L52 ${h-2} Q28 ${h+2} 12 -34`,plum)
   fill(`M11 -29 Q23 ${h+7} 48 ${h+4} Q23 ${h+4} 11 -29`,'#683045')
  }else{
   fill('M12 -32 Q28 -9 53 -17 L63 -12 L59 -18 L68 -16 Q61 -23 54 -23 L61 -26 Q36 -19 12 -32',plum)
  }
  const y=close>=.86?-18:h+4
  fill(`M30 ${y-2} Q39 ${y} 44 ${y+6} L42 ${y-1} M47 ${y} L55 ${y+5} L53 ${y-1}`,plum)
  oval(32,y-1,6,.58,'#a24a684a',.22)
  c.restore();c.restore()
 }
 // Two different mouth constructions, both fully drawn on the face.
 const open=clamp(laugh+lift)
 const width=15+smile*4-5*lift
 c.save();c.translate(0,-74+smile*1.8)
 c.scale(width/16,1)
 oval(0,-2-open*3,15,5+open*4,fade(0,-3,15,'#f5556090','#f08a8200'))
 if(open>.04){
  const high=(3.4*lift+2.8*laugh),low=-(13*lift+22*laugh),corner=smile*3
  const mouth=`M-16 ${corner} Q0 ${high+corner} 16 ${corner} C11 ${low} -10 ${low} -16 ${corner}`
  c.save();c.clip(new Path2D(mouth));fill(mouth,'#562135')
  oval(1,low*.72,14,abs(low)*.42,'#e48283')
  fill(`M-15 ${corner+4} L15 ${corner+5} L14 ${corner-.9} Q-2 ${high-1} -14 ${corner-2.5}Z`,'#ffefe5')
  c.restore();stroke(mouth,'#672536',.9)
 }else{
  c.scale(1,.87+.4*smile)
  fill('M-14 1 Q-3 2 0 1 Q3 2 14 2 Q2 -11 -14 1','#ef8280')
  fill('M-16 2 Q-8 -.4 0 1 Q6 0 16 3 Q12 .2 2 -.1 Q-11 -1.8 -16 2','#762c3a')
 }
 oval(-2,-3.8-laugh*12-lift*5,2.1,.48,'#fff6d5');oval(3,-3.25-laugh*12-lift*5,.8,.44,'white')
 c.restore()
 expressionMap.needsUpdate=true
}
