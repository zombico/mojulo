// A chain at a time, echoing the three pulses seen from the headland.
const calls9=cords.map((g,i)=>{
 const [x,z]=pads[i+3]
 return glow(vault,'#68efff',x*.29,5.38,-40.7+(z+40.7)*.29,3,0)
})
function vaultLens9(s,x,y,z){
 const a=story9.shot
 camera.fov=48
 if(!a||!['salt','freed','portrait'].includes(a.id)){
  calls9.forEach(g=>g.visible=false)
  camera.updateProjectionMatrix();return
 }
 const u=a.u,near=Math.min(1.8,Math.max(1,1.25/camera.aspect))
 const view=(p,d,f)=>{
  camera.position.set(...p);camera.lookAt(...d)
  camera.fov=360/Math.PI*Math.atan(Math.tan(Math.PI*f/360)*near)
  camera.updateProjectionMatrix()
 }
 if(a.id==='portrait'){
  const w=Math.min(1.67,Math.max(1,1.59/camera.aspect))
  if(a.n===0)view([6.8-u*5.5,6.6+1.5*u,-42+(16.8-2*u)*w],[0,6.64,-41],43)
  if(a.n===1)view([4.8-4.25*u,8.12-.28*u,-39.4+6.33*w],[0,7.36,-39.32],38)
  if(a.n===2)view([-6.6+8*u,4.2+2.32*u,-42+(15.2+2.1*u)*w],[0,6,-41],45)
 }else if(a.id==='salt'&&a.n===0)view([x+2.3-u,y+2.3+.64*u,z+3.66],[x-.65,y+1.18,z-4.8],45)
 else if(a.id==='salt'&&a.n===1)view([5.1-4*u,5.46+.77*u,-26.3-3*u],[0,5.64,-40.5],44)
 else if(a.id==='salt')view([x+1.2-u,y+4.3+u,z+3.55],[0,y+.52,20],50)
 else if(a.n===0)view([-4.68+u*2,4.68+u,-28-u*1.2],[0,6.32,-41],43)
 else view([2+u*5,5.7+u*3+6*u*u,-28+u*5],[0,6.39+14.8*u*u,-42+14*u],50)
 calls9.forEach((g,i)=>{
  g.visible=(a.id==='portrait'&&a.n===2||a.id==='salt'&&a.n===1)&&i>=s.stage('storm')
  g.material.opacity=Math.max(0,Math.sin(Math.PI*Math.min(1,Math.max(0,(a.local-.85*i)/.75))))
  g.scale.setScalar(2+g.material.opacity*5)
 })
}
