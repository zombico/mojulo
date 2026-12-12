// Close street dressing. The plan, walk and collisions are final. Spend a bounded face budget on
// the nearest shop mouths; never roll the city's dice or replace an interactive entrance.
import { faceFrame } from '../architecture/building-facade.js';
import { clearUnits } from '../era/headroom.js';
import { streetBevel } from './street-finish.js';
import { FONT_3X5 } from '../pixelizer/font-3x5.js';
import { litFactor, scaleHex } from '../polygonizer/vexar.js';
import { strHash } from './plan/dice.js';

export function readStreetDetail(value) {
  if (value === undefined || value === false) return null;
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('streetDetail needs { at: [x,y], radius, limit?, polish? }');
  for (const k of Object.keys(value)) if (!['at', 'radius', 'limit', 'polish'].includes(k)) throw new Error('unknown streetDetail.' + k);
  const { at, radius, limit = 8 } = value;
  if (!Array.isArray(at) || at.length !== 2 || !Number.isFinite(at[0]) || !Number.isFinite(at[1])) throw new Error('streetDetail.at is [x,y]');
  if (!Number.isFinite(radius) || radius <= 0) throw new Error('streetDetail.radius must be positive');
  if (!Number.isInteger(limit) || limit < 1 || limit > 24) throw new Error('streetDetail.limit is 1 to 24 shops');
  if (value.polish !== undefined && typeof value.polish !== 'boolean') throw new Error('streetDetail.polish must be boolean');
  return { at: at.slice(), radius, limit, ...(value.polish ? { polish: true } : {}) };
}

// The board measures in metres, the facade pipeline in city units. Distance to the centre of
// the shop (NOT the tower centre). A door scene or walk-in owns its whole ground floor.
export function closeShops(boxes, detail, { seed = 1, units = 1, scale = 1, entries = [] } = {}) {
  const { at, radius, limit } = detail;
  const reserved = new Set(entries.map(e => e.lot)), near = [];
  for (const b of boxes) {
    if (b.kind !== 'building' || b.class || b.site || b.lod || b.tower || b.entrance || b.curtainwall ||
        (b.shape && b.shape !== 'box') || b.z0 !== 0 || b.z1 < scale || !b.front || !b.roadFaces?.includes(b.front)) continue;
    if (b.lot != null && (reserved.has(b.lot) || !b.skin?.storefront)) continue;
    if (b.skin?.storefront === false || b.facade?.noEntrance || b.program === 'industrial') continue;
    const frame = faceFrame(b, b.front);
    if (frame.L < 1.45 * scale) continue;
    const [x, y] = frame.pt(frame.L / 2, 0);
    const dx = x * units - at[0], dy = y * units - at[1], dist = dx * dx + dy * dy;
    if (dist <= radius * radius) near.push({ b, dist });
  }
  near.sort((a, b) => a.dist - b.dist);
  return new Map(near.slice(0, limit).map(({ b }) => [b, {
    scale, ...(detail.polish ? { polish: true } : {}), key: strHash([seed, 'street-v1', b.lot ?? [b.x, b.y].join(','), b.front].join('|')),
  }]));
}

const SHOPS = [
  // fascia, fabric, joinery, sunlit glass
  ['CAFE', '#184943', '#bc5434', '#a36a40', '#699798'],
  ['BOOKS', '#75352b', '#274b52', '#925e40', '#648495'],
  ['DELI', '#25475b', '#ba7938', '#ae7146', '#608589'],
  ['TEA', '#435934', '#507458', '#926441', '#6c9590'],
];
const DARK = '#172935', BRASS = '#e9b967', CREAM = '#ffe9b6';

