import { mountHole } from './mech-tables.js';
import { INVENTORY } from './inventory.js';

// Nominal screening only. Thread strength, tolerances and tool geometry require separate evidence.
export function screenInterface(face) {
  const { deg, pitchMm, headMm, plateMm, lengthMm, depthMm, thread, holeMm } = face;
  if (![pitchMm,headMm,plateMm,lengthMm,depthMm,holeMm].every(x=>Number.isFinite(x)&&x>0)
    || !Array.isArray(deg) || deg.length<2 || !deg.every(Number.isFinite)) throw Error('Invalid bolt pattern');
  const angles = deg.map(x=>((x%360)+360)%360).sort((a,b)=>a-b);
  const step = Math.min(...angles.map((x,i)=>(angles[i+1]??angles[0]+360)-x));
  const headGapMm = pitchMm*Math.sin(step*Math.PI/360)-headMm;
  const engagementMm = lengthMm-plateMm;
  const reserveMm = depthMm-engagementMm;
  const flags = [];
  if (headGapMm<=0) flags.push('head-interference');
  if (holeMm<mountHole(thread) || holeMm>=headMm) flags.push('check-clearance');
  if (engagementMm<=0 || reserveMm<=0) flags.push('check-length');
  return { id:face.id, hardware:INVENTORY['socket-bolt'].id, candidate:face.screw,
    count:deg.length, engagementMm, reserveMm, headGapMm, flags };
}

export function screenJoint(part, duty, hostDiameterMm) {
  if (![part.ratedNm,part.peakNm,part.ratedRpm,part.diameterMm,hostDiameterMm].every(x=>Number.isFinite(x)&&x>0)
    || part.ratedNm>part.peakNm || !Array.isArray(duty) || !duty.length || !part.interfaces?.length)
    throw Error('Missing joint data');
  const radialGrowthMm = (part.diameterMm-hostDiameterMm)/2;
  const interfaces = part.interfaces.map(screenInterface);
  const trials = duty.map(row=>{
    const {peakNm,rmsNm,peakRpm}=row;
    if (![peakNm,rmsNm,peakRpm].every(x=>Number.isFinite(x)&&x>=0) || rmsNm>peakNm)
      throw Error('Invalid duty data');
    const flags=[];
    if (row.fallS!=null) flags.push('fall');
    if (peakNm>part.peakNm) flags.push('peak-exceeded');
    if (peakNm>part.ratedNm) flags.push('check-overload-duration');
    if (rmsNm>part.ratedNm) flags.push('rms-above-rating');
    if (peakRpm>part.ratedRpm) flags.push('check-speed');
    return {...row,flags};
  });
  return {status:'review',radialGrowthMm,interfaces,trials};
}
