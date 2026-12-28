// Rate can be signed (reversing controls). limit is the length of a full
// input vector. A destination vector shorter than one step cannot overshoot.
export function planarRate(x,z,rate,limit=1) {
  if(![x,z,rate,limit].every(Number.isFinite)||limit<=0)throw Error('Invalid planar rate')
  const k=rate/Math.max(limit,Math.hypot(x,z))
  return {x:x*k,z:z*k}
}

// Given a hinge axis and an endpoint, place the elbow on the intersection of
// two spheres. Return a clamped tip for unreachable targets. No rig conventions.
export function twoLinks(start,tip,axis,a,b,side=1) {
  if(!(a>0&&b>0&&Number.isFinite(a+b)&&Math.abs(side)===1))throw Error('Invalid linkage')
  const u=tip.clone().sub(start),d=u.length()
  if(!Number.isFinite(d))throw Error('Invalid endpoint')
  if(d<1e-10)u.set(0,1,0)
  else u.normalize()
  const D=Math.min(a+b,Math.max(Math.abs(a-b),d))
  const along=D<1e-10?0:(a**2-b**2+D*D)/(2*D)
  const rise=Math.sqrt(Math.max(0,a**2-along**2))
  const bend=axis.clone().cross(u)
  if(bend.lengthSq()<1e-14){
    if(Math.abs(u.x)<.8)bend.set(1,0,0)
    else bend.set(0,0,1)
    bend.cross(u)
  }
  bend.normalize().multiplyScalar(side*rise)
  const joint=start.clone().addScaledVector(u,along).add(bend)
  return {joint,direction:u,end:d===D?tip.clone():start.clone().addScaledVector(u,D),reachable:d===D}
}

// The director supplies a pose and either vertical FOV or horizontal span.
export function composeView(cam,from,to,{aspect=cam.aspect,fov,span,roll=0}={}) {
  if(!(Number.isFinite(aspect)&&aspect>0))throw Error('Invalid aspect')
  if(cam.isPerspectiveCamera){
    if(!(fov>0&&fov<180))throw Error('Expected a vertical FOV')
    cam.aspect=aspect;cam.fov=fov
  }else if(cam.isOrthographicCamera){
    if(!(Number.isFinite(span)&&span>0))throw Error('Expected a horizontal span')
    cam.right=span/2;cam.left=-cam.right;cam.top=cam.right/aspect;cam.bottom=-cam.top
  }else throw Error('Unknown camera')
  cam.position.copy(from);cam.lookAt(to);cam.rotateZ(roll)
  cam.updateMatrixWorld();cam.updateProjectionMatrix()
}

// Read exactly the same inequality in controls and instruments. The first
// representable wait for a strict threshold may exceed the time to equality.
export function resourceMargin(available,required,{strict=false,rate=0,quantum=0}={}) {
  if(![available,required,rate,quantum].every(Number.isFinite)||rate<0||quantum<0)throw Error('Invalid resource margin')
  const margin=available-required,ready=strict?margin>0:margin>=0
  const shortage=Math.max(0,-margin)
  let wait=ready?0:rate>0?shortage/rate:Infinity
  if(!ready&&rate>0&&quantum>0)wait=(strict?Math.floor(wait/quantum)+1:Math.ceil(wait/quantum))*quantum
  return {margin,ready,shortage,wait}
}
