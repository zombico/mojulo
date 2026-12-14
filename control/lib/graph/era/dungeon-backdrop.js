// A starter's focal wall is architecture belonging to its own kit. It is
// mounted in the biggest uninterrupted span, never across a doorway.
import { P, onWall, hexRgb, wallBox, quad } from './geom.js';
import { hash3 } from './dirt.js';

export const BACKDROP_KITS = Object.freeze(['deep-forge', 'fungal-grotto', 'drowned-shrine', 'arcane-vault']);
const SIDES = Object.freeze({ north: '+y', south: '-y', east: '+x', west: '-x' });
const Z = [0, 0, 1];
const paint = (hex, group) => ({ key: null, scale: 1, tint: hexRgb(hex), group });

export function readDungeonWall(v, at) {
  if (!v || typeof v !== 'object' || Array.isArray(v) || !Object.hasOwn(SIDES, v.side) ||
      Object.keys(v).some((k) => k !== 'side')) throw new Error(`stage: ${at} is { side: north | south | east | west }`);
}

/** A frame within the room's actual wall and a doorway-safe interval. */
function wallMount(room, side, margin) {
  const key = SIDES[side], x = key.endsWith('x'), pos = key.startsWith('+');
  if (room.open.includes(key)) return null;
  const ends = x ? [room.y0, room.y1] : [room.x0, room.x1], N = x ? [pos ? -1 : 1, 0, 0] : [0, pos ? -1 : 1, 0];
  const U = x ? [0, 1, 0] : [1, 0, 0], o = x ? [pos ? room.x1 : room.x0, ends[0], 0] : [ends[0], pos ? room.y1 : room.y0, 0];
  const len = ends[1] - ends[0], runs = [];
  let at = 0.8;
  for (const q of room.openings[key].slice().sort((a, b) => a.lo - b.lo)) {
    const cut = q.lo - ends[0] - margin;
    if (cut > at) runs.push([at, cut]);
    at = Math.max(at, q.hi - ends[0] + margin);
  }
  if (len - 0.8 > at) runs.push([at, len - 0.8]);
  runs.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
  const best = runs[0];
  if (!best || best[1] - best[0] < 4) return null;
  const middle = (best[0] + best[1]) / 2, half = Math.min((best[1] - best[0]) / 2, 4.6);
  return { F: { o, U, N, len }, u: middle, half };
}

