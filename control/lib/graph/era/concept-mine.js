/** An adit inside its stage shell. Y follows the drift; entrances stay on its axis.
 * The rock is one continuous folded skin, not rows of intersecting boulders. A
 * second, regular spacing belongs to the miners: timber sets, lamp seats and track. */
import { P, box, lathe, quad, r5, sub } from './geom.js';
import { obox } from './props.js';
import { hash3 } from './dirt.js';

const Y = [0, 1, 0];
const finish = (s, name, value = 1) => ({ ...s, group: 'stage:mine-' + name, scale: s.scale || 1,
  tint: s.tint.map(v => r5(Math.min(1, v * value))) });

// Face the inside of the drift. Shared vertices and continuous UVs let the
// lighting separate facets without resetting the material at each fracture.
function facet(out, a, b, c, s) {
  const [x, y, z] = sub(b.p, a.p), [u, v, w] = sub(c.p, a.p);
  const n = [y * w - z * v, z * u - x * w, x * v - y * u], len = Math.hypot(...n);
  quad(out, [a.p, b.p, c.p], n.map(k => k / len), s, null, null, [a, b, c].map(q => q.uv));
}

function strata(out, r, wall, roof, relief, seed) {
  const { x0, x1, y0, y1, h } = r;
  const runs = Math.min(56, Math.ceil((y1 - y0) / 0.84)), step = (y1 - y0) / runs;
  // Bed height, nominal projection, tint. Narrow breaks separate thick ledges.
  const beds = [[0, .66, .68], [.10, .53, .91], [.22, .39, .77], [.26, .68, 1.03],
    [.42, .51, .96], [.47, .24, .70], [.52, .50, .87], [.68, .36, .98], [.74, .71, .89], [.82, .92, .80]];
  const crown = Math.min(40, Math.max(6, Math.ceil((x1 - x0) / .82)));
  const row = i => {
    const y = y0 + i * step, end = !i || i === runs;
    const jitter = k => end ? y : y + step * .27 * (hash3(i, k, seed) - .5);
    const fade = end ? .19 : 1;
    const side = sign => beds.map(([z, depth, value], j) => {
      const tag = sign * (j + 17), v = jitter(tag);
      const rough = .22 * (hash3(i, tag, seed + 1) - .5) + .09 * Math.sin(i * .91 + tag);
      const x = (sign === 1 ? x0 : x1) + sign * relief * fade * (depth + rough);
      const up = j ? h * (z + .018 * Math.sin(i * .62 + sign * 2 + j * .32) + .019 * (hash3(i, tag, seed + 2) - .5)) : 0;
      return { p: [x, v, up], value };
    });
    const left = side(1), right = side(-1), top = [];
    for (let k = 0; k <= crown; k++) {
      const f = k / crown, t = f + (k && k < crown ? .27 * (hash3(i, k, seed + 3) - .5) / crown : 0);
      const d = .09 + .22 * hash3(i, k, seed + 4) + .17 * Math.abs(t * 2 - 1);
      top.push({ p: [x0 + 1.25 * relief + (x1 - x0 - 2.5 * relief) * t, jitter(k), h - d * fade], value: .97 });
    }
    return [...left, ...top, ...right.reverse()];
  };
  let prev = row(0);
  for (let i = 1; i <= runs; i++) {
    const next = row(i);
    for (let j = 0; j < prev.length - 1; j++) {
      const overhead = j >= beds.length - 1 && j <= beds.length + crown;
      const s = finish(overhead ? roof : wall, overhead ? 'roof' : 'rock',
        prev[j].value * (.86 + .24 * hash3(i, j, seed + 5)));
      // Unwrap along the cross-section, in metres, with no hard UV seam on folded stone.
      const vertex = q => ({ p: q.p, uv: [(overhead ? q.p[0] : q.p[2]) / s.scale, q.p[1] / s.scale] });
      const a = vertex(prev[j]), b = vertex(next[j]), c = vertex(next[j + 1]), d = vertex(prev[j + 1]);
      if (hash3(i, j, seed + 6) < .5) { facet(out, a, b, c, s); facet(out, a, c, d, s); }
      else { facet(out, a, b, d, s); facet(out, b, c, d, s); }
    }
    prev = next;
  }
}

// Low spoil at the wall foot, never on the sleepers or across the door landings.
function spoil(out, r, wall, relief, seed) {
  const count = Math.min(80, Math.floor((r.y1 - r.y0 - 3) * 2.25));
  for (const side of [-1, 1]) for (let i = 0; i < count; i++) {
    const rand = k => hash3(i, k * side, seed + 57);
    const rad = (.075 + .29 * rand(1) ** 2) * relief;
    const x = (side === 1 ? r.x0 : r.x1) + side * (.58 + rand(2) * .78) * relief;
    const y = r.y0 + 1.5 + (r.y1 - r.y0 - 3) * rand(3);
    const s = finish(wall, 'spoil', .68 + .38 * rand(4));
    const vertex = (u, v, z) => ({ p: [x + u * rad, y + v * rad, z * rad], uv: [u * rad / s.scale, v * rad / s.scale] });
    const peak = vertex(rand(5) * .57 - .28, rand(6) * .55 - .28, .69 + rand(7) * .78);
    const rim = Array.from({ length: 5 }, (_, k) => {
      const a = 2 * Math.PI * (k / 5 + rand(8));
      return vertex(Math.cos(a), Math.sin(a) * (.76 + rand(k + 9) * .46), 0);
    });
    rim.forEach((v, k) => facet(out, v, rim[(k + 1) % rim.length], peak, s));
  }
}

