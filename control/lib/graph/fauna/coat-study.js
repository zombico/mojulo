import { catStyles, catColour } from './cat-styles.js';
// Appearance only. The recipe carries a versioned key. All colour and UVs are
// evaluated on the bind mesh, so even a moving tail keeps its rings.
import { encodePngGrey } from '../landscape/surface-textures.js';

// Sampled from the winter concept sheet, Ash and Ochre respectively:
// saddle, crown, flank, throat. The brush is the 03 cheek at (417,807),
// 111x46 reduced to 40x18, luminance rounded to 4 bits after (Y-70)/6.
const swatches = {
  wolf: ['27272c', '55555f', '8b868e', 'e4d9d2'],
  houseCat: ['4b2b22', '8e4f3d', 'c99972', 'eee2d9'],
};
const brush = `
eeeefd854455555444689aceeeeeeddccb987888
eeeeeffda64455544443421368bdeeeedcca8788
edddeeeefec854444444421000013579bcddcb97
deeeeeedddefd8444444421111100000124689aa
4578abcdeeedeeb6444431111111111110000013
7644345679accdeeb64421111111111111111111
8887644444445679cc9501111111111111001011
8888886545544433456752111111000000000000
8888888875444444443344321000000000000000
8888888888754334443345543110000000000000
6788888888886434444432100012345554444444
4445678998888875322112222333335555555566
4444445678888766b72123333333333455555555
44444444334447dfffffb6311234433345555555
434444556767ffffffffffffa632334444555566
ffffffffffffffffffffffffffffa53334455566
fffffffffffffffffffffffffffffffc74245566
ffffffffffffffffffffffffffffffffffb54666`.replace(/\s/g, '');
const clamp = x => Math.max(0, Math.min(1, x));
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * clamp(t));
const fur = new Set('Coat Sock Ash Fur FurAlt Tip Belly Coal Slate Guard Silver Mist Frost Ivory Skull Snout Cheek Jowl Jaw Brow Pad Ears Muzzle Stripe'.split(' '));

// Three bands: plain directional strokes, tapering tabby bars and tail rings.
// Mirror the brush at its edges. Keep an unpainted white corner for eyes etc.
function atlas(style, winter = false) {
  const w = 256, h = 256, grey = Buffer.alloc(w * h, 255);
  const fold = (x, n) => Math.abs((x % (2 * n)) - n);
  for (let y = 0; y < 240; y++) for (let x = 0; x < w; x++) {
    const t = (y % 80) / 80, u = x / w;
    // Stagger brush rows on plain coats so the reflections do not form a lattice.
    const offset = style ? Math.round(7*Math.sin(.32*y)+.71*y) : 0;
    const grain = parseInt(brush[fold(y, 17) * 40 + fold(x+offset, 39)], 16) / 15;
    const bar = Math.cos(43 * u + 1.7 * Math.sin(5 * t + 9 * u) + grain * .6);
    const mask = y < 80 ? 0 : y < 160 ? clamp((bar - .2 - t * .85) * 5) * clamp(1.6 - 1.7 * t)
      : clamp(3 * Math.sin(41 * u + .5 * grain));
    grey[y * w + x] = Math.round((winter ? 192 + 62 * grain : style ? 216 + 24 * grain : 195 + 60 * grain) * (1 - .55 * mask));
  }
  return { w, h, url: 'data:image/png;base64,' + encodePngGrey(grey, w, h).toString('base64') };
}

// Bind-space shoulder height, rump and nose. Material colours carry the
// species markings, including the fox's stockings and the lynx's black bob.
const winterBounds = { fox: [.39,-.69,.57], lynx: [.65,-.46,.55], brownBear: [1.06,-.94,1.12] };
function winterSurface(mesh, species, opts, painted) {
  const [height, rear, nose] = winterBounds[species];
  const palette = { ...opts.palette }, tint = [], uv = [];
  const colours = new Map();
  for (const [i, tri] of mesh.faces.entries()) {
    const g = mesh.groups[i];
    if (!fur.has(g) || !opts.palette[g]) { tint[i] = opts.tint?.[i]; continue; }
    if (!colours.has(g)) colours.set(g, opts.palette[g].slice(1).match(/../g).map(v => parseInt(v,16)/255));
    const colour = colours.get(g);
    palette[g] = '#ffffff';
    const part = mesh.pointIds[tri[0]].split('/')[0];
    const leg = /Arm|Paw|Digit|pastern|thigh|shin|meta/.test(part);
    const head = /cranium|jaw|ear|ruff|muzzle/i.test(part);
    uv[i] = [];
    tint[i] = tri.map((vi,k) => {
      const [x,y,z] = mesh.vertices[vi], h = z / height;
      let u = (nose-y)/(nose-rear), v = 1.12-h;
      if (leg) { u = 1-h; v = .5 + (Math.abs(x)+y*.18)/height; }
      if (head) { u = (nose-y+Math.abs(x))/height; v = 1.6-h; }
      uv[i].push([.02+.96*clamp(u), 1-(4+72*clamp(v))/256]);
      const dorsal = clamp((h-.72)*3.4);
      const shade = leg ? .7+.38*clamp(h*1.5) : head ? 1.08-.16*dorsal : 1.12-.31*dorsal;
      return colour.map((c,j) => clamp(c*shade*(painted ? 1.13 : 1)*(opts.tint?.[i]?.[k]?.[j] ?? 1)));
    });
  }
  return { ...opts, palette, tint, ...(painted ? { paint: {
    atlas: atlas(true, true), white: [.5,.03], painted: () => false, clothUV: i => uv[i],
  } } : {}) };
}

