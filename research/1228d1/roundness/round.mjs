import {circleSides} from '../curvature.mjs'
// Projected radius and permitted radial chord deviation are in pixels.
export function ringSides(radiusPx,errorPx=.5){
 if(![radiusPx,errorPx].every(x=>Number.isFinite(x)&&x>0))throw RangeError('Expected positive radius and tolerance')
 const n=circleSides(radiusPx,errorPx)
 const even=n+n%2
 if(!Number.isSafeInteger(even))throw RangeError('Excessive resolution')
 return Math.max(8,even)
}
// Outward normal of a strip on a Z-axis surface of revolution in local space.
// Use independent strips at sharp corners. Transform normals by inverse transpose.
export function turnNormal(angle,z0,r0,z1,r1){
 const dz=z1-z0,dr=r1-r0,length=Math.hypot(dz,dr)
 if(!Number.isFinite(angle)||!Number.isFinite(length)||!length)throw RangeError('Invalid strip')
 return [dz*Math.cos(angle)/length,dz*Math.sin(angle)/length,-dr/length]
}
