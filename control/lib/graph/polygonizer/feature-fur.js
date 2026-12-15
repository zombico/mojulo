// Rest-space coat colour in the same sRGB multiplier format as faceTint.
// The pile runs down the chest, out across the cheeks and along the tail.
// Only the rest mesh is sampled, so the nap follows skinning in every clip.
const clamp = x => Math.min(1, Math.max(0, x));
const ease = x => { const t = clamp(x); return t*t*(3-2*t); };
const colour = hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16));
const layers = new Set(['skin', 'brush', 'coatMask', 'coatMantle', 'coatRings']);
const tones = ['Body', 'Belly', 'Patch'];

export function featureFur(plan, mesh, palette) {
  if (plan?.mascot?.coat !== 'grande') return null;
  if (!tones.every(g => /^#[0-9a-f]{6}$/i.test(palette?.[g]))) return null;
  const rgb = Object.fromEntries(tones.map(g => [g, colour(palette[g])]));
  const { vertices: V, faces: F, groups, provenance } = mesh;
  const neck = plan.rig?.joints?.neckHub?.at?.[2], scale = plan.mascot.headR;
  if (!Number.isFinite(neck) || !(scale > 0)) return null;
  const normals = [], zones = [], rim = new Set();
  // Area-weighted normals independent of the paint seams. Coat side walls
  // locate the cut edge but should not turn the fur normal through 90°.
  const parts = F.map(([i]) => provenance[i].part);
  F.forEach((tri, fi) => {
    if (!layers.has(parts[fi]) || !Object.hasOwn(rgb, groups[fi])) return;
    if (parts[fi] !== 'skin' && tri.some(i => provenance[i].slot.startsWith('w'))) {
      for (const i of tri) rim.add(i);
      return;
    }
    const [a,b,c] = tri.map(i => V[i]);
    const x = b[0]-a[0], y = b[1]-a[1], z = b[2]-a[2];
    const u = c[0]-a[0], v = c[1]-a[1], w = c[2]-a[2];
    for (const i of tri) {
      const n = normals[i] ??= [0,0,0];
      n[0] += y*w-z*v; n[1] += z*u-x*w; n[2] += x*v-y*u;
      zones[i] = (zones[i] || 0) | (1 << tones.indexOf(groups[fi]));
    }
  });

  const root = plan.rig?.joints?.tailRoot?.at?.[1];
  const mid = plan.rig?.joints?.tailMid?.at?.[1];
  function shade(i, group) {
    const p = V[i], x = Math.abs(p[0])/scale, y = p[1]/scale, z = (p[2]-neck)/scale;
    const n = normals[i] || [0,0,0], len = Math.hypot(...n) || 1;
    const up = n[2]/len, side = Math.abs(n[0])/len, back = -n[1]/len;
    const head = ease((z+.16)*3.2), tail = ease(-y-1);
    const across = x + .32*y, cheek = z + .36*x - .12*y;
    const flow = (1-tail)*((1-head)*across + head*cheek) + tail*(x+.6*z);
    const grain = .038*Math.sin(21*flow + 1.2*Math.sin(5*x+3*z)) +
      .023*Math.sin(35*flow + 3*y + 2*z);
    const cream = group === 'Belly', dark = group === 'Patch';
    // Warm guard-hair tips along the upper and rear contours. A painted
    // edge light survives export without a camera or an extra material.
    const light = ease((.74*up + .55*side + .45*back - .31)/.65);
    const shade = ease(-up)*.15 + .13*Math.exp(-((z+.10)**2)/.045)*(1-tail);
    const value = (cream ? .98 : dark ? 1.08 : 1.02) + grain*(cream ? .24 : 1) - shade + .07*up;
    const tips = light*(cream ? .06 : dark ? .42 : .34);
    // Carry the dark mantle into the brush. Fade along the first joint,
    // feathering the transition across tufts before the first dark ring.
    const mantle = provenance[i].part === 'brush' && root > mid
      ? 1 - ease(((root-p[1])/(root-mid) - .14 + grain) / .71) : 0;
    const base = rgb[group];
    // Blend only the shared boundary samples. Keep an opaque dark core
    // through the mask and rings and a clean interior on the bib.
    const edge = rim.has(i) || (zones[i] & (zones[i]-1)) !== 0;
    const target = group === 'Body' ? (zones[i] & 2 ? rgb.Belly : rgb.Patch) : rgb.Body;
    return base.map((channel,k) => {
      const mix = edge ? (dark ? .32 : .22) : 0;
      const dyed = channel + mix*(target[k]-channel);
      const warm = [1,.69,.38][k]*tips + [.04,-.01,-.045][k]*(1-shade);
      return Math.round(10000*Math.min(255,dyed*(value+warm)*(1-.57*mantle))/Math.max(1,channel))/10000;
    });
  }
  const cache = Object.fromEntries(tones.map(g => [g, []]));
  return F.map((tri, fi) => {
    const group = groups[fi], row = cache[group];
    if (!layers.has(parts[fi]) || !Object.hasOwn(cache, group)) return null;
    return tri.map(i => row[i] ??= shade(i,group));
  });
}
