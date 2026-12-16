// Cross sections in the same unpitched space as the cap and lock guides.
import { sin, cos } from '../../util/dmath.js';

// The cloth clears the eyebrows and slopes down toward the nape.
export const bandanaHeight = (a, under = false) => .35 + .19*cos(a) - (under ? .067*Math.max(0, cos(a)) : 0) + .022*sin(2*a);

// The cloth and the hair use the same transition at the temples.
export const bandanaTuck = a => Math.min(1, Math.max(0, 1.5*cos(a) + .35));

export function hairLoft(emit, pitch = p => p) {
  return function loft(name, group, stations, point, n = 8, line) {
    const faces = [], points = [];
    for (const station of stations) {
      const base = points.length;
      for (let i = 0; i < n; i++) {
        const a = i * 2 * Math.PI / n;
        points.push(pitch(point(station, cos(a), sin(a))));
        if (base) {
          const j = base + i, k = base + (i + 1) % n;
          faces.push([j - n, k - n, j], [j, k - n, k]);
        }
      }
    }
    const end = points.length - n;
    for (let i = 1; i < n - 1; i++) faces.push([0, i + 1, i], [end, end + i, end + i + 1]);
    emit(name, { points, faces, groups: faces.map(() => group) }, line);
  };
}

export function hairFasteners(kind, cap, tie, pitch, wrapFit, arrangement) {
  const pieces = {};
  const loft = hairLoft((name, mesh) => { pieces[name] = mesh; }, pitch);
  // A short cuff closes the pinch where the gathered panels meet the fall.
  for (const { point: [x,y,z], side, suffix } of arrangement?.ties ?? []) {
    const low = arrangement.kind === 'low-ponytail';
    const tilt = arrangement.radius ? 1.2 : low ? -.88 : arrangement.half ? .24 : .65;
    const dx = side * .88, dz = side ? .475 : 1;
    const w = arrangement.radius ? .192 : side || arrangement.half ? .14 : .17;
    loft('tieCuff' + suffix, 'HairTrim', [[-.076,1],[0,.91],[.064,1]], ([t,r],u,v) => {
      const d = t*cos(tilt) - r*w*v*sin(tilt);
      return [x + dx*d + dz*w*r*u, y + t*sin(tilt) + r*w*v*cos(tilt), z + dz*d - dx*w*r*u];
    }, 12);
  }
  if (kind === 'ribbon') {
    // Rotate the bow around the temple so both wings read in three-quarter view.
    for (const {point: at, side, suffix} of arrangement?.ties ?? [{point: tie, side: Math.sign(tie[0]), suffix: ''}]) {
      const s = side;
      const bow = (name, ...args) => loft(name + suffix, ...args);
      const local = (x, y, z) => {
        if (!arrangement) return [at[0] + s*(.24 + .63*x + .78*z), at[1] + y + .075, at[2] - .35 + .78*x - .63*z];
        if (s) return [at[0] + s*(.12 + .72*x + .36*z), at[1] + .80*y, at[2] - .19 + .36*x - .72*z];
        return [at[0] + .207 + z, at[1] + .9*y, at[2] + .13 + .9*x];
      };
      for (const d of [-1, 1]) {
        const side = d < 0 ? 'Front' : 'Back';
        bow('ribbonLoop' + side, 'Ribbon', [[0, .04], [.16, .12], [.31, .17], [.36, .14], [.38, .06]],
          ([x, w], u, v) => local(d*x, x*(.48 + d*.22) + w*u, w*v*.67));
        bow('ribbonEnd' + side, 'Ribbon', [[0, .04], [.21, .068], [.40, .08], [.51, .088]],
          ([y, w], u, v) => local(d*(.05 + .56*y) + u*w, -y*(1 - .18*d) + u*.03, .025*v + y*.21));
      }
      // The knot sits on the front of the gathered hair. Carry its binding back to the tie.
      const knot = local(0, 0, 0);
      bow('ribbonBinding', 'Ribbon', [0, .5, 1], (t,u,v) =>
        [at[0] + (knot[0]-at[0])*t + (s ? .07*u : 0),
          at[1] + (knot[1]-at[1])*t + .054*v, at[2] + (knot[2]-at[2])*t + (s ? 0 : .066*u)]);
      bow('ribbonKnot', 'HairTrim', [[-.09,.06],[0,.108],[.09,.06]], ([x,w],u,v) => local(x,u*w,v*w));
    }
  } else if (kind === 'clasp') {
    for (const d of [-1, 1]) {
      loft(d < 0 ? 'claspUpper' : 'claspLower', 'HairTrim', [[-.22,.009],[-.19,.031],[0,.034],[.19,.031],[.22,.009]],
        ([x,w],u,v) => {
          const a = .96 + x, p = cap(a, .78 + d*.045 - x*.24), r = .097 + w*v;
          return [p[0] + r*sin(a), p[1] + w*u, p[2] - r*cos(a)];
        });
    }
  } else if (wrapFit) {
    const under = kind === 'bandana-under';
    const knot = 2.35;
    const seat = (a, u, v) => {
      const y = bandanaHeight(a, under) + (.14 + .025*cos(a))*u;
      // A shallow crease in the outward face separates the folded lower edge.
      const fold = v > .8 && u < -.35 ? .022 : 0;
      const tuck = under ? bandanaTuck(a) : 0;
      const margin = .069 - .041*Math.max(0, cos(a)) + .054*v - fold - tuck*(.024 + .015*v);
      return wrapFit.drape([2*sin(a), y, .07 - 2*cos(a)], margin, 1);
    };
    // Put both closed ends inside the knot, with a slight overlap.
    const path = Array.from({ length: 49 }, (_, i) => knot - .025 + (2*Math.PI + .05)*i/48);
    loft('bandanaWrap', 'Bandana', path, seat, 12);
    const [x, y, z] = seat(knot, 0, 1);
    loft('bandanaKnot', 'Bandana', [[-.14,.07],[0,.155],[.14,.07]],
      ([h,r],u,v) => [x + r*u, y + h, z + r*v]);
    for (const s of [-1, 1]) {
      // Two unequal cloth ends flare out from the pinch and curl down.
      loft(s > 0 ? 'bandanaLong' : 'bandanaShort', 'Bandana',
        [[0,.038],[.24,.078],[.63,.115],[.89,.077],[1,.012]],
        ([t,w],u,v) => [x + (.49 + s*.19)*t + w*u, y - (.55 - s*.14)*t*t + s*.135*t + w*u, z + .42*t + .034*v]);
    }
  } else if (kind === 'hairband') {
    const arc = Array.from({length: 33}, (_, i) => (i - 16) / 16);
    loft('bandArch', 'HairBand', arc, (t,u,v) => {
      const a = Math.abs(t), p = cap((t < 0 ? -1 : 1)*1.42, a*.72);
      // Bury the ends progressively beneath the side panels.
      const r = .026 - .088*a**7 + .061*v;
      return [p[0] + r*sin(t*1.16), p[1] + r*cos(t*1.16), p[2] + (.113 - .064*a*a)*u];
    });
  }
  return pieces;
}