export function dungeonBackdrop(kit, room, side, doorMargin, { salt = 7 } = {}) {
  const mount = wallMount(room, side, doorMargin), faces = [];
  if (!mount || room.h < 3.6) return null;
  const { F, u, half } = mount, H = Math.min(room.h - 0.28, 7.5);
  const h = Math.min(H * 0.73, H - 0.8);
  const group = `stage:dungeon-wall:${kit}`;
  const block = (a, b, z, top, depth, hex) => wallBox(faces, F, u + a, u + b, z, top, depth, paint(hex, group), 0.65);
  if (kit === 'deep-forge') {
    // A buttressed heat shield, not a second forge: stepped cap and dark
    // iron baffles echo the form of the live hearth in the foreground.
    block(-half, half, 0, 0.55, 0.35, '#554c46');
    block(-half * 0.85, half * 0.85, 0.55, h, 0.17, '#5d534e');
    for (let i = -3; i <= 3; i++) {
      const x = i * half * 0.21;
      block(x - 0.11, x + 0.11, 1.02, h - 0.30, 0.27, '#827062');
    }
    for (const s of [-1, 1]) {
      block(s < 0 ? -half : half - 0.56, s < 0 ? -half + 0.56 : half, 0.55, h + 0.2, 0.49, '#6d6156');
    }
    block(-half, half, h, h + 0.24, 0.45, '#837361');
    block(-half * 0.82, half * 0.82, h + 0.24, h + 0.53, 0.28, '#675950');
  } else if (kit === 'fungal-grotto') {
    // Fractured rock growing thinner up the seep. No plinth, mirror
    // symmetry or masonry; varied facets instead of a flat rectangle.
    const p = (a, d, z) => onWall(F, u + a, d, z);
    const R = (i, k) => hash3(salt, i * 19 + k, 9361);
    for (let i = 0; i < 8; i++) {
      const x = ((i + 0.45) / 8 * 2 - 1) * half, w = half * (0.10 + R(i, 0) * 0.12), t = h * (0.51 + R(i, 2) * 0.46);
      const z = 0.18 + R(i, 1) * 0.25, d = 0.26 + 0.28 * R(i, 3);
      const a = p(Math.max(-half, x - w), 0.015, z), b = p(Math.min(half, x + w), 0.015, z + 0.15), c = p(x + w * 0.65, 0.015, t * 0.66), e = p(x - w * 0.5, 0.015, t), mid = p(x, d, z + (t-z) * 0.46);
      const C = [a, b, c, e];
      for (let k = 0; k < 4; k++) {
        const q = C[k], r = C[(k + 1) % 4], A = q.map((v, j) => v-mid[j]), B = r.map((v, j) => v-mid[j]);
        let n = [A[1]*B[2]-A[2]*B[1], A[2]*B[0]-A[0]*B[2], A[0]*B[1]-A[1]*B[0]], L = Math.hypot(...n) || 1;
        if (n[0]*F.N[0]+n[1]*F.N[1]<0)n=n.map((v)=>-v);
        quad(faces, [mid,q,r], n.map((v)=>v/L), paint(k===1?'#696479':'#514954',group), F.U, Z);
      }
    }
  } else if (kit === 'drowned-shrine') {
    // Three blunt stelae, with a low tide-color band aligned through them
    // rather than another Gothic opening. The altar stays in front of it.
    block(-half, half, 0.05, 0.36, 0.27, '#50706b');
    for (let i = -1; i <= 1; i++) {
      const x = i * half * 0.61, w = half * (i ? 0.23 : 0.30), top = h * (i ? 0.76 : 0.94);
      block(x-w, x+w, 0.36, 0.95, 0.19, '#4a6964');
      block(x-w, x+w, 0.95, top, 0.19, '#8eaaa0');
      block(x-w*0.38, x+w*0.38, 1.30, top-0.26, 0.25, '#788f84');
      block(x-w-0.1, x+w+0.1, top, top+0.16, 0.29, '#a4b8ab');
    }
  } else if (kit === 'arcane-vault') {
    // Dense shelving at the edges and a larger unbroken space for the
    // orrery's silhouette. Repeating frames, not random books everywhere.
    block(-half, half, 0, 0.30, 0.23, '#554348');
    block(-half, half, h, h+0.17, 0.30, '#ae9358');
    for (const i of [-2,-1,1,2]) {
      const x = i * half * 0.39, a = x-half*0.16, b = x+half*0.16;
      block(a,b,0.30,h,0.105,'#443139');
      for (const p of [a,b]) block(p-0.05,p+0.05,0.30,h,0.33,'#88704c');
      for (let j=1;j<=4;j++) {
        const bot=(h-0.32)*j/5+0.23;
        block(a,b,bot,bot+0.055,0.31,'#795d4b');
        for(let k=0;k<7;k++) {
          const lo=a+(b-a)*(k+0.15)/7, hi=a+(b-a)*(k+0.83)/7;
          block(lo,hi,bot+0.055,bot+0.13+0.19*hash3(salt,i*55+k,j),0.255,['#798197','#8d576a','#947d52'][(k+j)%3]);
        }
      }
    }
  }
  if (!faces.length) return null;
  const at = P(onWall(F, u, 0, 0)), across = F.U;
  return { ...mount, faces, at, up: H, features: group, reserved(p) {
    const dx=p[0]-F.o[0],dy=p[1]-F.o[1],t=dx*F.U[0]+dy*F.U[1],d=dx*F.N[0]+dy*F.N[1];
    return Math.abs(t-u)<half+0.35 && d>=-0.03 && d<1.25;
  }, across };
}
