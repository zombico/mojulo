import { taijiOrbit, taijiRate } from './taiji-field.js';
import { resolveTaijiPreset } from './taiji-presets.js';

const branchKeys = ['axis','radius','height','turns','chirality','shear','band','width','branches'];
const options = new Set([...branchKeys,'preset','appearance','id','at','path','period','follow','offset','start','duration',
  'lift','dust','leaves','seed','influence']);

// The world recipe keeps the original words, the page gets validated numeric inputs.
export function readWorldTaiji(list, at = 'taijiFields') {
  if (list === undefined) return [];
  if (!Array.isArray(list) || list.length > 8) throw new Error(at + ' must be an array of at most 8 currents');
  const ids = new Set();
  let segments = 0;
  return list.map((f, index) => {
    const fail = msg => { throw new Error(at + '[' + index + '].' + msg); };
    if (!f || typeof f !== 'object' || Array.isArray(f)) fail('expected a field object');
    for (const key of Object.keys(f)) if (!options.has(key)) fail('unknown control ' + key);
    if (typeof f.id !== 'string' || !f.id.trim() || f.id.length > 80 || ids.has(f.id)) fail('id must be a unique name (1–80 characters)');
    ids.add(f.id);
    f = resolveTaijiPreset(f,fail);
    const point = p => Array.isArray(p) && p.length === 3 && p.every(n => Number.isFinite(n) && Math.abs(n) <= 1e7);
    const read = (key, base, min, max, integer = false) => {
      const v = f[key] === undefined ? base : f[key];
      if (!Number.isFinite(v) || (integer && !Number.isInteger(v)) || v < min || v > max)
        fail(key + ' must be ' + (integer ? 'an integer ' : '') + 'in ' + min + '…' + max);
      return v;
    };
    if (['at','path','follow'].filter(k => f[k] !== undefined).length !== 1) fail('choose exactly one of at, path or follow');
    if (f.at !== undefined && !point(f.at)) fail('at must be [x,y,z]');
    if (f.path !== undefined && (!Array.isArray(f.path) || f.path.length < 2 || f.path.length > 32 || !f.path.every(point)))
      fail('path requires 2–32 [x,y,z] points');
    if (f.period !== undefined && !f.path) fail('period needs a path');
    if (f.follow !== undefined && (typeof f.follow !== 'string' || !f.follow.trim() || f.follow.length>80)) fail('follow must name a body');
    if (f.offset !== undefined && (!f.follow || !point(f.offset))) fail('offset requires follow and [x,y,z]');
    const duration = f.duration ?? 'continuous';
    if (f.duration === null) fail('duration must be continuous or seconds');
    function shape(node, parent, where) {
      if (++segments > 8) fail(where+'more than 8 current segments including branches');
      if (!node || typeof node !== 'object' || Array.isArray(node)) fail(where+'expected a branch object');
      if (parent) for (const key of Object.keys(node))
        if (!branchKeys.includes(key)) fail(where+'unknown branch control '+key);
      const axis = node.axis === undefined && !parent ? [0,0,1] : node.axis;
      if (!point(axis) || Math.hypot(...axis)<1e-6) fail(where+'axis must be a nonzero direction');
      const chirality = node.chirality === undefined ? parent?.chirality ?? 'right' : node.chirality;
      if (!['left','right'].includes(chirality)) fail(where+'chirality must be right or left');
      const knob = (key,base,min,max) => {
        const n = node[key] === undefined ? parent?.[key] ?? base : node[key];
        if (!Number.isFinite(n) || n<min || n>max) fail(where+key+' must be '+min+'…'+max);
        return n;
      };
      const result = {axis,chirality,radius:knob('radius',2,.05,100),height:knob('height',4,.05,100),
        turns:knob('turns',.38,0,4),shear:knob('shear',.32,0,1),
        band:knob('band',.54,0,1),width:knob('width',.29,.01,1)};
      if (parent) Object.assign(result,{lift:parent.lift,influence:parent.influence});
      else Object.assign(result,{lift:read('lift',1,0,8),influence:f.influence});
      if (node.branches !== undefined) {
        if (!Array.isArray(node.branches) || !node.branches.length || node.branches.length>7)
          fail(where+'branches must contain 1–7 segments');
        result.branches=node.branches.map((child,i)=>shape(child,result,where+'branches['+i+'].'));
      }
      return result;
    }
    if (duration !== 'continuous') read('duration', 0, .05, 86400);
    const dust = read('dust', 128, 0, 512, true), leaves = read('leaves', 0, 0, 80, true);
    const gains = f.influence;
    if (gains !== undefined) {
      if (!gains || typeof gains !== 'object' || Array.isArray(gains)) fail('influence must be a material map');
      for (const [key, gain] of Object.entries(gains))
        if (!['grass','cloth','water','dust','leaves','fire','fountain','debris'].includes(key) || !Number.isFinite(gain) || gain<0 || gain>1)
          fail('influence.'+key+' must name a material and be 0 to 1');
    }
    if (!dust && !leaves && !Object.values(gains??{}).some(Boolean))
      fail('set positive dust, leaves or influence');
    return {
      ...f, ...shape(f,null,''), duration, dust, leaves, start:read('start',0,0,86400),
      seed:read('seed',27,0,4294967295,true), ...(f.path ? {period:read('period',8,.1,86400)} : {}),
    };
  });
}

