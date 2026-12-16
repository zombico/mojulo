// Recipe boundary. Pressure here is a fraction of the local radius.
import { formBrush, FORM_LOADS } from '../effects/rbrush-form.js';

export const BRUSH_PRESETS = Object.freeze({
  'braided-cord': { load:'flute', pressure:.13, turns:.72, variation:.22 },
  'fluted-glass': { load:'flute', pressure:.085, turns:.25, variation:.08 },
  'wood-grain': { load:'wood', pressure:.042, turns:.06, variation:.75 },
  'hand-thrown-ceramic': { load:'clay', pressure:.045, turns:.08, alignment:.1 },
  'weathered-stone': { load:'stone', pressure:.05, turns:.02, alignment:.55 },
  'silk-lock': { load:'tissue', pressure:.035, turns:.18, variation:.38 },
});
const allowed = new Set(['preset','load','pressure','seed','turns','hand','alignment','variation','detail']);

export function resolveFormBrush(input) {
  if (input === undefined) return null;
  const b = typeof input === 'string' ? {preset:input} : input;
  if (!b || typeof b !== 'object' || Array.isArray(b)) throw new Error('expected a preset name or brush object');
  for (const key of Object.keys(b)) if (!allowed.has(key)) throw new Error('unknown brush option '+key);
  if (b.preset !== undefined && (typeof b.preset !== 'string' || !Object.hasOwn(BRUSH_PRESETS,b.preset))) throw new Error('unknown brush preset '+b.preset);
  const cfg = {load:'flute', turns:.42, pressure:.12, detail:'standard', ...BRUSH_PRESETS[b.preset], ...b};
  if (typeof cfg.load !== 'string' || !Object.hasOwn(FORM_LOADS,cfg.load)) throw new Error('unknown brush load');
  if (!['standard','fine'].includes(cfg.detail)) throw new Error('detail must be standard or fine');
  if (!Number.isFinite(cfg.pressure) || cfg.pressure<0 || cfg.pressure>.35) throw new Error('pressure must be in [0, 0.35]');
  if (!Number.isFinite(cfg.turns) || Math.abs(cfg.turns)>2) throw new Error('turns must be in [-2, 2]');
  const sample = formBrush(cfg);
  if (!cfg.pressure) return null;
  const lanes = FORM_LOADS[cfg.load][0];
  const density = cfg.detail==='fine' ? 6 : 4;
  return {
    sample, sides: Math.max(36,lanes*density),
    steps: Math.ceil(Math.max(7, lanes*Math.abs(cfg.turns))*density),
  };
}

// Preserve every authored path vertex. Intermediate rings follow distance,
// so adding a vertex to a straight segment cannot reverse the winding.
export function brushGrid(spec, kind, brush) {
  const lathe = kind==='lathe';
  const sides = Math.max(brush.sides, (lathe ? spec.samples : spec.sides) || 0);
  const fail = () => { throw new Error('brush exceeds the 16384 face budget; reduce detail, turns or path samples'); };
  if (!Number.isInteger(sides) || sides>1024) fail();
  if (lathe) {
    const steps=Math.max(brush.steps,spec.crossSections||0);
    if (!Number.isInteger(steps) || steps>256 || (steps+2)*sides>16384) fail();
    return {sides,steps};
  }
  const points=spec.path;
  if ((points.length+1)*sides>16384) fail();
  const lengths=points.slice(1).map(([x,y,z],i)=>{
    const p=points[i];
    return Math.hypot(x-p[0],y-p[1],z-p[2]);
  });
  if (lengths.some(d=>d<=1e-9 || !Number.isFinite(d))) throw new Error('remove duplicate or invalid path points');
  const total=lengths.reduce((a,b)=>a+b,0);
  const path=[points[0]], fractions=[0];
  let distance=0;
  lengths.forEach((d,i)=>{
    const n=Math.ceil(d/total*brush.steps);
    if ((path.length+n+1)*sides>16384) fail();
    for (let j=1;j<=n;j++) {
      path.push(j===n ? points[i+1] : points[i].map((x,k)=>x+(points[i+1][k]-x)*j/n));
      fractions.push((distance+d*j/n)/total);
    }
    distance+=d;
  });
  fractions[fractions.length-1]=1;
  return {sides,path,fractions};
}

export function validateFormBrush(spec, kind, at) {
  if (spec.brush===undefined) return [];
  try {
    const brush=resolveFormBrush(spec.brush);
    if (brush) brushGrid(spec,kind,brush);
    return [];
  } catch (e) {
    return [at+'.brush: '+e.message];
  }
}