// The stage owns the lamp, flame and illumination. The bracket joins the
// lamp's turned corbel to the upright; the iron guard leaves the wick exposed.
function guard(out, [x, y, z], iron) {
  box(out, [x + .115, y - .078, z - .33], [x + .23, y + .078, z - .17], iron, .25);
  for (const dx of [-.086, .086]) for (const dy of [-.086, .086]) {
    box(out, [x + dx - .009, y + dy - .009, z - .172], [x + dx + .009, y + dy + .009, z + .171], iron, .4);
  }
  lathe(out, [x, y], [[.145, z + .149], [.145, z + .174], [.057, z + .239], [.037, z + .239]], 8, iron, iron.group);
  lathe(out, [x, y], [[.131, z - .102], [.131, z - .081]], 8, iron, iron.group);
}

export function buildConceptMine(r, surf) {
  const { x0, x1, y0, y1, h } = r, width = x1 - x0, length = y1 - y0;
  const faces = [], seats = [];
  if (width < 5 || length < 6 || h < 3.45) return { faces, seats };
  const relief = Math.min(1, width / 8), seed = Math.round(x0 * 41 + y0 * 137 + length * 17);
  const wall = surf('wall'), trim = surf('trim'), roof = surf('ceiling');
  const timber = finish(trim, 'shore'), brace = finish(trim, 'brace', .9);
  const iron = { key: null, scale: 1, tint: [.27, .22, .18], group: 'stage:mine-iron' };
  strata(faces, r, wall, roof, relief, seed);
  spoil(faces, r, wall, relief, seed);
  const frames = Math.max(2, Math.min(16, Math.round(length / 3.6)));
  const post = .18 * relief, inset = 1.12 * relief, underside = h - .77;
  for (let i = 0; i < frames; i++) {
    const y = y0 + length * (i + .5) / frames;
    box(faces, [x0 + inset - .38, y - .21, underside], [x1 - inset + .38, y + .21, underside + .39], timber, .64);
    for (const sign of [-1, 1]) {
      const x = sign === 1 ? x0 + inset : x1 - inset;
      box(faces, [x - post, y - post, 0], [x + post, y + post, underside], timber, .58, ['-z', '+z']);
      // A square knee brace seated within the cap and upright, trimmed for low ceilings.
      const run = Math.min(1.04 * relief, underside - 2.54);
      if (run > .32) {
        const k = Math.SQRT1_2, u = post + run / 2;
        obox(faces, [x + sign * u, y, underside - run / 2], [sign * k, 0, k], Y, [-k, 0, sign * k],
          [run * k + .077, post * .78, .112 * relief], brace, .53);
      }
      for (const t of [-1, 1]) {
        const a = y + t * .22;
        box(faces, [x - .081, a - .015, underside + .105], [x + .081, a + .015, underside + .265], iron, .25);
      }
      // The stage builds the fixture and bakes its light at this same seat.
      if (sign === -1 && i % 2 === 0) {
        const at = P([x - post - .22, y, 2.09]);
        guard(faces, at, iron);
        seats.push({ at, n: [-1, 0, 0], color: '#ffba70', intensity: 1.85, radius: 8.4 });
      }
    }
  }

  // Longitudinal caps tie consecutive sets into the overlying rock.
  for (const x of [x0 + inset + .27, x1 - inset - .27]) {
    const margin = length / (2 * frames) - .33;
    box(faces, [x - .113, y0 + margin, underside + .39], [x + .113, y1 - margin, h - .045], timber, .86, ['+z']);
  }
  const center = (x0 + x1) / 2 + 1.05 * relief, from = y0 + 1.35, to = y1 - 1.35;
  const ties = Math.min(110, Math.floor((to - from) / .65)), gauge = .53 * relief;
  const rail = { ...iron, group: 'stage:mine-rail', tint: [.43, .34, .27] };
  for (let i = 0; i < ties; i++) {
    const y = from + (to - from) * (i + .5) / ties;
    const tie = finish(trim, 'sleeper', .6 + hash3(i, 11, seed) * .18);
    box(faces, [center - .81 * relief, y - .097, 0], [center + .81 * relief, y + .097, .036], tie, .9, ['-z']);
    for (const x of [center - gauge, center + gauge]) {
      box(faces, [x - .09, y - .067, .036], [x + .09, y + .067, .048], iron, .3, ['-z']);
    }
  }
  for (const x of [center - gauge, center + gauge]) {
    box(faces, [x - .033, from, .036], [x + .033, to, .071], rail, .68, ['-z']);
  }
  return { faces, seats };
}
