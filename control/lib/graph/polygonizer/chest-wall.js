import { r6 } from './body-relational-vec.js';

const ease = v => { const t = Math.max(0, Math.min(1, v)); return t*t*(3-2*t); };
const bell = v => Math.exp(-.5*v*v);

// Fit the sidewall before clothing copies the stations. All lengths are
// relative to this body's shoulder span and lower rib width.
export function fitChestWall(recipe, mass = 0) {
  const torso = recipe.parts.torso, shoulder = recipe.rig.joints.shoulderR?.at;
  if (!torso?.sockets || !shoulder?.[0] || !recipe.correctives) return recipe;
  const span = Math.abs(shoulder[0]), down = p => (shoulder[2]-p[2])/span;
  const ribs = torso.stations.flatMap(row => Object.values(row.points))
    .filter(p => Math.abs(down(p)-1.04)<.1 && Math.abs(p[1])<.18*span);
  if (!ribs.length) return recipe;
  const radius = Math.max(...ribs.map(p => Math.abs(p[0])));
  const targets = recipe.correctives.map(c => /^shoulder(Level|Overhead)[RL]$/.test(c.id)
    ? { ...c, d: { ...c.d } } : c);
  const stations = torso.stations.map(row => {
    const points = { ...row.points };
    for (const [slot,p] of Object.entries(points)) {
      const sign = Math.sign(p[0]), side = sign>0 ? 'R' : 'L';
      const x = Math.abs(p[0])/radius, y = p[1]/radius, h = down(p);
      const flank = ease((x-.39)/.34)*ease((.83-Math.abs(y))/.46);
      if (!flank || h<.22 || h>1.28) continue;
      const rib = flank*ease((1.28-h)/.32)*ease((h-.29)/.32);
      const width = .95+.051*(1-h)-.35*(y+.05)**2;
      points[slot] = [r6(p[0]+sign*radius*rib*(width-x)),p[1],p[2]];

      // Diffuse the socket pull down the side. Keep the front fold on
      // the rib side of the joint, releasing it during overhead reach.
      const support = flank*ease((1.01-h)/.23)*ease((h-.22)/.31);
      if (!support) continue;
      const line = y-.35-.46*(h-.68);
      const fold = support*span*(.017*bell((line-.16)/.11)-.028*bell(line/.087));
      const id = 'torso/'+row.id+'.'+slot;
      for (const c of targets) {
        const level = c.id==='shoulderLevel'+side;
        if (!level && c.id!=='shoulderOverhead'+side) continue;
        const d = c.d[id] ?? [0,0,0];
        const f = level ? fold : -.74*fold;
        const lift = ease((1.02-h)/.59)*span;
        c.d[id] = [
          d[0]*(1-support)+sign*(lift*.068*support+.84*f),
          d[1]*(1-.72*support)+.54*f,
          d[2]*(1-support)+lift*.078*support,
        ].map(r6);
      }
    }
    return { ...row, points };
  });
  return { ...recipe, correctives:targets, parts:{ ...recipe.parts, torso:{ ...torso, stations:fitObliques(softenLowerChest(stations, torso.slots, span), torso.slots, span, mass) } } };
}

// Ease the short turn from the lower breast into the ribs on the Law 91
// torso grid. Hold the apex, centre line, arm sockets and lower abdomen.
// Snapshot each pass so left and right see the same neighbourhood.
export function softenLowerChest(stations, slots, span) {
  if (slots?.length !== 64 || stations.length !== 49 || !(span > 0)) return stations;
  const n = slots.length;
  let grid = stations.map(row => slots.map(s => row.points[s]));
  for (let pass = 0; pass < 7; pass++) {
    grid = grid.map((row, i) => {
      const t = i / (grid.length - 1);
      const band = ease((t - .265) / .084) * ease((.457 - t) / .065);
      if (!band) return row;
      return row.map((p, j) => {
        const x = Math.abs(p[0]) / span;
        const w = band * ease((p[1] / span - .24) / .21) * ease((.73 - x) / .23) * ease(x / .19);
        if (!w) return p;
        const a = grid[i-1][j], b = grid[i+1][j], c = row[(j+n-1)%n], d = row[(j+1)%n];
        return p.map((v,k) => v + w * (k === 0 ? .45 : 1) *
          (.39 * ((a[k]+b[k])/2 - v) + .29 * ((c[k]+d[k])/2 - v)));
      });
    });
  }
  return stations.map((row,i) => {
    const points = { ...row.points };
    slots.forEach((slot,j) => {
      if (grid[i][j] !== points[slot]) points[slot] = grid[i][j].map(r6);
    });
    return { ...row, points };
  });
}