export function coatOptions(mesh, species, surface, opts, style) {
  if (style != null && (species !== 'houseCat' || !Object.hasOwn(catStyles, style))) throw new Error('Unknown cat style');
  const cat = species === 'houseCat', painted = surface === 'painted-v1';
  if (!painted && surface !== 'vertex-v1') throw new Error('Unknown coat study');
  if (opts.character || opts.paint || opts.fields) throw new Error('Coat study requires plain fauna shading');
  if (Object.hasOwn(winterBounds, species)) return winterSurface(mesh, species, opts, painted);
  if (!cat && species !== 'wolf') throw new Error('Unknown coat study');
  const [dark, crown, flank, cream] = swatches[species].map(hex => hex.match(/../g).map(v => parseInt(v, 16) / 255));
  const palette = { ...opts.palette }, tint = [], uv = [];
  for (const [i, tri] of mesh.faces.entries()) {
    const g = mesh.groups[i];
    if (!fur.has(g)) { tint[i] = opts.tint?.[i]; continue; }
    palette[g] = '#ffffff';
    const part = mesh.pointIds[tri[0]].split('/')[0];
    const tail = part.startsWith('tail'), head = /^(head|cranium|jaw|snout|ear)/i.test(part);
    const leg = /Arm|Paw|Digit|pastern|thigh|shin|meta/.test(part);
    uv[i] = [];
    tint[i] = tri.map((vi, k) => {
      const [x, y, z] = mesh.vertices[vi], side = Math.abs(x);
      const h = cat ? (z - .13) / .13 : (z - .49) / .36;
      let c = mix(flank, dark, (h - .42) * 1.65);
      if (cat) {
        c = mix([1,.68,.37], crown, (h - .22) * .94);
        if (head) c = mix([1,.69,.4], crown, (z - .24) * 17);
        if (tail) c = mix([.96,.58,.32], crown, (z - .22) * 4);
        if (leg) c = mix(cream, [.92,.55,.29], (z - .036) * 21);
        if (part === 'neck') c = mix(cream, [.88,.51,.28], (z - .183) * 14);
      } else {
        if (head) c = mix(flank, crown, (z - .78) * 9);
        if (leg) c = mix(cream, flank, (z - .14) * 3);
        if (tail) c = mix(dark, flank, (z - .28) * 3);
        if (/^(Coal|Slate|Guard|Silver|Mist)$/.test(g)) {
          c = mix(dark, [.78,.78,.82], ['Coal','Slate','Guard','Silver','Mist'].indexOf(g) / 5 + (side - .1) * 1.6);
        }
      }
      if (/^(Ash|Belly|Ivory|Frost|Jaw|Cheek|Jowl|Brow|Fur|FurAlt|Muzzle)$/.test(g)) c = mix(cream, [1,1,.98], side * 4);
      if (/^(Tip|Ears|Stripe)$/.test(g)) c = mix(dark, crown, g === 'Stripe' ? 0 : .48);
      // Project down the flank, along the leg, or outwards from the nose.
      let u = cat ? (.15 - y) / .36 : (.94 - y) / 1.76, v = 1 - h, band = 0;
      if (leg || tail) {
        u = tail && cat ? (z - .18) / .24 : 1 - z / (cat ? .27 : .9);
        v = .5 + (x + y * .13) * (cat ? 5 : 1.7);
        if (cat && tail) band = 2;
        if (cat && /upperArm|thigh/.test(part)) { band = 1; u = (.16 - y) / .36; v = (.26 - z) * 6; }
      } else if (head) {
        u = cat ? (side + .24 - y) * 6 : (side + .99 - y) * 2;
        v = cat ? (.325 - z) * 8 : (1.04 - z) * 2.5;
      } else if (cat && part === 'torso') { band = 1; u = (.16 - y) / .36; v = (.26 - z) * 6; }
      if (!cat && part.startsWith('fur.')) {
        u = (.99 - y + side * .5) * .5;
        v = (.99 - z + y * .24) * .94;
      }
      if (style) {
        c = catColour(style, mesh.vertices[vi], g, part, head, tail, leg, c);
        if (!catStyles[style].bars) band = 0;
      }
      uv[i].push([.02 + .96 * clamp(u), 1 - (80 * band + 4 + 72 * clamp(v)) / 256]);
      return c.map((n, j) => Math.min(1, n * (painted ? 1.13 : 1) * (opts.tint?.[i]?.[k]?.[j] ?? 1)));
    });
  }
  return { ...opts, palette, tint, ...(painted ? { paint: {
    atlas: atlas(style), white: [.5, .03], painted: () => false, clothUV: i => uv[i],
  } } : {}) };
}
