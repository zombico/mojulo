// Steady, planar diffusion across a barrier between two clamped reservoirs.
// Values are ratios to positive reference quantities. Driving differences
// must use a common potential scale on the two sides of the barrier.
export function boundaryRate({area, thickness, difference, coefficient=1}){
 if(![area,thickness,difference,coefficient].every(Number.isFinite)||
    area<0||thickness<=0||coefficient<0)throw RangeError('Invalid boundary conditions');
 const flux=coefficient*difference/thickness;
 const rate=flux*area;
 if(!Number.isFinite(rate)||!Number.isFinite(flux))throw RangeError('Out of range');
 return {flux:flux||0,rate:rate||0};
}
// An illustrative oxygen pressure model. Fixed solubility and diffusivity.
// Select the reference ΔP so that the opening rate is +1.
export function oxygen({area=1,thickness=1,air=12,blood=6}={}){
 if(![air,blood].every(v=>Number.isFinite(v)&&v>=0))throw RangeError('Invalid oxygen pressure');
 const delta=air-blood,reference=6;
 return {area,thickness,air,blood,delta,reference,...boundaryRate({area,thickness,difference:delta/reference})};
}
