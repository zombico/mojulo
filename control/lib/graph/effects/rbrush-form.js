// Optional local relief. +Z goes from yin to yang. The host supplies its
// frame, leaving ink, flame, and the underlying recipe untouched.
import { taijiOrbit } from './taiji-field.js';

export const FORM_LOADS = Object.freeze({
  flute: [9, .07, .12, .06],
  wood: [17, .40, .30, .36],
  stone: [11, .74, .48, .70],
  clay: [5, .18, .50, .08],
  tissue: [24, .17, .14, .19],
});
const tau = 2 * Math.PI;

export function formBrush({ load='flute', seed=27, turns=.42, hand=1,
  variation=.6, pressure=.12, alignment=1 }={}) {
  if (!Object.hasOwn(FORM_LOADS,load) || !Number.isSafeInteger(seed) ||
      ![1,-1].includes(hand) || ![turns,pressure,variation,alignment].every(Number.isFinite)
      || pressure<0 || variation<0 || variation>1 || alignment<0 || alignment>1)
    throw new RangeError('Invalid form brush');
  const [lanes,wobble,bulk,grain]=FORM_LOADS[load];
  let state=seed>>>0;
  const phase=Array.from({length:8},()=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return state*tau/4294967296;
  });
  // Reflect the complete angular coordinate before loading the brush.
  // Negating just the twist would leave the irregularities unreflected.
  return function relief(x,y,t) {
    if (pressure===0 || t<=0 || t>=1 || (x===0 && y===0)) return 0;
    const [u,v]=taijiOrbit(x,hand*y,-tau*turns*t);
    const a=Math.atan2(v,u), b=tau*t, s=Math.sin;
    const bend=variation*wobble*(s(2*a+b+phase[0])+.45*s(4*b+phase[1]));
    const along=lanes*a+bend+variation*phase[2];
    const across=7*b+variation*(s(3*a+phase[4])+.45*s(2*b+phase[6]));
    const stroke=alignment*s(along)+(1-alignment)*s(across);
    const mass=bulk*variation*s(3*a+phase[3]+s(2*b+phase[5]));
    const tooth=grain*variation*s(3*along+phase[7]+s(9*b))*s(5*a+11*b+phase[0]);
    const fade=Math.min(1,t*9,(1-t)*9);
    return pressure*fade*fade*(3-2*fade)*(stroke+mass+tooth)/(1+variation*(bulk+grain));
  };
}

// A radial coordinate warp for local field terms. The argument to d stays
// within 'pressure' of the sample, so padding the XY bounds suffices.
// Sign field only, not a safe distance for sphere tracing.
export function brushSolid(base, options={}) {
  const {min,max}=base.bounds, p=options.pressure??.12;
  const relief=formBrush(options), height=max.z-min.z;
  if (!(height>0 && Number.isFinite(height))) throw new RangeError('Expected positive axial extent');
  if (p===0) return base;
  return {
    bounds:{min:{...min,x:min.x-p,y:min.y-p},max:{...max,x:max.x+p,y:max.y+p}},
    d(q) {
      const r=Math.hypot(q.x,q.y);
      if (!r) return base.d(q);
      const scale=1-relief(q.x,q.y,(q.z-min.z)/height)/Math.max(r,2*p);
      return base.d({x:q.x*scale,y:q.y*scale,z:q.z});
    },
  };
}
