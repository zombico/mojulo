// The standing mesh is already folded. Each feather changes angle relative
// to its arm when it opens, so a single shoulder weight cannot unfold it.
// Derive rigid frames from the very same rays that generated the surface.
import { buildWing, planeAt } from './wing.js';
import { add, sub, mul, unit, cross, mv, mm, rotX, rotY } from './vec.js';
import { speciesParams, SPECIES } from './species.js';

const transpose = m => m[0].map((_,i) => m.map(row => row[i]));
const mirror = ([x,y,z], sign) => [sign*x,y,z];

function layout(wing, fold) {
  const w = buildWing(wing, [0,0,0], fold);
  const normal = planeAt(wing, [0,0,0], fold)([0,0,1]);
  const axes = new Map(), points = [];
  function axis(key, a, b) {
    axes.set(key, { a, b, normal });
  }
  for (const b of w.bones) axis(b.id,b.head,b.tail);
  const feathers = new Map();
  for (const r of w.rays) {
    if (wing.surface !== 'vanes') continue;
    // A covert and its underlying flight feather share an anchor and angle.
    const key = 'fan' + wing.rays.findIndex(q => q.bone === r.bone && q.at === r.at &&
      q.angle === r.angle && q.foldAngle === r.foldAngle);
    feathers.set(r.kind + r.i,key);
    if (!axes.has(key)) {
      const p = w.parts[r.kind + r.i].points;
      axis(key,p.back,p.tip);
    }
  }
  if (w.parts.membrane) {
    const p = w.parts.membrane.points, n = wing.membrane.along.length;
    for (let i=0; i<w.bind.membrane.length; i++) {
      const mid = j => mul(add(p['st'+i+'.s'+j],p['st'+i+'.s'+(2*n-1-j)]),.5);
      axis('web'+i,mid(0),mid(n-1));
    }
  }
  // wearWings flattens the sorted component meshes in this order.
  for (const name of Object.keys(w.parts).sort()) {
    const part = w.parts[name];
    const key = feathers.get(name) ?? (name.startsWith('vein') ? 'web'+part.ray : name.replace(/^claw/,'digit'));
    for (const pk of Object.keys(part.points)) {
      const row = pk === 'tip' ? w.bind.membrane?.length-1 : Number(/^st(\d+)/.exec(pk)?.[1] ?? 0);
      points.push(name === 'membrane' ? 'web'+row : key);
    }
  }
  return { axes, points };
}

function frame(axis, sign, rot, scale) {
  const turn = p => mv(rot,mirror(p,sign));
  const x = unit(turn(sub(axis.b,axis.a))), y = unit(cross(turn(axis.normal),x));
  return { basis: [x,y,cross(x,y)], a: mul(turn(axis.a),scale), b: mul(turn(axis.b),scale) };
}

export function flightWings(id, mesh, skin, bones) {
  if (!['avian','chiropteran'].includes(SPECIES[id]?.family) || !mesh.parts.wingR || !mesh.parts.wingL) return;
  const p = speciesParams(id), { wing, fold=1, pitch=0, scale=p.scale ?? 1 } = p.wings;
  const rest = layout(wing,fold), cache = new Map(), extra = [];
  const byKey = new Map(), index = new Map(bones.map((b,i) => [b.id,i]));
  const bound = { joints: skin.joints.slice(), weights: skin.weights.slice(), dominant: skin.dominant.slice() };
  for (const sign of [1,-1]) {
    const side = sign===1 ? 'R' : 'L', root = wing.arm[0].id + side;
    const joint = bones[index.get(root)];
    for (const [key,axis] of rest.axes) {
      const base = frame(axis,sign,rotX(pitch*Math.PI/180),scale);
      const name = 'flight.'+key+side;
      byKey.set(key+side,bones.length+extra.length);
      extra.push({ id:name, head:add(joint.head,base.a), tail:add(joint.head,base.b),
        base, key, sign, root, parent:joint.parent });
    }
  }
  if (bones.length+extra.length>256) throw new Error('Flight rig exceeds byte joint range');
  // The tiny pin carriers live inside the shoulders. If the elbow shares
  // their weights it pulls each carrier into a second, spear-shaped wing.
  const cores = new Map(extra.map(b => ['wingCore'+b.root.slice(-1), index.get(b.parent)]));
  for (let i=0;i<mesh.pointIds.length;i++) {
    const match = /^wing([RL])\/v(\d+)$/.exec(mesh.pointIds[i]);
    const core = cores.get(mesh.provenance[i].part);
    if (!match && core === undefined) continue;
    const j = core ?? byKey.get(rest.points[Number(match[2])] + match[1]);
    if (j === undefined) throw new Error('Wing vertex does not match the species fan');
    bound.joints[i] = [j,0,0,0];
    bound.weights[i] = [1,0,0,0];
    bound.dominant[i] = j;
  }
  function pose(f) {
    const out = { ...f.bones };
    if (f.stroke && !cache.has(f.stroke.fold)) cache.set(f.stroke.fold,layout(wing,f.stroke.fold).axes);
    for (const b of extra) {
      if (!f.stroke) {
        const parent = f.bones[b.parent];
        out[b.id] = { m:parent.m, head:add(parent.head,mv(parent.m,sub(b.head,bones[index.get(b.parent)].head))) };
        continue;
      }
      const a = cache.get(f.stroke.fold).get(b.key);
      const next = frame(a,b.sign,rotY(-b.sign*f.stroke.theta),scale);
      out[b.id] = { m:mm(transpose(next.basis),b.base.basis), head:add(f.bones[b.root].head,next.a) };
    }
    return out;
  }
  return { skin:bound, bones:[...bones,...extra], pose };
}
