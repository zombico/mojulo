// Projected radius and permitted radial chord deviation are in pixels.
function ringSides(radiusPx,errorPx=.5){
 if(![radiusPx,errorPx].every(x=>Number.isFinite(x)&&x>0))throw RangeError('Expected positive radius and tolerance')
 const halfAngle=Math.asin(Math.sqrt(.5*Math.min(1,errorPx/radiusPx)))
 const sides=2*Math.ceil(Math.PI/(4*halfAngle))
 if(!Number.isSafeInteger(sides))throw RangeError('Excessive resolution')
 return Math.max(8,sides)
}
// Outward normal of a strip on a Z-axis surface of revolution in local space.
// Use independent strips at sharp corners. Transform normals by inverse transpose.
function turnNormal(angle,z0,r0,z1,r1){
 const dz=z1-z0,dr=r1-r0,length=Math.hypot(dz,dr)
 if(!Number.isFinite(angle)||!Number.isFinite(length)||!length)throw RangeError('Invalid strip')
 return [dz*Math.cos(angle)/length,dz*Math.sin(angle)/length,-dr/length]
}
