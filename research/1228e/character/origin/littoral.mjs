// A second, independently articulated carrier. Positive Y is up and +Z faces the viewer.
// The only performance input is the pair of accumulated observations.
const {sin,cos,tanh,sqrt,hypot,PI}=Math
const add=(p,q,t=1)=>[p[0]+t*q[0],p[1]+t*q[1],p[2]+t*q[2]]
const mul=(p,t)=>[p[0]*t,p[1]*t,p[2]*t],sub=(p,q)=>add(p,q,-1)
const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2]
const cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]]
const norm=v=>mul(v,1/hypot(...v))
const mix=(a,b,t)=>add(a,sub(b,a),t)
const rot=(x,y,z)=>{
 const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z)
 return ([X,Y,Z])=>{
  const u=X*e-Y*f,v=(Y*e+X*f)*a-Z*b,w=(Y*e+X*f)*b+Z*a
  return [c*u+d*w,v,c*w-d*u]
 }
}
export function tidePose(record,t,strength=1,pairs=3){
 const ease=(a,d)=>{const f=Math.min(1,Math.max(0,(t-a)/d));return f*f*(3-2*f)}
 const get=k=>strength*(record.slow[k]*.86+record.fast[k]*.14*Math.exp(-t/5))
 const scope=ease(.16,.67),brace=ease(.57,1.8),load=brace*tanh(get('yieldMm')/23)
 const search=tanh(get('watch')/11),dip=tanh(get('down')/5),drive=tanh(get('forward')/8)
 const check=ease(4.28,.59)-ease(6.26,.93),wave=sin(t*1.6+brace*.053*get('bend'))
 const yaw=scope*search*(.79-.36*check+.081*wave)+.05*sin(t*2.14)
 const pitch=scope*(.56*dip+.29*search-.055*drive+.12*dip*check)+.038*wave
 const forward=brace*drive,beam=.12*brace*search
 const core=[beam,1.05-.39*load+.022*wave,.35*forward]
 const world=rot(.30*forward+.13*load-.04,.21*search*brace,-.09*search*brace)
 const from=(x,y,z)=>add(core,world([x,y,z]))
 const legs=[]
 for(const side of [-1,1])for(let i=0;i<pairs;i++){
  const theta=(i/(pairs-1)-.5)*2.04
  const hip=from(side*.51*cos(theta),-.084,.54*sin(theta))
  const foot=[1.72*side*cos(theta),.094,1.63*sin(theta)]
  const v=sub(foot,hip),d=hypot(...v),x=norm(v),up=[0,1,0]
  const n=norm(add(up,x,-dot(x,up)))
  const a=1.04,b=1.24,run=(d*d+a*a-b*b)/(2*d)
  const knee=add(add(hip,x,run),n,sqrt(Math.max(0,a*a-run*run)))
  legs.push({hip,knee,foot,a,b})
 }
 const lens=add(from(0,.41,.14),[.25*sin(yaw),.13-.08*load,.22*cos(yaw)])
 return {legs,core,lens,from,world,optic:rot(pitch,yaw,.11*search*brace),yaw,pitch,load,forward,
  aperture:.92-.51*load+.12*scope*get('smile'),whisker:.24+brace*get('swing')*1.1}
}