// Self-contained for offline emission. Paths travel out and back at uniform arc speed.
// Positions are evaluated at absolute seconds, without integrating frame deltas.
export function makeWorldTaiji(f, rate = taijiRate, orbit = taijiOrbit) {
  const unit = v => { const n = Math.hypot(...v); return v.map(x => x/n); };
  // A child's base sits at its parent's tip. Use a common frame at the seam
  // and blend to the child's own cross section over its first quarter.
  const segments=[];
  function build(node, parent=null) {
    const w=unit(node.axis);
    const u=unit(Math.abs(w[2])>.9 ? [w[2],0,-w[0]] : [-w[1],w[0],0]);
    const v=[w[1]*u[2]-w[2]*u[1], w[2]*u[0]-w[0]*u[2], w[0]*u[1]-w[1]*u[0]];
    const base=parent ? parent.base.map((x,k)=>x+parent.w[k]*parent.node.height) : [0,0,0];
    const turns=(node.chirality==='left'?-1:1)*2*Math.PI*node.turns;
    const segment={node,parent,base,u,v,w,turns};
    segments.push(segment);
    segment.children=node.branches?.map(child=>build(child,segment));
    return segment;
  }
  const root=build(f);
  const distances = [0];
  if (f.path) for (let j=1;j<f.path.length;j++)
    distances.push(distances[j-1]+Math.hypot(...f.path[j].map((x,k)=>x-f.path[j-1][k])));
  function anchor(t, world) {
    if (t<0 || (f.duration !== 'continuous' && t>=f.duration)) return null;
    if (f.at) return f.at;
    if (f.follow) {
      const actor = world?.byId?.[f.follow];
      const p = actor?.transform?.pos ?? actor?.pos;
      if (!p || actor.gone || actor.dormant || !Number.isFinite(p[0]+p[1]+p[2])) return null;
      return [0,1,2].map(i=>p[i]+(f.offset?.[i]??0));
    }
    const d = (1-Math.abs(2*(t%f.period)/f.period-1))*distances.at(-1);
    const j = distances.findIndex(x=>x>=d);
    if (j<=0) return f.path[0];
    const s = (d-distances[j-1])/(distances[j]-distances[j-1]);
    return f.path[j].map((x,k)=>f.path[j-1][k]*(1-s)+s*x);
  }
  let state=f.seed;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  // Assign each tracer one complete route. No extra particles per fork.
  const seeds=Array.from({length:f.dust+f.leaves},(_,i)=>{
    const r=Math.sqrt(random()), angle=random()*Math.PI*2;
    const drag=i<f.dust?1:.58;
    const z=random(), rise=f.lift*drag*(.76+.24*random());
    const route=[];
    let length=0, segment=root, choice=i<f.dust?i:i-f.dust;
    while(segment) {
      const {node,turns,children}=segment;
      const speed=drag*rate(turns,r,node.shear,node.band,node.width);
      route.push({segment,speed,start:length});
      length+=node.height;
      if (!children) break;
      segment=children[choice%children.length];
      choice=Math.floor(choice/children.length);
    }
    return {x:r*Math.cos(angle),y:r*Math.sin(angle),z,rise,length,route};
  });
  function write(seconds,world,positions,p=anchor(seconds-f.start,world)) {
    const t=seconds-f.start;
    if (!p) return false;
    for (let i=0;i<seeds.length;i++) {
      const s=seeds[i], distance=s.length*((s.z+s.rise*t/s.length)%1);
      let leg=s.route[0], angle=leg.speed*t;
      // Correct the spin only for time spent beyond each junction. This keeps
      // phase continuous even when the two rotations have opposite signs.
      for (let j=1;j<s.route.length && distance>=s.route[j].start;j++) {
        const next=s.route[j];
        angle+=(next.speed-leg.speed)*(s.rise ? (distance-next.start)/s.rise : t);
        leg=next;
      }
      const {node,base,u,v,w,parent}=leg.segment;
      const [x,y]=orbit(s.x,s.y,angle), h=distance-leg.start;
      const a=Math.min(1,4*h/node.height), blend=a*a*(3-2*a);
      for (let k=0;k<3;k++) {
        let offset=node.radius*(x*u[k]+y*v[k]);
        if (parent && a<1) {
          const before=parent.node.radius*(x*parent.u[k]+y*parent.v[k]);
          offset=before+(offset-before)*blend;
        }
        positions[3*i+k]=p[k]+base[k]+offset+h*w[k];
      }
    }
    return true;
  }
  return {write,anchor,axis:root.w,segments,seeds};
}