// The oblique slopes from the lateral ribs toward the front of the waist.
// Use the local ring width so the line follows the build through the taper.
export function fitObliques(stations, slots, span, mass = 0) {
  if (slots?.length !== 64 || stations.length !== 49 || !(span > 0)) return stations;
  const gain = 1 - .8 * ease(mass);
  const rows = stations.map(row => slots.map(s => row.points[s]));
  const widths = rows.map(row => Math.max(...row.map(p => Math.abs(p[0]))));
  let grid = rows;
  for (let pass = 0; pass < 6; pass++) {
    grid = grid.map((row,i) => {
      if (i <= 3 || i >= 18) return row;
      const fade = ease((i-3)/5) * ease((18-i)/5);
      return row.map((p,j) => {
        const w = (.35 + .65 * gain) * fade * ease((p[1]/span+.18)/.42);
        if (!w) return p;
        const a = grid[i-1][j], b = grid[i+1][j], c = row[(j+63)%64], d = row[(j+1)%64];
        return p.map((v,k) => v + w * (.46*((a[k]+b[k])/2-v) + .22*((c[k]+d[k])/2-v)));
      });
    });
  }
  return stations.map((row,i) => {
    if (i <= 3 || i >= 18 || !widths[i]) return row;
    const points = { ...row.points };
    slots.forEach((slot,j) => {
      const [x,y,z] = grid[i][j], u = Math.abs(x)/widths[i];
      const t = (i-3)/15, front = ease(y/(.34*span));
      const amount = span * gain * front * bell((t-.49)/.245);
      const line = .42 + .52*t;
      const slope = .021*bell((u-line)/.165) - .008*bell((u-line+.24)/.10);
      const abdomen = .009*bell((u-.23)/.19);
      points[slot] = [r6(x + Math.sign(x)*amount*u*slope),r6(y + amount*(slope+abdomen)),r6(z)];
    });
    return { ...row, points };
  });
}

// Law 91. The same lateral displacement on all four shells keeps coincident
// waist and hip points together. Leave the skeleton and front depth intact.
export function balanceRibsAndHips(recipe) {
  const { hipR, kneeR, navel } = recipe.rig.joints;
  const hip = hipR?.at?.[2], rise = navel?.at?.[2] - hip, leg = hip - kneeR?.at?.[2];
  const parts = { ...recipe.parts };
  const keys = ['torso', 'pelvis', 'thighR', 'thighL'];
  if (!(rise > 0 && leg > 0) || keys.some(k => !parts[k]?.stations?.length)) return recipe;
  const radius = part => Math.max(...part.stations.map(row =>
    Math.max(...Object.values(row.points).map(p => Math.abs(p[0])))));
  const halfHip = radius(parts.pelvis);
  if (!(halfHip > 0)) return recipe;
  const ribRow = parts.torso.stations[15];
  if (!ribRow || parts.torso.stations.length !== 49) return recipe;
  const halfRib = Math.max(...Object.values(ribRow.points).map(p => Math.abs(p[0])));
  function fit(p) {
    const [x,y,z] = p, t = (z - hip) / rise;
    const side = ease((Math.abs(x) / halfHip - .30) / .50);
    if (!side || t >= 1.81 || z <= hip - .8*leg) return p;
    const hipBand = ease((.72-t)/.53) * ease(((z-hip)/leg+.8)/.44);
    const ribBand = ease((t-.61)/.49) * ease((1.81-t)/.45);
    // Broaden the turn at the waist and round off the crest below it.
    const taper = .011*bell((t-.77)/.135) - .009*bell((t-.42)/.14);
    const offset = halfHip*side*(taper-.03*hipBand)
      + .04*halfRib*ribBand*ease((Math.abs(x)/halfRib-.37)/.53);
    return [r6(x + Math.sign(x)*offset), y, z];
  }
  for (const key of keys) {
    const part = parts[key];
    parts[key] = { ...part, stations:part.stations.map(row => ({
      ...row, points:Object.fromEntries(Object.entries(row.points).map(([slot,p]) => [slot,fit(p)])),
    })) };
  }
  return { ...recipe, parts };
}
