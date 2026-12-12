import { add, sub, mul, norm, dot, unit, mv, mm, axisAngle } from './vec.js';

const transpose = m => m[0].map((_,i) => m.map(row => row[i]));
const clamp = x => Math.min(1, Math.max(0, x));
const smooth = x => clamp(x)**2 * (3 - 2*clamp(x));

// The linear average of two rotating surfaces shrinks the section at the
// joint by cos(angle/2). Rotate a shared section through the bend instead.
// These eight helpers exist only in the exported rig, never in the gait IK.
export function jointMotion(mesh, skin, bones, quaternion) {
  const index = new Map(bones.map((b,i) => [b.id,i]));
  const extra = [], segments = new Map(), roots = [];
  for (const side of ['R','L']) for (const fore of [true,false]) {
    const upper = bones[index.get((fore ? 'upperArm' : 'thigh') + side)];
    const lower = bones.find(b => b.parent === upper?.id && b.role);
    if (!upper || !lower) throw new Error('Sculpted motion needs four connected limbs');
    const length = norm(sub(upper.tail,upper.head));
    for (const child of [upper,lower]) {
      const root = child === upper;
      const helper = {
        id: 'joint.'+child.id, head:child.head, tail:child.tail, child, fore, root, length,
        side:side === 'R' ? 1 : -1, joint:bones.length+extra.length,
      };
      if (root) roots.push(helper);
      extra.push(helper);
      segments.set(child.id,helper);
    }
  }
  const bound = { joints: skin.joints.slice(), weights: skin.weights.slice(), dominant: skin.dominant.slice() };
  function assign(i, entries) {
    const top = entries.filter(([,w]) => w>0).sort((a,b) => b[1]-a[1]).slice(0,4);
    const total = top.reduce((sum,[,w]) => sum+w,0);
    const joints = [0,0,0,0], weights = [0,0,0,0];
    top.forEach(([j,w],k) => { joints[k]=j; weights[k]=w/total; });
    bound.joints[i] = joints;
    bound.weights[i] = weights;
    bound.dominant[i] = joints[0];
  }
  const ids = new Map(mesh.pointIds.map((id,i) => [id,i]));
  for (const [i,p] of mesh.vertices.entries()) {
    const part = mesh.provenance[i].part, h = segments.get(part);
    if (h) {
      const axis = sub(h.tail,h.head), t = dot(sub(p,h.head),axis)/dot(axis,axis);
      // Keep the buried caps anchored to the adjoining segments. The
      // distal half of a forearm or shin retains its original foot blend.
      if (t < -.01 && mesh.pointIds[i].endsWith('/back')) continue;
      if (!h.root && t >= .5) continue;
      if (h.root && mesh.pointIds[i].endsWith('/tip')) continue;
      const a = smooth(1-t/(h.root ? .64 : .48));
      const b = h.root ? smooth((t-.52)/.48) : 0;
      assign(i,[[h.joint,a],[h.joint+1,b],[index.get(part),1-a-b]]);
    } else if (part === 'torso' || part === 'neck') {
      // The side of the rib cage follows the scapula lightly. Fade out
      // before the spine, belly, mid-back and head.
      const entries = [];
      for (const root of roots) {
        if (p[0]*root.side<=0 || (!root.fore && part==='neck')) continue;
        const [x,y,z] = sub(p,root.head);
        const reach = root.length;
        const distance = Math.hypot(x, y, .8*z)/reach;
        const w = (root.fore ? .48 : .32)*smooth(1-distance/1.12)*smooth(Math.abs(p[0])/root.head[0]*root.side);
        if (w>0) entries.push([root.joint,w]);
      }
      if (!entries.length) continue;
      const left = 1-entries.reduce((s,[,w]) => s+w,0);
      assign(i,[...entries,...skin.joints[i].map((j,k) => [j,left*skin.weights[i][k]])]);
    }
  }
  // Carry pinned fur on the same three vertices as its root.
  for (const [name,part] of Object.entries(mesh.parts)) {
    const pin = part.pin;
    if (!pin || !(segments.has(pin.parent) || ['neck','torso'].includes(pin.parent))) continue;
    const weights = new Map();
    mesh.parts[pin.parent].faces[pin.face].forEach((id,k) => {
      const i = ids.get(id);
      bound.joints[i].forEach((j,n) => weights.set(j,(weights.get(j) ?? 0)+pin.weights[k]*bound.weights[i][n]));
    });
    for (const id of Object.keys(part.points)) assign(ids.get(name+'/'+id),[...weights]);
  }
  function pose(f) {
    const out = { ...f.bones };
    for (const h of extra) {
      const parent = out[h.child.parent], child = out[h.child.id];
      const q = quaternion(mm(child.m,transpose(parent.m)));
      const angle = 2*Math.acos(clamp(q[3]));
      const fraction = h.root ? (h.fore ? .32 : .24) : .5;
      const m = angle < 1e-7 ? parent.m : mm(axisAngle(unit(q.slice(0,3)),angle*fraction),parent.m);
      // A reaching forelimb draws the blade forward. The thigh swells
      // outwards under compression. Scale both by the limb, not world size.
      const axis = unit(sub(h.tail,h.head));
      const swing = sub(mv(child.m,axis),mv(parent.m,axis));
      const slide = h.root && h.fore ? mul(swing,.17*h.length) : [0,0,0];
      const bulge = h.length*(h.root ? .055 : .025)*Math.min(1,angle*angle);
      const offset = add(slide,mv(parent.m,[h.side*bulge,0,0]));
      out[h.id] = { head:add(child.head,offset), m };
    }
    return out;
  }
  return { skin:bound, bones:[...bones,...extra], pose };
}