// Local x is always right as read from the street, y projects out from the wall. All dimensions
// are in the facade kit's 3.66 m units. The shop stands proud of the wall; the door sits back
// within its surround, NOT a cut through the mass. Scaled as a whole for a shrunk legacy frame.
export function shopFaces(box, { key, scale, polish }, light) {
  const F = faceFrame(box, box.front), n = F.normal, right = [-n[1], n[0], 0];
  const [cx, cy] = F.pt(F.L / 2, 0), faces = [];
  const point = ([x, y, z]) => [cx + scale * (x * right[0] + y * n[0]), cy + scale * (x * right[1] + y * n[1]), scale * z];
  const face = (points, color, normal = n) => faces.push({
    corners: points.map(point), fill: scaleHex(color, litFactor(normal, light)), doubleSided: true, group: 'city:shop',
  });
  const panel = (a, b, low, high, y, tint) => face([[a,y,low],[b,y,low],[b,y,high],[a,y,high]], tint);
  const end = (x, back, front, low, high, color, side) => face([[x,back,low],[x,front,low],[x,front,high],[x,back,high]], color, right.map(v => v * side));
  const slab = (a, b, back, front, low, high, color, finishRadius = 0) => {
    if (polish && finishRadius) {
      const size = [b - a, front - back, high - low].map(v => v * scale);
      if (right[1]) [size[0], size[1]] = [size[1], size[0]];
      faces.push(...streetBevel(point([(a + b) / 2, (back + front) / 2, (low + high) / 2]), size, finishRadius * scale,
        color, { light, group: 'city:shop', spec: [0.085, 26] }));
      return;
    }
    panel(a, b, low, high, front, color);
    end(a, back, front, low, high, color, -1);
    end(b, back, front, low, high, color, 1);
    face([[a,back,high],[b,back,high],[b,front,high],[a,front,high]], color, [0,0,1]);
    if (low > 0.025) face([[a,back,low],[b,back,low],[b,front,low],[a,front,low]], color, [0,0,-1]);
  };
  const [name, enamel, fabric, oak, glass] = SHOPS[key % SHOPS.length];
  const half = Math.min(2.6, F.L / scale / 2 - 0.055), door = (key & 4 ? 1 : -1) * half * 0.33;
  const lintel = clearUnits(3.66) + 0.035;
  // Dark reveal behind the jambs, plinth, set-back glazed door and brass pull.
  panel(-half, half, 0, lintel, 0.008, DARK);
  slab(-half, half, 0, 0.084, lintel, lintel + 0.105, enamel, 0.012);
  for (const x of [-half + 0.026, door - 0.178, door + 0.178, half - 0.026]) {
    slab(x - 0.023, x + 0.023, 0, 0.083, 0, lintel, oak);
    panel(x - 0.014, x + 0.014, 0.036, lintel - 0.018, 0.087, enamel);
  }
  panel(door - 0.15, door + 0.15, 0.022, 0.632, 0.015, enamel);
  panel(door - 0.13, door + 0.13, 0.101, 0.608, 0.02, '#345260');
  panel(door - 0.137, door + 0.137, 0.637, lintel - 0.012, 0.024, glass);
  slab(door + 0.09, door + 0.103, 0.02, 0.046, 0.24, 0.377, BRASS);
  panel(door - 0.076, door + 0.047, 0.388, 0.469, 0.027, CREAM);
  for (let i = 0; i < 3; i++) panel(door - 0.06, door + 0.025, 0.407 + i * 0.018, 0.414 + i * 0.018, 0.03, oak);
  slab(door - 0.15, door + 0.15, 0, 0.094, 0, 0.027, '#a69d8b');

  // A flush coir mat and two narrow binding strips at the threshold. The city board's
  // pavement is 3 cm high; the legacy walk is at 0.018 u with joints up to 0.020 u.
  const paving = box.lot != null ? 0.01 : 0.022;
  const flat = (a, b, back, front, z, color) => face([[a,back,z],[b,back,z],[b,front,z],[a,front,z]], color, [0,0,1]);
  flat(door - 0.203, door + 0.203, 0.091, 0.32, paving, '#493e37');
  flat(door - 0.187, door + 0.187, 0.104, 0.307, paving + 0.001, '#986e49');
  for (const y of [0.121, 0.284]) flat(door - 0.187, door + 0.187, y, y + 0.007, paving + 0.002, '#564635');

  // Mullioned transoms and display shelves. Unequal bays follow the door, not a scatter pass.
  for (const [a,b] of [[-half + 0.052, door - 0.202], [door + 0.202, half - 0.052]]) {
    const count = Math.min(4, Math.ceil((b - a) / 0.56)), pitch = (b - a) / count;
    slab(a, b, 0, 0.071, 0, 0.125, enamel);
    slab(a, b, 0, 0.095, 0.125, 0.149, oak);
    for (let i = 0; i < count; i++) {
      const x = a + i * pitch, y = x + pitch;
      panel(x + 0.008, y - 0.008, 0.15, 0.566, 0.033, '#28404a');
      panel(x + 0.008, y - 0.008, 0.586, lintel - 0.018, 0.036, glass);
      face([[x+0.008,0.038,0.36],[y-0.008,0.038,0.433],[y-0.008,0.038,0.566],[x+0.008,0.038,0.566]], glass);
      panel(x + 0.027, y - 0.027, 0.272, 0.286, 0.051, oak);
      for (let j = 0; j < 4; j++) {
        const label = [oak, BRASS, fabric, CREAM][(j + i) % 4], start = x + 0.032 + (pitch - 0.064) * j / 4;
        panel(start, start + (pitch - 0.064) * 0.21, 0.286, 0.32 + ((key + i + 3 * j) % 5) * 0.012, 0.046, label);
      }
      if (i) slab(x - 0.009, x + 0.009, 0.012, 0.061, 0.15, lintel, DARK);
    }
    slab(a, b, 0.012, 0.063, 0.566, 0.586, oak);
  }

  // Fabric hood with a striped or plain valance, and lettering cut from the native microfont.
  const shade = box.skin?.awning !== false && (key & 8) === 0, edge = shade ? 0.396 : 0.132;
  if (shade) {
    const stripes = key & 16 ? 9 : 1;
    for (let i = 0; i < stripes; i++) {
      const x = half * (2 * i / stripes - 1), y = half * (2 * (i + 1) / stripes - 1);
      face([[x,0,lintel+0.258],[y,0,lintel+0.258],[y,edge,lintel+0.105],[x,edge,lintel+0.105]], i % 2 ? CREAM : fabric, [0,0,1]);
    }
  }
  slab(-half, half, shade ? edge - 0.014 : 0.084, edge, lintel, lintel + 0.105, shade ? fabric : enamel);
  // The near end of a fabric hood also reads along the street. End plates close its profile;
  // a small enamel blade between the wall and the hem carries the shop's initial on both sides.
  if (shade) for (const side of [-1, 1]) {
    const x = side * half, outward = right.map(v => side * v);
    face([[x,0,lintel+0.258],[x,edge,lintel+0.105],[x,0,lintel+0.105]], fabric, outward);
    end(x, 0.04, edge, lintel, lintel + 0.105, fabric, side);
    if (side === -1) {
      const y = 0.202, z = lintel + 0.112;
      slab(x - 0.029, x + 0.003, y - 0.117, y + 0.117, lintel, z + 0.112, enamel, 0.009);
      for (const dir of [-1, 1]) {
        const ax = x + (dir < 0 ? -0.033 : 0.007);
        end(ax, y - 0.104, y + 0.104, lintel + 0.012, z + 0.1, BRASS, dir);
        end(ax + dir * 0.004, y - 0.095, y + 0.095, lintel + 0.021, z + 0.091, enamel, dir);
        FONT_3X5.glyphs[name[0]].forEach((row, j) => {
          for (const run of row.matchAll(/1+/g)) {
            const a = y - dir * (run.index - 1.5) * 0.026, h = z + (1.5 - j) * 0.026;
            end(ax + dir * 0.008, a, a - dir * run[0].length * 0.026, h, h + 0.026, CREAM, dir);
          }
        });
      }
    }
  }
  const px = 0.014, left = -(name.length * 4 - 1) * px / 2;
  [...name].forEach((letter, k) => FONT_3X5.glyphs[letter].forEach((row, j) => {
    for (const run of row.matchAll(/1+/g)) {
      const a = left + (4 * k + run.index) * px, z = lintel + 0.017 + (4 - j) * px;
      panel(a, a + run[0].length * px, z, z + px, edge + 0.005, CREAM);
    }
  }));
  // A menu board or a planted trough tucked into the wider display bay, against the wall.
  const c = (door > 0 ? -1 : 1) * (half - 0.235);
  const foot = key & 32 ? 0.123 : 0.164;
  flat(c - foot, c + foot, 0.066, 0.174, paving, '#69594a');
  if (key & 32) {
    slab(c - 0.109, c + 0.109, 0.076, 0.144, 0, 0.298, oak, 0.009);
    panel(c - 0.094, c + 0.094, 0.047, 0.278, 0.149, '#183331');
    for (let j = 0; j < 6; j++) panel(c - 0.065, c + (j % 2 ? 0.043 : 0.067), 0.08 + j * 0.03, 0.087 + j * 0.03, 0.153, j === 5 ? BRASS : CREAM);
  } else {
    slab(c - 0.147, c + 0.147, 0.073, 0.143, 0, 0.122, '#994b34');
    slab(c - 0.154, c + 0.154, 0.07, 0.153, 0.117, 0.139, '#cd8052', 0.007);
    for (let i = 0; i < 9; i++) {
      const x = c - 0.114 + i * 0.028, z = 0.208 + ((key + i * 3) % 5) * 0.017;
      face([[x-0.012,0.103,0.138],[x+0.012,0.103,0.138],[x+(i%2 ? -0.045 : 0.045),0.128,z]], ['#669044','#3c7345','#8eac53'][i%3]);
    }
  }
  return faces;
}
