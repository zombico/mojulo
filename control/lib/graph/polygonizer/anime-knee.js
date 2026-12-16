import { bridge } from './hip-stitch.js';

const round = x => Math.round(x * 1e6) / 1e6;

// Replace the overlapping ends by a short kneecap carried by the existing
// half-angle fold. Leave the thigh and calf profiles outside the bend alone.
export function withAnimeKnees(recipe) {
  const parts = { ...recipe.parts }, folds = { ...recipe.rig.folds };
  const pins = Object.values(parts).map(p => p.pin?.face).filter(Boolean);
  for (const side of ['R','L']) {
    const fold = 'kneeFold'+side, joint = recipe.rig.joints['knee'+side]?.at;
    const upper = 'thigh'+side, lower = 'shank'+side;
    if (!joint || !folds[fold] || parts[lower]?.sharedKnee) continue;
    const pair = [upper,lower].map((name,i) => {
      const part = parts[name], rows = part?.stations;
      if (!rows || rows.length < 2) return null;
      const [a,b] = i ? rows.slice(0,2) : rows.slice(-2);
      const end = i ? a : b, far = i ? b : a, band = a.id+'-'+b.id;
      if (part.bind?.blend?.[end.id]?.[fold] !== 1 || !end.points.front || !end.points.back ||
          pins.some(id => id.startsWith(name+'/'+band+'.'))) return null;
      return { name, part, end, far, band, sign: i ? -1 : 1 };
    });
    if (pair.some(p => !p)) continue;
    const radius = pair.reduce((sum,{end}) => sum + (end.points.front[1]-end.points.back[1])/4,0);
    if (!(radius > 0)) continue;
    folds[fold] = { ...folds[fold], push: round(.22*radius) };
    for (const { name, part, end, far, band, sign } of pair) {
      const rim = {}, arc = {}, blend = { ...part.bind.blend };
      const centre = joint.map((_,i) => part.slots.reduce((sum,k) => sum+end.points[k][i],0)/part.slots.length);
      const t = .36;
      for (const slot of part.slots) {
        const p = end.points[slot], q = far.points[slot];
        const front = Math.max(-1,Math.min(1,(p[1]-centre[1])/radius));
        // Keep more height over the patella than in the crease behind it.
        rim[slot] = [round(joint[0]+p[0]-centre[0]), round(joint[1]+radius*front*(front>0?1.04:.96)),
          round(joint[2]+sign*radius*(front < 0 ? .20+.18*front : .20+.125*front))];
        arc[slot] = rim[slot].map((v,i) => round(v+t*(q[i]-v)));
        // The inner corners follow the hinge longer to keep the crease
        // from folding over the side wall when the calf meets the thigh.
        const share = slot === 'back' ? .10 : front < 0 ? .39 : .52;
        blend['stKneeArc.'+slot] = { [fold]: share, [name]: round(1-share) };
      }
      const row = { id: 'stKneeArc', u: end.u+t*(far.u-end.u), points: arc };
      const edge = { ...end, points: rim }, stations = part.stations.slice();
      const span = sign > 0 ? [far,row,edge] : [edge,row,far];
      stations.splice(sign > 0 ? stations.length-2 : 0,2,...span);
      const bandGroups = { ...part.bandGroups };
      if (bandGroups[band]) {
        for (let i=1;i<span.length;i++) bandGroups[span[i-1].id+'-'+span[i].id] = bandGroups[band];
        delete bandGroups[band];
      }
      parts[name] = { ...part, stations, bandGroups, bind: { ...part.bind, blend }, sharedKnee: true };
    }
  }
  return { ...recipe, parts, rig: { ...recipe.rig, folds } };
}

// Keep the original part addresses for pins. The assembled surface uses the
// same unequal-loop triangulation as the ankle, before body subdivision.
export function stitchKnees(mesh, parts, index) {
  const caps = new Set(), strips = [];
  for (const s of ['R','L']) {
    const upper = 'thigh'+s, lower = 'shank'+s;
    if (!parts[upper]?.sharedKnee || !parts[lower]?.sharedKnee) continue;
    const loop = (part,i) => parts[part].slots.map(k => index[part+'/'+parts[part].stations.at(i).id+'.'+k]);
    const top = loop(upper,-1), bottom = loop(lower,0);
    if (top.includes(undefined) || bottom.includes(undefined)) continue;
    caps.add(index[upper+'/tip']);
    caps.add(index[lower+'/back']);
    // Match the painted band on the incident edge, including exposed skin
    // beneath shorts when the underlying leg material is still Bottom.
    const edgeGroups = new Map();
    for (const [name,ring,i] of [[upper,top,-2],[lower,bottom,0]]) {
      const part = parts[name], rows = part.stations;
      const band = rows.at(i).id+'-'+rows.at(i+1).id;
      ring.forEach((v,k) => {
        const slot = Math.min(k,ring.length-1-k);
        edgeGroups.set(v,{ next: ring[(k+1)%ring.length], group: part.bandGroups?.[band]?.[slot] ?? part.group });
      });
    }
    for (const [i,tri] of bridge(mesh.vertices,top,bottom).entries()) {
      const v = tri.find(v => tri.includes(edgeGroups.get(v).next));
      strips.push({ id: upper+'/knee.'+i, tri, group: edgeGroups.get(v).group });
    }
  }
  if (!strips.length) return mesh;
  const faces = [], faceIds = [], groups = [];
  mesh.faces.forEach((tri,i) => {
    if (tri.some(v => caps.has(v))) return;
    faces.push(tri); faceIds.push(mesh.faceIds[i]); groups.push(mesh.groups[i]);
  });
  for (const { id, tri, group } of strips) {
    faces.push(tri); faceIds.push(id); groups.push(group);
  }
  return { ...mesh, faces, faceIds, groups };
}
