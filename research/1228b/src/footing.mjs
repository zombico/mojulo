import {twoLinks} from '../../../world/level/motion.mjs'
// Foot pose is a view of the height field. The mission, targets and time step never
// read it. Both pilot rigs have reverse knees. Rhino bends the other way.
export function createStance(T,ground){
 const V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion()
 const {cos,sin,sqrt,min,max,atan2}=Math
 const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t
 const ease=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
 return function solveStance(m,v,yaw,clip,phase,burn,drive){
  const {by,leg,scale:s,state,style}=m,co=cos(yaw),si=sin(yaw)
  const clearance=v.y-ground(v.x,v.z),air=ease(clearance,.26,1.41)
  const brace=drive.brace||0,kick=drive.kick||0
  const at=(x,y)=>[v.x+s*(co*x-si*y),v.z+s*(-si*x-co*y)]
  const height=(x,y)=>(ground(...at(x,y))-v.y)/s
  const up=V(0,0,1),cross=V(1,0,0)
  state.brace=brace;state.blast=burn;state.soles.length=0
  const u=style.uniforms
  u.anchor.value.copy(v);u.dirt.value=.038+.091*brace;u.warning.value=brace;u.jets.value=burn
  function axisFrame(d,right){
   const z=d.clone().normalize(),y=z.clone().cross(right).normalize(),x=y.clone().cross(z)
   return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
  }
  const steps=[]
  for(let i=0;i<2;i++){
   const sign=i?1:-1,side=i?'R':'L',foot=by['foot'+side].e
   const lock=drive.lock===undefined?0:atan2(sin(drive.lock-yaw),cos(drive.lock-yaw))
   const turn=.092*sign+sign*.147*brace+lock
   const q=Q().setFromAxisAngle(up,turn),st=sin(turn),ct=cos(turn)
   const stance=(leg.outrigger||0)*(.945+.449*brace)
   const px=foot.position.x+sign*(.145+.49*brace+stance),py=foot.position.y+.54*sign*brace
   const x0=px*cos(lock)-py*sin(lock),y0=px*sin(lock)+py*cos(lock)
   const x=x0-.36*st,y=y0+.36*ct
   const slopeX=clamp((height(x+.67,y)-height(x-.67,y))/1.34,-.38,.38)
   const slopeY=clamp((height(x,y+1.05)-height(x,y-1.05))/2.1,-.38,.38)
   const n=V(-slopeX,-slopeY,1).normalize()
   let lo=Infinity,hi=-Infinity
   for(const a of [-.56,0,.56])for(const b of [-.94,0,1.07]){
    const dx=ct*a-st*b,dy=st*a+ct*b, h=height(x+dx,y+dy)-dx*slopeX-dy*slopeY
    lo=min(lo,h);hi=max(hi,h)
   }
   const lift=max(0,foot.position.z-leg.ankle[2])+(drive.glide||0),press=(.018+.042*brace)
   const support=mix(lo,hi,.64)-press
   const plane=Q().setFromUnitVectors(up,n).multiply(q)
   const target=V(x,y,support+lift).add(V(0,-.36,leg.ankle[2]).applyQuaternion(plane))
   target.lerp(foot.position,air)
   const tilt=clip==='forward'?clamp(lift*.59):0
   plane.slerp(foot.quaternion,max(tilt,air)).normalize()
   const weight=(1-air)*(1-ease(lift,.012,.47))
   const [X,Z]=at(x,y)
   state.soles.push({x:X,z:Z,yaw:yaw+turn,weight,height:ground(X,Z),spread:hi-lo})
   steps.push({side,foot,target,plane,delta:target.z-foot.position.z})
  }
  state.mode=clip
  state.load=(state.soles[0].weight+state.soles[1].weight)*.5
  const bury=min(steps[0].delta,steps[1].delta),drop=mix(bury,(steps[0].delta+steps[1].delta)*.5,.59)
  // Transfer load through the pelvis before solving either linkage. Preserve
  // the campaign bone lengths, including near full extension on the heavy frame.
  const delta=V(0,-.205*kick,drop-.11*brace-.15*kick)
  for(const step of steps){
   const a=by['thigh'+step.side].e.position
   const b=step.target
   const maxHeight=sqrt(max(.01,((leg.L1+leg.L2)*.998)**2-(a.x-b.x)**2-(a.y+delta.y-b.y)**2))
   delta.z=min(delta.z,b.z+maxHeight-a.z)
  }
  for(const {e} of Object.values(by))if(!/^(foot|shin)/.test(e.name))e.position.add(delta)
  for(const {side,foot,target,plane} of steps){
   const thigh=by['thigh'+side],shin=by['shin'+side],hip=thigh.e.position
   const right=cross.clone().applyQuaternion(by.root.e.quaternion)
   const {joint:knee,direction:u,end}=twoLinks(hip,target,right,leg.L1,leg.L2,leg.bend)
   const ref=by['foot'+side].rest.clone().sub(thigh.rest).normalize()
   const flat=cross.clone().addScaledVector(ref,-ref.x)
   const planar=right.clone().addScaledVector(u,-right.dot(u))
   const joint=(d1,d2)=>axisFrame(d2,planar).multiply(axisFrame(d1,flat).invert())
   thigh.e.quaternion.copy(joint(shin.rest.clone().sub(thigh.rest),knee.clone().sub(hip)))
   shin.e.quaternion.copy(joint(by['foot'+side].rest.clone().sub(shin.rest),end.clone().sub(knee)))
   shin.e.position.copy(knee)
   foot.position.copy(end);foot.quaternion.copy(plane)
  }
  if(kick&&by.backR)by.backR.e.position.y-=.34*kick
 }
}
