// All barriers include player clearance. Slide along edges one axis at a time.
export function moveInAisle(eye,yaw,keys,dt,walk) {
  const {bounds:[left,right,near,far],blocks,height}=walk
  const fits=(x,y)=>x>=left && x<=right && y>=near && y<=far &&
    !blocks.some(([a,b,c,d])=>x>a && x<b && y>c && y<d)
  const forward=Number(keys.has('w'))-Number(keys.has('s'))
  const side=Number(keys.has('d'))-Number(keys.has('a'))
  const stride=2.75*Math.min(.1,dt)/Math.max(1,Math.hypot(forward,side))
  const x=eye[0]+stride*(forward*Math.cos(yaw)+side*Math.sin(yaw))
  const y=eye[1]+stride*(forward*Math.sin(yaw)-side*Math.cos(yaw))
  if (fits(x,eye[1])) eye[0]=x
  if (fits(eye[0],y)) eye[1]=y
  eye[2]+=(height-eye[2])*Math.min(1,dt*13)
}
