// Build the first few storeys of a detailed podium out to its existing shop line.
// Plans follow the lease divisions, not an independent grid. No store is opened,
// no office lobby filled and no tower, floor of an entered shop or collider moved.
import { shopBays, FACINGS } from './frontage.js';
import { streamOf } from '../city/plan/dice.js';
import { litFactor, scaleHex } from '../polygonizer/vexar.js';

const along = ([x, y, z], [nx, ny], u, v = 0) => [x - ny * u + nx * v, y + nx * u + ny * v, z];
const sameGrade = (a, b) => a.bay.at[2] === b?.bay.at[2];
const contiguous = (a, b) => sameGrade(a, b) && Math.abs(a.end - b.start) < 0.001;

// The old single belt ran over signs and through transoms where the paving
// changed terrace. Retain the original belt only in the gaps and at the lobby.
function splitBelt(stamps, row, proud) {
  const { wall, facing, lot } = row[0], N = FACINGS[facing], key = 'band-band:' + facing;
  const start = along([...wall.a, lot.z0 + lot.floorH - 0.18], N, 0, proud);
  const list = stamps.get(key), index = list?.findIndex(t => t.pos.every((x, i) => Math.abs(x - start[i]) < 0.006));
  if (!(index >= 0)) return;
  const belt = list[index], kept = [];
  let u = 0;
  for (const p of [...row, { start: wall.L }]) {
    if (p.start - u > 0.001) {
      const scale = belt.scale.slice();
      scale[N[0] ? 1 : 0] = p.start - u;
      kept.push({ ...belt, pos: along(belt.pos, N, u), scale });
    }
    u = p.end;
  }
  list.splice(index, 1, ...kept);
  if (!list.length) stamps.delete(key);
}

export function planStreetwalls(detail, seed, stamps, proud, familySeed = seed) {
  const lots = new Map(), buildings = [];
  for (const p of detail) {
    const { lot, wall, i, facing, bay } = p;
    if (!lot || bay.enterable || lot.storeys < 3) continue;
    const { u, w } = shopBays(wall.L, 'lobby').bays[i];
    const room = lot.z0 + lot.storeys * lot.floorH - bay.at[2];
    if (room < 8.8 || w > 8) continue;
    if (!lots.has(lot)) lots.set(lot, new Map());
    const walls = lots.get(lot);
    if (!walls.has(facing)) walls.set(facing, []);
    walls.get(facing).push({ ...p, start: u - w / 2, end: u + w / 2, room });
  }
  for (const walls of lots.values()) {
    const used = new Set();
    function build(family, ...sides) {
      const fronts = sides.map(ps => {
        const { bay, wall, start } = ps[0], { N } = bay;
        const width = ps.at(-1).end - start;
        const at = along([...wall.a, bay.at[2]], N, start + width / 2, proud);
        ps.forEach(p => used.add(p));
        return { at, N, width, bays: ps.map(p => p.bay.id) };
      });
      const id = family + ':' + fronts[0].bays[0], R = streamOf(familySeed, 'streetwall', id);
      const wide = family === 'walk-up', corner = family === 'corner';
      const groundH = 4.26 + R() * 0.27, floorH = 2.93 + R() * 0.27;
      const storeys = Math.min(wide ? 4 : corner || R() < 0.74 ? 3 : 2,
        1 + Math.floor((Math.min(...sides.flat().map(p => p.room)) - groundH - 1) / floorH));
      const top = fronts[0].at[2] + groundH + (storeys - 1) * floorH + 0.54 + R() * 0.22;
      const opening = 1.14 + R() * 0.22, depth = (corner ? 0.49 : wide ? 0.36 : 0.18) + R() * 0.07;
      const brick = (corner ? ['#c19262', '#b47b52'] : wide ? ['#984f3c', '#8f4739'] :
        ['#c48159', '#975345', '#a9634b', '#be9165'])[Math.floor(R() * (wide || corner ? 2 : 4))];
      buildings.push({ id, family, fronts, setout: proud, storeys, groundH, floorH, top: top + (wide ? 0.46 : 0), depth, opening, brick,
        ...(wide ? { portal: sides[0][0].bay.door.slice() } : {}) });
    }
    for (const row of walls.values()) {
      row.sort((a, b) => a.start - b.start);
      splitBelt(stamps, row, proud);
    }
    // A true return needs both street faces, a common datum and two leases
    // down each face. Never wrap along an unselected or blind side of the lot.
    for (const [f, g] of [['s', 'e'], ['e', 'n'], ['n', 'w'], ['w', 's']]) {
      const a = walls.get(f), b = walls.get(g);
      if (!(a?.length >= 2 && b?.length >= 2)) continue;
      const [p, q] = a.slice(-2), [r, s] = b;
      if (Math.abs(q.end - q.wall.L) < 0.001 && r.start < 0.001 && contiguous(p, q) && sameGrade(q, r) &&
        contiguous(r, s) && ![p, q, r, s].some(t => used.has(t))) build('corner', [p, q], [r, s]);
    }
    for (const row of walls.values()) for (const [i, p] of row.entries()) {
      if (used.has(p)) continue;
      const q = row[i + 1];
      if (p.bay.state === 'open' && contiguous(p, q) && !used.has(q) && p.bay.width + q.bay.width >= 8.5 &&
        streamOf(seed, 'street-pair', p.bay.id)() < 0.61) build('walk-up', [p, q]);
      else build('shop-flats', [p]);
    }
  }
  return buildings;
}

