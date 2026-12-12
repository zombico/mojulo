/** Small forms below the page's field spacing. Each surface rides a single existing joint. */
import { COATS } from './coats.js';

const add = (p, v, t = 1) => p.map((x, i) => x + t * v[i]);
const X = [1, 0, 0];

export function gameFace(B, stand, coat) {
  const C = typeof coat === 'string' ? COATS[coat] : coat;
  const { head, tail } = stand.bones.head, d = add(tail, head, -1);
  const length = Math.hypot(...d), k = length / 0.6;
  const front = [0, -d[2] / length, d[1] / length];
  const at = (f, u, x) => add(add(add(head, d, f), front, u * k), X, x * k);
  const pieces = [];
  // Consecutive closed rings, with one pigment per band. Reverse the mirrored cheek's winding.
  function loft(bone, rings, colours, reverse = false) {
    const n = rings[0].length, quads = [], colors = [];
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
      const a = j * n + i, b = j * n + (i + 1) % n;
      const q = [a, b, b + n, a + n];
      quads.push(reverse ? q.reverse() : q);
      colors.push(colours[j]);
    }
    // Close the last ring with strips so the cap has no collapsed triangles.
    const base = (rings.length - 1) * n;
    for (let i = 0; i < n / 2 - 1; i++) {
      const q = [base + i, base + i + 1, base + n - 2 - i, base + n - 1 - i];
      quads.push(reverse ? q.reverse() : q);
      colors.push(colours.at(-1));
    }
    pieces.push({ rides: 'rigid:' + bone, vertices: rings.flat(), quads, colors });
  }
  for (const s of [1, -1]) {
    const id = s > 0 ? 'earR' : 'earL', ear = stand.bones[id];
    const axis = add(ear.tail, ear.head, -1);
    // A leaf folded around a recessed, forward-facing channel, rooted below the poll.
    const rows = [[-0.35, .024], [.17, .036], [.54, .035], [.83, .021], [1.04, .002]];
    const earRows = rows.map(([t, w]) => {
      const p = add(ear.head, axis, t);
      return [[1, .4], [.69, .51], [0, -.12], [-.69, .51], [-1, .4], [-.82, -.47], [0, -.8], [.82, -.47]]
        .map(([x, y]) => add(p, [x + s * .27 * y, y - s * .27 * x, 0], w * k));
    });
    loft(id, earRows, [C.body, C.body, C.body, C.points]);
    const earPiece = pieces.at(-1);
    earPiece.colors = earPiece.colors.map((c, i) => i < 32 && [1, 2].includes(i % 8) ? '#57352e' : c);
    // Relief along the head's side. The first ring is buried in the cheek.
    function relief(f, u, x, width, height, bands, colours, tilt = 0) {
      loft('head', bands.map(([r, depth]) => Array.from({ length: 12 }, (_, i) => {
        const a = i * Math.PI / 6, v = r * width * Math.cos(a), w = r * height * Math.sin(a);
        return at(f + (v - tilt * w) / .6, u + w + tilt * v, s * (x + depth - (f < .5 ? .49 * (w + tilt * v) + .14 * (v - tilt * w) : 0)));
      })), colours, s < 0);
    }
    const scale = B.register === 'stylized' ? 1.32 : 1;
    const x = .094 + (scale - 1) * .024;
    relief(.31, .017, x, .034 * scale, .020 * scale,
      [[1.22, -.038], [1, .002], [.81, .008], [.59, .013], [.38, .016], [.2, .018]],
      [C.body, C.muzzle, '#211510', '#784326', '#100d0c'], .59);
    relief(.313, .024, x - .003, .0045, .004, [[1, .015], [.44, .021]], ['#fffcdf']);
    relief(.94, -.033, .059, .018, .026,
      [[1.24, -.028], [1, .004], [.74, .008], [.54, .007]], [C.muzzle, '#624434', '#140f0e'], -.4);
    relief(.908, -.084, .054, .049, .0045,
      [[1, -.022], [.96, .004], [.35, .01]], [C.muzzle, '#211513'], .14);
  }
  return pieces;
}
