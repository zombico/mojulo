import { taijiRate, taijiOrbit } from './taiji-field.js';

// A wake is a layer of a status look. It can be used without a coat, aura or any
// other decoration. Numbers select a response, not damage or gameplay forces.
export const POWER_WAKES = Object.freeze(['burst', 'spiral', 'twin', 'gather']);

export function readPowerWake(value, where = 'wake') {
  const spec = typeof value === 'string' ? { mode: value } : value;
  if (!spec || !POWER_WAKES.includes(spec.mode)) throw new Error(where+'.mode must be '+POWER_WAKES.join(', '));
  const limits = { strength: [.08, 1.5], hold: [0, 8], dust: [0, 240], leaves: [0, 80] };
  const out = { mode: spec.mode, strength: 1, hold: 1.2, spin: 1, dust: spec.mode === 'gather' ? 144 : 88, leaves: 0 };
  for (const [key, v] of Object.entries(spec)) {
    if (key === 'mode') continue;
    if (key === 'spin') {
      if (v !== 1 && v !== -1) throw new Error(where+'.spin must be 1 or -1');
    } else {
      if (!Object.hasOwn(limits,key)) throw new Error(where+' has no option '+key);
      const [lo,hi] = limits[key];
      if (!Number.isFinite(v) || v < lo || v > hi || ((key==='dust'||key==='leaves') && !Number.isInteger(v)))
        throw new Error(where+'.'+key+' must be '+lo+' to '+hi);
    }
    out[key]=v;
  }
  return out;
}

// Inject dependencies explicitly so offline worlds never need a module loader.
export const powerWake = spec => compileWake(spec,taijiRate,taijiOrbit);
export function powerWakeSource() {
  return '(spec=>('+compileWake.toString()+')(spec,'+taijiRate.toString()+','+taijiOrbit.toString()+'))';
}
function compileWake(spec,rateAt,orbit) {
  const {mode,hold,spin}=spec;
  const pair=mode==='twin', swirl=pair||mode==='spiral';
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  function sample(r,h,t) {
    const k=r.kind, a=h.gain*(spec.gains?.[k] ?? 1), leaf=k==='leaf', stone=k==='loose';
    if (!a || (leaf && !spec.leaves)) return {x:0,y:0,z:0};
    const age=Math.max(0,t-hold), charge=hold>0?ease(t/hold):1;
    const gather=mode==='gather' && !stone;
    const pull=gather ? charge*Math.exp(-age*7) : 0;
    const release=!swirl && age>0;
    const force=swirl?charge*Math.exp(-age*2.7):0;
    const side=pair && h.rx<0?-1:1;
    const offset=pair?side*1.13:0, dx=h.rx-offset, dy=h.ry;
    const d2=dx*dx+dy*dy, d=Math.max(.1,Math.sqrt(d2));
    // Vayo's Lamb-Oseen turn rate. The two cores turn in opposite senses.
    const core=pair ? .74:.92;
    const rate=spin*side*(pair?3.6:5)*(1-Math.exp(-d2/(core*core)))/Math.max(1e-6,d2);
    const travel=hold>0?Math.min(t,hold)**2/(2*hold):0;
    const gradient=rateAt(1,d,spec.shear,core,.5*core);
    const phi=rate*gradient*(travel+(1-Math.exp(-3*age))/3);
    const decay=1-ease((age-1.45)/.6);
    if (k==='dust'||leaf||stone) {
      const f=Math.min(1,a*1.1), flight=stone ? .71:1.43, u=Math.min(1,age/flight);
      const out=release?(1-(1-u)**(stone?5:3))*decay:0;
      const kick=(stone ? .58:2.34)*out*a*(.66+.53*(r.k ?? .5));
      const loft=stone?0:force*(.76+.24*Math.sin(phi+(r.phase||0)))+.72*pull;
      const theta=swirl&&!stone?phi*f*decay:0;
      const radius=1-f*(.8*pull+(stone?0:.17*force));
      const [x,y]=orbit(dx,dy,theta,radius);
      return {
        x:x-dx+kick*h.dx,
        y:y-dy+kick*h.dy,
        z:(stone ? .48:1.35*(spec.lift??1))*a*(loft+(release?4*u*(1-u):0))
      };
    }
    if(k==='water'){
      const ring=release?Math.sin(23*age)*Math.exp(-3*age):0;
      const wave=(force+pull)*Math.sin(5*d-7*t+(swirl?2*side*spin*Math.atan2(dy,dx):0));
      return {x:0,y:0,z:.19*a*(ring+wave)*decay};
    }
    const cloth=k==='cloth';
    const shock=release?(1-Math.exp(-19*age))*Math.exp(-3.6*age)*2.45:0;
    const swing=release?Math.sin(age*(cloth?13:10))*Math.exp(-age*(cloth?4:3.5)):0;
    const radial=(shock+.64*swing-1.32*pull)*a*decay;
    const tangential=spin*side*gradient*force*a*1.68*(1+.18*Math.sin(5*t+d))*decay;
    const scale=cloth?1.35:1;
    return {x:scale*(radial*h.dx-tangential*dy/d),y:scale*(radial*h.dy+tangential*dx/d),z:0};
  }
  // Includes time of flight to the furthest water probe.
  return {life:hold+Math.max(4,2.1+(spec.radius??0)/3.6),radius:spec.radius,sample};
}
