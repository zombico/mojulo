// Ideal PWM with a DC-equivalent motor. Constant resisting torque, rigid gear
// reduction, no inertia. At the current ceiling the controller reduces duty.
export function rotaryDrive({openV,seriesOhm,duty,motorOhm,k,limitA,ratio,efficiency,clutchNm,loadNm}) {
  if (![openV,motorOhm,k,limitA,ratio,efficiency,clutchNm].every(v=>Number.isFinite(v)&&v>0)
    || ![seriesOhm,duty,loadNm].every(v=>Number.isFinite(v)&&v>=0)
    || duty>1 || efficiency>1) throw Error('Invalid rotary input');
  // First root of d*V = I*(Rm + d²*Rs) at the winding current limit.
  const requiredA=Math.min(loadNm,clutchNm)/(k*ratio*efficiency);
  const disc=openV**2-4*limitA**2*seriesOhm*motorOhm;
  if (requiredA>=limitA && disc>=0) duty=Math.min(duty,2*limitA*motorOhm/(openV+Math.sqrt(disc)));
  const stallA=duty*openV/(motorOhm+duty*duty*seriesOhm);
  const windingA=Math.min(stallA,requiredA), sourceA=windingA*duty;
  const state=!duty?'idle':requiredA>=stallA?'stall':loadNm>clutchNm?'slip':'driving';
  const omega=state==='idle'||state==='stall'?0:
    (duty*(openV-sourceA*seriesOhm)-motorOhm*windingA)/k/ratio;
  const torqueNm=k*windingA*ratio*efficiency;
  const outputRadS=state==='driving'?omega:0;
  const copperW=windingA**2*motorOhm, lineW=sourceA**2*seriesOhm;
  const gearW=omega*torqueNm*(1/efficiency-1), slipW=(omega-outputRadS)*torqueNm;
  return {state,sourceA,windingA,torqueNm,outputRadS,gearRadS:omega,sourceW:openV*sourceA,
    copperW,lineW,gearW,slipW,outputW:outputRadS*torqueNm};
}