// Local section: u to the right seen from the street, v out to the walk,
// z above this particular threshold. A moulding is returned on its ends;
// the outer arris of the corner is one continuous bevel, not two end caps.
function elevation(plan, index, light, flat) {
  const { family, fronts, setout, groundH: g, floorH: h, opening, storeys, brick, depth: d } = plan;
  const { at, N, width } = fronts[index], [nx, ny] = N, w = width / 2, top = plan.top - at[2] - (family === 'walk-up' ? 0.46 : 0);
  const corner = family === 'corner', wide = family === 'walk-up';
  const trim = corner ? '#ead6ad' : wide ? '#c7b69c' : '#e1c6a2', dark = '#363535';
  const shade = scaleHex(brick, 0.73), template = [];
  const xyz = (u, v, z) => [-ny * u + nx * v, nx * u + ny * v, z];
  function face(points, normal, paint) {
    const n = xyz(...normal);
    template.push({ corners: points.map(p => xyz(...p)), normal: n, fill: flat ? paint : scaleHex(paint, litFactor(n, light)) });
  }
  function panel(a, b, z, t, v, c) {
    face([[a,v,z],[b,v,z],[b,v,t],[a,v,t]], [0,1,0], c);
  }
  function solid(a, b, z, t, back, v, c, wrap = false) {
    panel(a, b, z, t, v, c);
    face([[a,back,t],[a,v,t],[b,v,t],[b,back,t]], [0,0,1], c);
    face([[a,back,z],[b,back,z],[b,v,z],[a,v,z]], [0,0,-1], c);
    if (!wrap || index === 0) face([[a,back,z],[a,v,z],[a,v,t],[a,back,t]], [-1,0,0], c);
    if (!wrap || index === 1) face([[b,v,z],[b,back,z],[b,back,t],[b,v,t]], [1,0,0], c);
    if (wrap && index === 0) {
      const next = fronts[1];
      const turn = along(next.at, next.N, -next.width / 2, v);
      const span = (turn[1] - at[1]) * nx - (turn[0] - at[0]) * ny - b;
      const side = v - span, q = Math.SQRT1_2;
      face([[b,v,z],[b+span,side,z],[b+span,side,t],[b,v,t]], [q,q,0], c);
      const delta = v - back;
      for (const [k, n] of [[z, -1], [t, 1]]) {
        const cap = [[b,back,k],[b,v,k],[b+span,side,k],[b+span-delta,side,k]];
        if (back === -setout) cap.pop(); // a triangle at the original corner
        face(n > 0 ? cap : cap.reverse(), [0,0,n], c);
      }
    }
  }
  const band = (z, t, back, v, c) => solid(-w, w, z, t, back, v, c, corner);
  // Ground: stone piers continue the lease rhythm. The paired house has a
  // projecting masonry surround: leave the native glazed leaf at its measured
  // position, recessed between the cheeks. Stop below the folded canvas.
  const bay = width / fronts[index].bays.length;
  for (let k = 0; k <= fronts[index].bays.length; k++) {
    const x = -w + k * bay, a = Math.max(-w, x - 0.19), b = Math.min(w, x + 0.19);
    solid(a, b, 0.005, 3.94, 0.04, 0.254, trim);
    solid(a, b, 0.005, 0.46, 0.254, 0.292, shade);
  }
  if (corner && index === 0) {
    // The shop lines stand proud of their parent shell. Close the diagonal
    // between them below the cornice, including a battered plinth.
    const p = fronts[1], turn = along(p.at, p.N, -p.width / 2, 0.254);
    const span = (turn[1] - at[1]) * nx - (turn[0] - at[0]) * ny - w;
    for (const [z, t, c] of [[0, 0.46, shade], [0.46, 3.94, trim]]) {
      face([[w,0.254,z],[w+span,0.254-span,z],[w+span,0.254-span,t],[w,0.254,t]], [Math.SQRT1_2,Math.SQRT1_2,0], c);
    }
  }
  if (wide) {
    const x = (plan.portal[1] - at[1]) * nx - (plan.portal[0] - at[0]) * ny;
    const edge = 0.475 * bay / 5;
    for (const a of [x - edge - 0.18, x + edge]) {
      solid(a, a + 0.18, 0.006, 2.46, 0.08, 0.49, trim);
      solid(a, a + 0.18, 0.006, 0.36, 0.49, 0.525, shade);
    }
    solid(x-edge-0.18, x+edge+0.18, 2.46, 2.68, 0.1, 0.53, trim);
    solid(x-0.11, x+0.11, 2.43, 2.73, 0.53, 0.59, '#e3d1ad');
  }
  // A belt bearing the upper wall, then punched window reveals. The inset
  // glass sits ahead of the old podium and behind the masonry on all sides.
  band(3.848, g, -setout, d, brick);
  band(3.91, 4.01, d, d + 0.09, dark);
  band(4.01, 4.16, d, d + 0.16, trim);
  const columns = wide ? 5 : Math.round(width / 2.24), step = width / columns;
  for (let j = 1; j < storeys; j++) {
    const floor = g + (j - 1) * h, sill = floor + (wide ? 0.76 : 0.67), head = floor + h - 0.52;
    band(floor, sill, -setout, d, brick);
    band(head, floor + h, -setout, d, brick);
    if (corner) band(sill - 0.16, sill, d, d + 0.12, trim);
    let prev = -w;
    for (let k = 0; k < columns; k++) {
      const x = -w + (k + 0.5) * step, r = Math.min(step / 2 - 0.28, opening / 2 + (corner ? 0.15 : 0));
      const a = x - r, b = x + r, v = d - 0.155;
      solid(prev, a, sill, head, -setout, d, brick, corner && k === 0 && index === 1);
      prev = b;
      panel(a, b, sill, head, v, dark);
      const glass = (j + k) % 3 ? '#445661' : '#354752';
      panel(a+0.076, b-0.076, sill+0.07, head-0.07, v+0.01, glass);
      panel(a+0.076, b-0.076, head-0.47, head-0.07, v+0.018, '#768b93');
      panel(a, b, head-0.54, head-0.47, v+0.026, dark);
      if (corner || wide) panel(x-0.029, x+0.029, sill, head, v+0.034, dark);
      else panel(a, b, sill+0.73, sill+0.79, v+0.034, trim);
      if (!corner) solid(a-0.11, b+0.11, sill-0.12, sill, d, d+0.105, trim);
      solid(a-0.09, b+0.09, head, head+0.18, d, d+0.072, wide ? trim : shade);
    }
    solid(prev, w, sill, head, -setout, d, brick, corner && index === 0);
    if (wide) {
      // Mark the centre stair with a shaft between two symmetric wings.
      for (const u of [-w+0.11, -step*0.5, step*0.5, w-0.11])
        solid(u-0.083, u+0.083, floor, floor+h, d, d+0.14, shade);
    }
  }
  const last = g + (storeys - 1) * h;
  band(last, top - 0.12, -setout, d, brick);
  band(last + 0.04, last + 0.14, d, d + 0.098, shade);
  band(top - 0.12, top, -setout, d + (corner ? 0.32 : 0.19), trim);
  if (wide) {
    solid(-w * 0.47, w * 0.47, top, top + 0.35, -setout, d + 0.03, brick);
    solid(-w * 0.47, w * 0.47, top + 0.35, top + 0.46, -setout, d + 0.15, trim);
  }
  return template;
}

export function streetwallRepeats(buildings, light, frontLit, kit) {
  return buildings.flatMap(plan => plan.fronts.map(({ at }, index) => {
    const template = elevation(plan, index, light, !!frontLit);
    return { group: 'geocity:streetwall-' + plan.id + '-' + index, template: frontLit ? frontLit(template) : template,
      transforms: [{ pos: at }], near: 180, occlude: false, ...kit };
  }));
}
