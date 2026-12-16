// Sample axial roll separately from wrist flexion. Use the same distance
// along the shaft for skin and fitted layers, regardless of their row IDs.
export function withAnimeWrists(recipe) {
  const { rig } = recipe;
  const parts = { ...recipe.parts };
  const joints = { ...rig.joints }, bones = [...rig.bones], hands = { ...rig.hands };
  for (const s of ['R', 'L']) {
    const arm = 'foreArm'+s, palm = 'hand'+s, elbow = 'elbow'+s, wrist = 'wrist'+s;
    const h = hands[s], a = joints[elbow]?.at, b = joints[wrist]?.at;
    if (!a || !b || h?.carrier !== arm || h.rollMarkers || !parts[arm]?.bind?.blend) return recipe;
    const axis = b.map((x,i) => x-a[i]), length = Math.hypot(...axis);
    if (!length) return recipe;
    const roll = [arm], rollMarkers = {};
    for (let i = 1; i <= 3; i++) {
      const id = 'foreRoll'+i+s, marker = id+'Aim';
      joints[marker] = { at: b.map((x,j) => x + .1*length*h.axes.flex[j]), rides: arm };
      rollMarkers[marker] = i/3;
      bones.push({ id, head: elbow, tail: wrist, aux: [wrist, marker] });
      roll.push(id);
    }
    hands[s] = { ...h, rollMarkers };
    const position = row => {
      const pts = Object.values(row.points);
      return pts.reduce((sum,p) => sum + axis.reduce((v,x,i) => v+x*(p[i]-a[i]),0),0) / (pts.length*length*length);
    };
    const weights = (src, t) => {
      if (!src[arm]) return src;
      // Keep the elbow rotor still. Finish the turn just before the wrist.
      const f = 3*Math.max(0, Math.min(1, (t-.13)/.82));
      const lo = Math.min(2, Math.floor(f)), frac = f-lo;
      // Preserve the four-influence export budget on a fully weighted row.
      const out = { ...src };
      delete out[arm];
      if (Object.keys(out).length === 3) return { ...out, [roll[Math.round(f)]]: src[arm] };
      if (frac < 1) out[roll[lo]] = src[arm]*(1-frac);
      if (frac > 0) out[roll[lo+1]] = src[arm]*frac;
      return out;
    };
    for (const [name, part] of Object.entries(parts)) {
      if (![arm,palm].includes(part.bind?.bone) || !part.stations?.length) continue;
      const blend = { ...part.bind.blend };
      for (const row of part.stations) {
        const t = position(row);
        const src = blend[row.id] ?? { [part.bind.bone]: 1 };
        if (src[arm]) blend[row.id] = weights(src,t);
        for (const slot of part.slots) {
          const key = row.id+'.'+slot;
          if (blend[key]) blend[key] = weights(blend[key],t);
        }
      }
      for (const [cap,row] of [['back',part.stations[0]],['tip',part.stations.at(-1)]]) {
        const src = blend[cap] ?? { [part.bind.bone]: 1 };
        if (src[arm]) blend[cap] = weights(src,position(row));
      }
      // A thin glove has more rows than the smoothed arm beneath it.
      // Allow clearance between the fixed cuff and wrist edges.
      let stations = part.stations;
      if (name.endsWith('_'+arm) && parts[name.slice(0,-arm.length)+palm] && stations.length > 2) {
        stations = stations.map((row,i) => {
          if (!i || i === stations.length-1) return row;
          const u = i/(stations.length-1);
          const scale = 1 + .085*4*u*(1-u);
          const pts = Object.values(row.points);
          const centre = b.map((_,j) => pts.reduce((sum,p) => sum+p[j],0)/pts.length);
          const points = Object.fromEntries(Object.entries(row.points).map(([k,p]) =>
            [k, p.map((x,j) => centre[j]+scale*(x-centre[j]))]));
          return { ...row, points };
        });
      }
      // Tuck the overlapping palm root into the forearm. Its raised rim
      // otherwise reads as a cuff, particularly on a narrow forearm.
      if (name === palm && part.group === 'Skin' && stations.length >= 3) {
        // Ease out of the wrist, then round the outside of the knuckle
        // arc. Preserve the thumb pad and all digit attachment points.
        const scales = stations.length === 4 ? [0.75, 0.87, 0.97, 0.95] : [0.75];
        stations = stations.map((row, i) => {
          if (!scales[i]) return row;
          const rim = Object.entries(row.points);
          const centre = b.map((_,j) => rim.reduce((sum,[,p]) => sum+p[j],0)/rim.length);
          const points = Object.fromEntries(rim.map(([key,p]) => {
            const scale = i === 3 && (key === 'sideL' || key === 'sideR') ? 0.90 : scales[i];
            return [key, p.map((x,j) => centre[j] + (x-centre[j]) * scale)];
          }));
          return { ...row, points };
        });
      }
      parts[name] = { ...part, stations, bind: { ...part.bind, blend } };
    }
  }
  return { ...recipe, parts, rig: { ...rig, bones, joints, hands } };
}
