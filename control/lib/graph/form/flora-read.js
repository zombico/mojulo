/**
 * THE FORM RENDER'S FLORA (gen-7): where a trail's plants stand (era/isekai.js plantItems, a form read's `plants`) read
 * into the plants the page grows there, from the gen-7 libraries: a tree as form (form/tree-form.js), a bush and a shrub
 * (form/bush-form.js). A tree kind's leaf form names its species (FLORA_SPECIES; a level naming no kinds takes
 * FLORA_DEFAULT by cluster), a bush kind its habit, a shrub the dome; each species or habit grown once a template, at the
 * level's own height for it (the trees of a kind re-stood to their middle height, not the species' tallest), and every
 * plant a copy of its template, turned by its own dice and scaled to its height. Colours are the cube's: the foliage's
 * and the floor's solved bases (era/cube-light.js) for a crown and a bark, a kind's own pick from the theorist's offer
 * (era/flora-colours.js) solved the same way (its colour over the cube's foliage, times the foliage's base).
 *
 *   floraRead(plants, { kinds, bushKinds, colours, bases, autumn? }) → { templates, barks, trees, n, lod, leafRef, autumn? } | null
 *   treeSizes(plants) → [{ h, r, back?, front? }] each tree's height and crown reach as the form grows it (a tree grown one
 *     way, its scene's `toward`, its reach behind its stem and ahead of it too)
 *     (leafRef: the leaf colour a geometry's tone factors are over, linear: a blossom's or a berry's own colour back)
 *     plants: plantItems' { form, trees, bushes, shrubs, skirt? } (a bamboo or a blossom card: null, its own look stays)
 *     kinds: the card's `trees.leafKinds`; bushKinds: `thickets.kinds`; colours: the cube's (#rrggbb: foliage, grass,
 *     stone, floor, accent); bases: the cube light's linear bases (foliage, floor)
 *     templates: [{ kind: 'tree' | 'bush', name, height, radius, wood, woodFar?, clumps, sites, clumpGeo, sprayGeo, bark, litter?,
 *       pad, detail, adorn? }] (geometry packed: Float32, Int8, Uint8, Uint16/32 as base64)
 *     barks: { key: { metres, depth, base, normal, orm, height } } (PNG data URLs, BARK_SIZE a side)
 *     trees: Float32 base64, FLORA_STRIDE a plant: x y z, scale, yaw, leaf rgb (linear), bark rgb (a tint over the
 *       bark's own), template, soft (1 a bush walked through, SKIRT_FLAG a skirt's tree)
 * Deterministic; templates cached a process (the grower is the cost).
 */
import { treeForm, crossClumps, massCrown, majorBalls, anchorBlobs, TREE_FORM } from './tree-form.js';
import { bambooForm } from './bamboo-form.js';
import { bushForm, bushBlossom, bushBerries, bushPuffs, ADORN, BUSH_HABITS } from './bush-form.js';
import { barkMaterial } from './bark-material.js';
import { leafSpray, leafClump, needleHabit } from '../vegetation/sprays.js';
import { leafCross, leafShape as leafOutlineOf, LEAF_SHAPES } from '../vegetation/twigs.js';
import { ARCHITECTURES } from '../vegetation/grow.js';
import { FLOCK_TABLE } from '../scene/channels/form-flock.js';
import { TONES, blobTris } from '../vegetation/tree-mesh.js';
import { SPECIES } from '../vegetation/species.js';
import { readKind } from '../era/leaf-forms.js';
import { readBush } from '../era/thickets.js';
import { floraColours } from '../era/flora-colours.js';
import { encodePng } from '../landscape/surface-textures.js';
import { hashN } from './tree-form.js';

/** The species each leaf form grows as (a tree kind's `form`); a level naming no kinds, its clusters among these. */
export const FLORA_SPECIES = Object.freeze({ spray: 'beech', plate: 'cherry', weep: 'willow', tuft: 'oak', whorl: 'pine', spire: 'spruce' });
export const FLORA_DEFAULT = Object.freeze(['beech', 'oak', 'maple']);
/** The painted groups the form's plants are drawn in place of (beside the land's own crowns and wood, and the stamped
 *  stock trees' copies): a gritty crown's core and chips, the shrubs, the walked-through bushes. */
export const FLORA_HIDES = Object.freeze(['isekai:crown', 'isekai:wood', 'isekai:core', 'isekai:chips', 'flora:bush', 'flora:brush-wood', 'flora:brush', 'flora:brush-chips', 'isekai:culm', 'isekai:spray']);
/** A bamboo card's culms (era/isekai.js bambooItems) grow as this species (vegetation/bamboo.js: the running grove's
 *  straight culms), a few templates (`BAMBOO_VARIANTS`) each a culm of its own. */
export const FLORA_BAMBOO = 'moso', BAMBOO_VARIANTS = 3;
/** How far a culm's colour goes toward the level's foliage (its own species' green the rest). */
export const CULM_TO_LEAF = 0.7;
/**
 * Where the form grows its plants: the box round every plant it will grow (a tree's crown reach beyond its foot), and the
 * painted groups it grows in place of there (landRead's `grown`: those faces in the box are not read as land; a far
 * clump on the skirt, out past it, still is). Null where it grows none (a bamboo or blossom card, nothing placed).
 */
export function floraBox(plants, reach = 8) {
  if (!plants || plants.form === 'blossom') return null;
  const all = [...plants.trees, ...plants.bushes, ...plants.shrubs, ...(plants.form === 'bamboo' ? [] : plants.skirt ?? [])];
  if (!all.length) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of all) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  return { box: [x0 - reach, y0 - reach, x1 + reach, y1 + reach], groups: [...FLORA_HIDES] };
}
/** A shrub (era/shrubs.js) as a bush: the dome. */
export const SHRUB_HABIT = 'spray';
/** A plant's packed stride, the bark's texture size, the heights a template is grown at (m, to the nearest), the
 *  geometry variants a template carries (each clump and spray takes one by its index). */
/** A plant's last slot: 1 soft (a walker brushes it), SKIRT_FLAG past the walk (no litter round it, never brushed). */
export const SKIRT_FLAG = 2;
export const FLORA_STRIDE = 13, BARK_SIZE = 128, HEIGHT_STEP = 3, VARIANTS = 2;
/** Where a crown is drawn as what (m from the eye): its sprays in over [detail]; to `mid` whole; past it the clumps a
 *  share kept (`keep`, grown by `grow` to hold the cover) and the wood its thick axes; past `far` nothing but its copy's
 *  clumps (the page's fog takes it). A crossed crown (vegetation/twigs.js) keeps every clump far off, each with `half` its
 *  leaves, larger. */
/** A crossed broadleaf on a trail stands `FLORA_TALL` × its species' heights (vegetation/species.js), a grown tree over
 *  the walker: its first limbs past two people's heights at the level's middle tree. */
export const FLORA_TALL = 1.25;
/** THE PLANTS' BUDGET: a plant placed on a form page spends at most `perM2` triangles a square metre of its side's
 *  silhouette (its crown's width × its height), and never under `floor`: a half-metre bush is not drawn with a house's
 *  triangles, a tall tree keeps its own. Over it, a plant gives up, in turn, its sprays (the crown holds the outline),
 *  its leaves' outlines (a leaf one width, four triangles), and clumps by their rank (at least `least`), each kept
 *  clump grown to hold the crown's cover, the kept ranked again. Every template carries what it spends (`budget`). */
export const FLORA_BUDGET = Object.freeze({ perM2: 300, floor: 120, least: 3 });
/** The most a reader that draws more raises the budget by (`plants.budget`, a whole multiple: an engine's handoff,
 *  scene/handoff.js `budget`). 1, or absent: every template as it was. */
export const FLORA_BUDGET_MOST = 16;
const budgetOf = (plants) => (Number.isInteger(plants?.budget) && plants.budget > 1 ? Math.min(FLORA_BUDGET_MOST, plants.budget) : 1);

/** A plant's form within the budget: { clumps, sites, lean, budget: { area, cap, tris, kept } }; `tris` its triangles
 *  as drawn near (wood, clumps, sprays). */
export function budgeted(form, { clumpTris, leanTris, sprayTris, woodTris, canLean = true, scale = 1 }) {
  const R = Math.max(0.25, ...form.clumps.map((c) => Math.hypot(c.p[0], c.p[1]))), area = 2 * R * form.height;
  const cap = Math.max(FLORA_BUDGET.floor, FLORA_BUDGET.perM2 * area) * scale, n = form.clumps.length;
  const cost = (k, lean, sprays) => woodTris + k * (lean ? leanTris : clumpTris) + (sprays ? form.sites.length * sprayTris : 0);
  if (cost(n, false, true) <= cap) return { clumps: form.clumps, sites: form.sites, lean: false, budget: { area: r4(area), cap: Math.round(cap), tris: cost(n, false, true), kept: n } };
  if (cost(n, false, false) <= cap) return { clumps: form.clumps, sites: [], lean: false, budget: { area: r4(area), cap: Math.round(cap), tris: cost(n, false, false), kept: n } };
  const lean = canLean, per = lean ? leanTris : clumpTris;
  const k = Math.min(n, Math.max(FLORA_BUDGET.least, Math.floor((cap - woodTris) / Math.max(1, per))));
  const kept = [...form.clumps].sort((a, b) => a.r - b.r).slice(0, k), grow = Math.sqrt(n / kept.length);
  return { clumps: kept.map((c, i) => ({ ...c, s: r4(c.s * grow), r: r4(i / kept.length) })), sites: [], lean,
    budget: { area: r4(area), cap: Math.round(cap), tris: cost(kept.length, lean, false), kept: kept.length } };
}
/** The plants' near ladder (channels/form-flora.js): a plant's sprays inside `detail` (m, in and out), on the `sprayed`
 *  nearest; whole until `mid` (m) for a camera without the view cone (an aerial), its card past it (no grown far crown:
 *  a far crown of fewer clumps grown read as a bubble). */
export const FLORA_LOD = Object.freeze({ detail: Object.freeze([6, 16]), mid: 25, sprayed: 6 });

/** A mass crown's blob (form/tree-form.js massCrown): a sphere of `detail` subdivisions, squashed `squash` up, its colour
 *  the leaf's × `shade` (the crown's inside), scaled to each blob's radius on the page; a major ball `ball` subdivisions
 *  (it is big: a coarse one shows its facets). */
export const MASS_BLOB = Object.freeze({ detail: 1, ball: 2, squash: 0.85, shade: 0.82,
  // (a major ball read as a CROWN, not a sphere: its surface pushed in and out by broad lumps (`amp` of its radius, at
  // `freq` lumps round it), wider than tall (`wide` across, `top` its upper half's height), its underside flatter
  // (`bottom`), its faces lit by which way they face (`tones`: the leaf's × these, up, side, under); `variants` of them,
  // each turned its own way on the page)
  lobe: Object.freeze({ amp: 0.17, freq: Object.freeze([2.6, 4.3]), wide: 1.12, top: 0.92, bottom: 0.55, tones: Object.freeze([1.05, 0.84, 0.6]), variants: 3 }) });
/** THE REALISTIC TREE (a stage's `crowns: 'realistic'`): the grown tree itself, its crown its own leaves, grown `older`
 *  × its species' years (a young tree re-stood tall is bare: an older one has the limbs and the ends a grown tree has)
 *  and stood in the canopy form; far off, its card FULL (`far`, channels/form-flora.js FLORA_FAR): its crown's mass (its
 *  major balls and the lobes joining them, form/tree-form.js majorBalls) baked under its leaves, at `shade` of the
 *  leaf's tone, its edge broken past `rim` of its radius as a crown's edge is, and each leaf grown by `leaf` texels: the
 *  far crown its whole mass in pixels, for no geometry (`discs`: off while its balls are drawn as cups, their own
 *  triangles baked). Its crown's masses steer its limbs (tree-form.js EVOKE: grown from them back to the trunk) and
 *  are not drawn: its leaves are CLOUDS of puffs (PUFF) on its limbs' sections (tree-form.js CLOUD), its least bundles
 *  and its leaf bundles on its puffs' faces for what the plain crown's triangles leave: no leaf off a cloud. */
export const REALISTIC = Object.freeze({ older: 1.25,
  // (TALL: its lowest limb and its lowest leaf `headroom` m over its foot at least, out of a grown figure's reach (one
  // 1.8 m tall reaches about 2.3 m); a tree placed smaller is raised to it, and one that then would crowd a crown kept
  // left out; its template says its own lowest, `clear`, in its metres)
  headroom: 3,

  // (its crown a CLOUD: `k` masses (the fewer for a sparse crown, the more for a full one), overlapping (`sep` over 1:
  // their radii may sum past the distance between them), each its own size)
  cloud: Object.freeze({ k: Object.freeze([6, 8]), sep: 1.45, joined: false }),
  // (each mass OFF the trunk's axis: moved out, away from it, by `off` × its radius: none sits centred over the stem,
  // each out on the branch that carries it, tree-form.js EVOKE)
  off: 0.4, far: Object.freeze({ shade: 0.8, rim: 0.6, leaf: 0.5, squash: 0.85, discs: false }),
  // (a tree that GROWS ONE WAY, its scene's `toward` (a street tree, away from the houses): grown lopsided toward +x, its
  // masses behind its stem drawn in to 1 − `back` of their reach and all moved `front` × the crown's reach forward, its
  // limbs grown to them, so its crown reaches over the street and keeps off the house; turned on the page to face its way)
  lean: Object.freeze({ back: 0.6, front: 0.2 }) });
/**
 * A REALISTIC TREE'S HABIT, by its species (a species with no row takes `default`'s): what makes a kind of tree read
 * as itself on the one primitive (tree-form.js limbTree):
 *  - `trunk` { form: single | Y (forked high) | V (forked low), fork: its share of the height, spread: each stem's lean
 *    off upright in degrees, girth: × the trunk's and the stems', lead: the leader's share of the crown };
 *  - `limbs` { girth: × a limb's, climb: degrees over the level a limb leaves at };
 *  - `twigs` (tree-form.js EVOKE.twigs' keys: `n`, `fan`, `climb`, a drooping kind's under the level, `length`, `size`);
 *  - `crown` { wide: × its masses' reach from the trunk, flat: its masses drawn up toward its top (0 none, 1 all) };
 *  - `puff` (PUFF's keys: `wide`, `long` along its twig, `top`, `bottom`) and `cloud` (tree-form.js CLOUD's keys:
 *    `size`, `sit`, a hanging kind's under its twig). A new kind of tree is a row.
 */
export const REALISTIC_HABITS = Object.freeze({
  default: Object.freeze({}),
  // (an oak: a short bole forking into a broad Y, thick limbs climbing low, wide flat-bottomed clouds)
  oak: Object.freeze({ trunk: { form: 'Y', fork: 0.5, spread: 26, girth: 1.3 }, limbs: { girth: 1.2, climb: 28 }, twigs: { fan: 95, climb: 15 }, crown: { wide: 1.1 }, puff: { wide: 1.2, top: 0.75, bottom: 0.4 }, cloud: { size: 0.55 } }),
  // (a beech: one leader high into a rounded crown, smooth round clouds)
  beech: Object.freeze({ trunk: { lead: 0.85, girth: 1.1 }, puff: { wide: 1.08, top: 0.95, bottom: 0.5 } }),
  // (a maple: a Y high in a round dome)
  maple: Object.freeze({ trunk: { form: 'Y', fork: 0.42, spread: 20 }, twigs: { fan: 80 }, puff: { wide: 1.0, top: 1.0, bottom: 0.55 } }),
  // (a cherry: a V low, its limbs spreading, its clouds flat plates along its twigs)
  cherry: Object.freeze({ trunk: { form: 'V', fork: 0.12, spread: 26, girth: 0.9 }, limbs: { climb: 26 }, twigs: { fan: 110, climb: 8 }, crown: { wide: 1.15, flat: 0.25 }, puff: { wide: 1.3, long: 1.25, top: 0.55, bottom: 0.35 }, cloud: { size: 0.55 } }),
  // (a willow: a Y, its twigs falling, its clouds hanging tall under them)
  willow: Object.freeze({ trunk: { form: 'Y', fork: 0.38, spread: 30 }, twigs: { n: 4, fan: 90, climb: -55, length: 1.3 }, puff: { wide: 0.75, top: 0.9, bottom: 1.6 }, cloud: { sit: -0.2, size: 0.45 } }),
  // (a schefflera: a bole into an umbrella of flat plates)
  schefflera: Object.freeze({ trunk: { lead: 0.7 }, limbs: { climb: 50 }, twigs: { fan: 120, climb: 5 }, crown: { flat: 0.5 }, puff: { wide: 1.5, long: 1.2, top: 0.45, bottom: 0.3 } }),
  // (a birch: slender, a high leader, a light trunk, small loose clouds a little drooping)
  birch: Object.freeze({ trunk: { lead: 0.9, girth: 0.7 }, limbs: { girth: 0.75, climb: 45 }, twigs: { n: 2, fan: 60, climb: -10 }, crown: { wide: 0.8 }, puff: { wide: 0.9, top: 1.1, bottom: 0.7 }, cloud: { size: 0.38 } }),
  // (a poplar: a column, steep limbs close to its leader, tall clouds)
  poplar: Object.freeze({ trunk: { lead: 0.95 }, limbs: { climb: 68 }, twigs: { n: 2, fan: 40, climb: 60 }, crown: { wide: 0.45 }, puff: { wide: 0.85, top: 1.5, bottom: 0.8 }, cloud: { size: 0.45 } }),
  // (an acacia: a Y fanning out under a flat, wide crown, its clouds thin plates)
  acacia: Object.freeze({ trunk: { form: 'Y', fork: 0.35, spread: 34 }, limbs: { climb: 40 }, twigs: { fan: 120, climb: 3 }, crown: { wide: 1.35, flat: 0.75 }, puff: { wide: 1.45, long: 1.3, top: 0.4, bottom: 0.25 }, cloud: { size: 0.6 } }),
});
export const habitOf = (species) => REALISTIC_HABITS[species] ?? REALISTIC_HABITS.default;
/**
 * A REALISTIC CROWN AS FLOCK (the realistic crown's setting, on unless a stage says `flock: false`): its puffs drawn as
 * porous sponge the light passes through, its skin carrying its species' own leaves at their true size
 * (channels/form-flock.js draws it). `leaves` whether its skin carries them; `shadow` its crown's shadow: 'sponge' (the
 * sponge's holes in it), 'solid' (the puffs whole), 'none'.
 */
export const FLOCK = Object.freeze({ leaves: true, shadow: 'sponge', shadows: Object.freeze(['sponge', 'solid', 'none']),
  // (in the FALL, a flock tree sheds as it turns: its share of the level's `autumn`, AUTUMN, × `shed`, how much of its
  // leaves a fully turned tree has let go; the page thins its sponge and its leaves by it, channels/form-flock.js fall)
  shed: 0.85 });
/** A stage's `flock` word (`true` | `false` | { leaves?, shadow? }) → its settings, or null for none. */
export function readFlock(v = true) {
  if (v === false) return null;
  if (v === true || v === undefined) return { leaves: FLOCK.leaves, shadow: FLOCK.shadow };
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('flock is true, false or { leaves?, shadow? } (a realistic crown drawn as porous sponge with its own leaves)');
  for (const k of Object.keys(v)) if (!['leaves', 'shadow'].includes(k)) throw new Error(`flock: '${k}' is not a setting (leaves, shadow)`);
  if (v.leaves !== undefined && typeof v.leaves !== 'boolean') throw new Error('flock.leaves is true or false');
  if (v.shadow !== undefined && !FLOCK.shadows.includes(v.shadow)) throw new Error(`flock.shadow is ${FLOCK.shadows.join(', ')}`);
  return { leaves: v.leaves ?? FLOCK.leaves, shadow: v.shadow ?? FLOCK.shadow };
}
/** THE CROWNS a scene's broadleaves are read as (a stage's, a geotown's or a geocity's `crowns` word): by name, or
 *  `{ form, flock? }` (`flock` a realistic crown's alone: FLOCK, on unless `flock: false`) → the plants' `crowns` and their
 *  `flock`. */
export const CROWNS = Object.freeze(['hybrid', 'masses', 'blobs', 'realistic']);
/** A `crowns` word's reading by name (the word itself, or its `form`). */
export const crownsForm = (c) => (c && typeof c === 'object' && !Array.isArray(c) ? c.form : c);
export function readCrowns(c) {
  const form = crownsForm(c);
  if (!CROWNS.includes(form)) throw new Error(`crowns is ${CROWNS.join(' or ')}, or { form, flock? } (how the form render reads its broadleaves' crowns)`);
  if (form !== c) {
    for (const k of Object.keys(c)) if (!['form', 'flock'].includes(k)) throw new Error(`crowns.${k} is not a setting (form, flock)`);
    if (c.flock !== undefined && form !== 'realistic') throw new Error('crowns.flock is a realistic crown\'s setting');
  }
  const flock = form === 'realistic' ? readFlock(form === c ? true : c.flock) : null;
  return { crowns: form, ...(flock ? { flock } : {}) };
}
/** A species' leaf as the flock's skin carries it: the grower's own leaf length (m: its architecture's, never the
 *  species' stylized `leafScale`) and its outline's half-width along the midrib (× the length, FLOCK_TABLE entries from
 *  the petiole to the tip; vegetation/twigs.js LEAF_SHAPES). null for a needled tree or one without a leaf. */
export function flockLeaf(species) {
  const S = SPECIES[species], A = S && ARCHITECTURES[S.arch];
  if (!A || A.needles || A.frond) return null;
  return flockLeafOf({ leafSize: A.leafSize, outline: leafOutlineOf(species) });
}
/** The same for a bush's LEAF (form/bush-form.js BUSH_HABITS `leaf`: { leafSize, outline }); null for a needled one. */
export function flockLeafOf(leaf) {
  const sh = leaf && !leaf.needle && LEAF_SHAPES[leaf.outline];
  if (!sh || !(leaf.leafSize > 0)) return null;
  return { length: r4(leaf.leafSize), w: Array.from({ length: FLOCK_TABLE }, (_, i) => r4(Math.max(0, sh.w(i / (FLOCK_TABLE - 1))))) };
}
/** The kinds grown for the realistic look alone, which no leaf form names: a scene reaches one by a kind's `species`
 *  word (`{ form, species }`, speciesFor). */
export const REALISTIC_KINDS = Object.freeze(['birch', 'poplar', 'acacia']);
/** A realistic crown's PUFF (tree-form.js CLOUD): a lobe as a major ball's is (MASS_BLOB.lobe), coarser (`detail`),
 *  its lumps softer (`amp`), its underside flat (`bottom`): a cloud's puff, sitting on its branch. `variants` of them. */
export const PUFF = Object.freeze({ detail: 1, amp: 0.12, freq: Object.freeze([2.4, 3.9]), wide: 1.05, top: 0.95, bottom: 0.45, tones: MASS_BLOB.lobe.tones, variants: 4 });
// a major ball as a crown's lobe (MASS_BLOB.lobe): a sphere twice subdivided, each corner moved by its own way out of the
// middle alone (so the shared corners stay shared: the surface closed), its faces toned by which way they face
function lobeTris(seed, L = MASS_BLOB.lobe, detail = MASS_BLOB.ball) {
  const h = (k) => hashN(seed * 977 + k), ph = Array.from({ length: 6 }, (_, k) => h(k) * Math.PI * 2);
  const at = (q) => {
    const l = Math.hypot(q[0], q[1], q[2]) || 1, d = [q[0] / l, q[1] / l, q[2] / l];
    const b = 1 + L.amp * (Math.sin(L.freq[0] * d[0] + ph[0]) * Math.sin(L.freq[0] * d[1] + ph[1]) + 0.6 * Math.sin(L.freq[1] * d[2] + ph[2]) * Math.cos(L.freq[1] * d[0] + ph[3]) + 0.4 * Math.sin(L.freq[1] * d[1] + ph[4] + 2 * d[2]));
    return [d[0] * L.wide * (L.long ?? 1) * b, d[1] * L.wide * b, d[2] * (d[2] >= 0 ? L.top : L.bottom) * b].map(r4);
  };
  const leaf = TONES.leaf, tone = (k) => leaf.map((v) => Math.min(255, Math.round(v * L.tones[k] * MASS_BLOB.shade)));
  return blobTris([0, 0, 0], [1, 1, 1], leaf, { detail }).map((t) => {
    const p = t.p.map(at), u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], v = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], nz = n[2] / (Math.hypot(...n) || 1);
    return { p, c: tone(nz > 0.35 ? 0 : nz > -0.25 ? 1 : 2), kind: 'leaf' };
  });
}
const CACHE = new Map();
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
// (a cube's colour as written, #rrggbb, or as the theorist stamps it, rgb bytes)
const hexRgb = (h) => (Array.isArray(h) ? h.slice(0, 3) : [1, 3, 5].map((i) => parseInt(String(h).slice(i, i + 2), 16)));
const r4 = (v) => Math.round(v * 1e4) / 1e4;

// a geometry's triangles packed: positions, and each vertex's colour as its factor over the plant's leaf (× 128, so the
// page multiplies the plant's own leaf colour by it and a leaf keeps its tone's spread)
const LEAF_REF = [0, 1, 2].map((k) => (lin(TONES.leaf[k]) + lin(TONES.leafLit[k])) / 2);
function packGeo(tris) {
  const p = new Float32Array(tris.length * 9), c = new Uint8Array(tris.length * 9);
  // (a twig's strip, `wood`, the plant's leaf a shade darker: its brown over the leaf's green would tint it the leaf's
  // colour's opposite)
  tris.forEach((t, i) => t.p.forEach((q, j) => { p.set(q.map(r4), i * 9 + j * 3); const col = t.c || [128, 128, 128]; for (let k = 0; k < 3; k++) c[i * 9 + j * 3 + k] = t.kind === 'wood' ? 70 : Math.min(255, Math.round((lin(col[k]) / LEAF_REF[k]) * 128)); }));
  return { p: b64(p), c: b64(c), n: tris.length };
}
const packWood = (W) => {
  const nv = W.pos.length / 3, I = nv > 65535 ? Uint32Array : Uint16Array;
  // (a culm's vertex colours, sRGB bytes: its own colour and its node bands; a tree's wood takes its bark instead)
  return { pos: b64(Float32Array.from(W.pos)), nrm: b64(Int8Array.from(W.nrm, (v) => Math.round(v * 127))), uv: b64(Float32Array.from(W.uv)), idx: b64(I.from(W.idx)), big: nv > 65535, ...(W.col ? { col: b64(Uint8Array.from(W.col)) } : {}) };
};
// a needled crown's sleeves packed: the tube as wood is, and each vertex's offset from its run's axis and the axis's run
const packSleeve = (W) => ({ ...packWood(W), out: b64(Float32Array.from(W.out)), ax: b64(Int8Array.from(W.ax, (v) => Math.round(v * 127))), radius: W.radius });
// clumps and sites packed: p o d (9), scale, depth, rank
const packSites = (L) => { const a = new Float32Array(L.length * 12); L.forEach((s, i) => a.set([...s.p, ...s.o, ...s.d, s.s, s.e, s.r], i * 12)); return b64(a); };

function template(kind, name, form, leaf, extra = {}) {
  return {
    kind, name, height: r4(form.height), radius: r4(Math.max(...form.clumps.map((c) => Math.hypot(c.p[0], c.p[1])), 0.5)),
    wood: packWood(form.wood), ...(form.woodFar ? { woodFar: packWood(form.woodFar) } : {}),
    clumps: packSites(form.clumps), sites: packSites(form.sites), nClumps: form.clumps.length, nSites: form.sites.length,
    clumpGeo: Array.from({ length: VARIANTS }, (_, k) => packGeo(leafClump(leaf, { seed: 17 + k }).tris)),
    sprayGeo: Array.from({ length: VARIANTS }, (_, k) => packGeo(leafSpray(leaf, { seed: 31 + k }).tris)),
    bark: form.bark, pad: !!form.pad, ...(form.detail ? { detail: form.detail } : {}), ...(form.trunk ? { trunk: form.trunk } : {}), ...extra,
  };
}
// (a realistic template's own parts, for the painted era to draw the same tree: its wood's chains, its puffs and their
// shape; kept beside the template, never in the payload)
const SKELETON = new WeakMap();
/** A realistic template's parts: { chains: [{ pts, rs, order }], puffs: [{ p, o, s }], puff } in the template's own
 *  frame (its foot at the origin, its height the template's), or null for a template drawn plain. */
export const realisticParts = (T) => SKELETON.get(T) ?? null;
function treeTemplate(species, height, crowns = null, lean = false, budget = 1) {
  // (`crowns`: 'hybrid', a broadleaf's bundles each with a blob in it, vegetation/twigs.js CORE; 'masses', its bundles
  // gathered round a few big blobs, the leaf mass round its branches, and moved onto their surfaces, form/tree-form.js
  // massCrown: the crown's volume for the triangles it had; a needled crown is as it was)
  const core = crowns === 'hybrid', masses = crowns === 'masses', tips = crowns === 'blobs', real = crowns === 'realistic';
  const key = `tree:${species}:${height}${crowns ? `:${crowns}` : ''}${lean && real ? ':lean' : ''}${budget > 1 ? `:x${budget}` : ''}`;
  if (!CACHE.has(key)) {
    // (a broadleaf's crown as CROSSES, vegetation/twigs.js: its wood drawn to the twig, a bundle of small crossed leaves
    // of its own outline along each drawn shoot, no sprays; far off, its card, baked from these same leaves
    // (channels/form-flora.js FLORA_FAR). A needled crown keeps its clumps and sprays)
    const crossed = !needleHabit(species);
    // (a budget raised, `plants.budget`: its leafy shoots gathered in finer cells, so there are more bundles to keep:
    // a cell's side by the root of the multiple, the crown's surface holding that many times the bundles)
    const dense = budget > 1 && crossed ? { clumpCell: TREE_FORM.clumpCell / Math.sqrt(budget) } : {};
    // (a crown a stage's `crowns` reads stands in the CANOPY FORM, form/tree-form.js CANOPY: a bare stem, a wider crown)
    // ('realistic': grown older, REALISTIC.older)
    const S = SPECIES[species], older = real && S.kind === 'tree' ? { years: Math.round((S.growth ? S.growth[S.growth.length - 1].years : S.years) * REALISTIC.older) } : {};
    const F = treeForm(species, { seed: S.specimen ?? 1, ...older, far: true, twigs: crossed, ...dense, mature: { toHeight: 0.95, range: [1, 2], cambium: 2.2, aim: height }, ...(crowns && crossed ? { canopy: true } : {}) });
    // (a needled crown: its needles in sleeves round its leafy shoots, channels/form-flora.js; no needle a polygon)
    if (!crossed) CACHE.set(key, { ...template('tree', species, F, species), ...(F.sleeve ? { sleeve: packSleeve(F.sleeve) } : {}) });
    else {
      // (within the plants' budget, FLORA_BUDGET: its bundles by rank, each grown)
      // (a budget raised: its bundles as big as the tree's own at the plain budget, so the finer cells fill its crown and
      // do not only divide it; the plain tree grown once more to read that size)
      const sOwn = budget > 1 ? (crossClumps(treeForm(species, { seed: S.specimen ?? 1, ...older, far: true, twigs: crossed, mature: { toHeight: 0.95, range: [1, 2], cambium: 2.2, aim: height }, ...(crowns && crossed ? { canopy: true } : {}) }))[0]?.s ?? null) : null;
      const C0 = crossClumps(F).map((c) => (sOwn && !c.w && c.s < sOwn ? { ...c, s: sOwn } : c)), xt = leafCross(species, { seed: 17, core }).tris.length;
      // ('realistic' only where its crown has masses to read: a species whose growth bears none keeps its plain tree)
      const R = real && C0.length > 0;
      if (real && !R) CACHE.set(key, treeTemplate(species, height, null, false, budget));
      else {
        // ('blobs': the crown's 3 or 4 major balls, its leaves set aside, tree-form.js majorBalls: its form studied alone)
        // ('realistic': the same balls and their joining lobes under its leaves, REALISTIC: its crown's mass near, as its
        // card has it far)
        const M0 = masses ? massCrown(C0) : tips || R ? { ...majorBalls(C0, R ? REALISTIC.cloud : {}), clumps: C0 } : null;
        // ('realistic': each mass moved off the trunk's axis, REALISTIC.off)
        // (and shaped by its habit's crown: its reach × `wide`, its masses drawn up toward its top by `flat`)
        const HB = habitOf(species), CR = HB.crown || {}, zTop = M0 && R ? Math.max(...M0.blobs.map((b) => b.p[2])) : 0;
        if (R) M0.blobs = M0.blobs.map((b) => { const h = Math.hypot(b.p[0], b.p[1]), a = h > 1e-3 ? Math.atan2(b.p[1], b.p[0]) : b.r * 2 * Math.PI, H = (h + REALISTIC.off * b.s) * (CR.wide ?? 1);
          return { ...b, p: [r4(H * Math.cos(a)), r4(H * Math.sin(a)), r4(b.p[2] + (zTop - b.p[2]) * (CR.flat ?? 0))], o: [r4(Math.cos(a)), r4(Math.sin(a)), 0] }; });
        // ('realistic', grown one way, REALISTIC.lean: its masses behind its stem drawn in, all moved forward, toward +x)
        if (R && lean) { const L = REALISTIC.lean, Rc = Math.max(0.5, ...M0.blobs.map((b) => Math.hypot(b.p[0], b.p[1])));
          M0.blobs = M0.blobs.map((b) => { const x = (b.p[0] < 0 ? b.p[0] * (1 - L.back) : b.p[0]) + L.front * Rc, y = b.p[1], l = Math.hypot(x, y) || 1; return { ...b, p: [r4(x), r4(y), b.p[2]], o: [r4(x / l), r4(y / l), 0] }; }); }
        // (each blob held to the wood that is drawn: none floats over a twig the cut left out)
        // ('realistic': grown again with its wood EVOKED by its balls, tree-form.js EVOKE: a limb only where it carries
        // one, no hair-thin twig; and its leaves only on its balls)
        const FE = R ? treeForm(species, { seed: S.specimen ?? 1, ...older, far: true, twigs: crossed, ...dense, mature: { toHeight: 0.95, range: [1, 2], cambium: 2.2, aim: height }, canopy: true, evoke: { balls: M0.blobs, habit: HB } }) : null;
        const W = FE ?? F;
        // ('realistic': its crown the CLOUDS on its limbs' sections, tree-form.js CLOUD, its masses only where they led the
        // limbs; its leaves only on its clouds)
        // (its leaves ON its clouds: a bundle on a puff's upper, outer face, facing out, at its bundles' middle size, for
        // what the plain tree's triangles leave once its wood and its puffs are paid: the leaf at the clouds' edges)
        if (FE) {
          M0.blobs = FE.clouds;
          const sMid = [...C0.map((c) => c.s)].sort((a, b) => a - b)[Math.floor(C0.length / 2)] ?? 0.5, tris = (w) => (w.idx || []).length / 3;
          // (the plain tree it stands for: its species at its height, crowned as a scene without `crowns` has it)
          const plain = treeTemplate(species, height, null, false, budget).budget.tris;
          // (its puffs too within it: past what is left once its wood is paid, its smallest puffs given up, the tails of
          // its clouds' runs, so its clouds keep their bodies)
          const pt = lobeTris(17, { ...PUFF, ...(HB.puff || {}) }, PUFF.detail).length, most = Math.max(1, Math.floor((plain - tris(W.wood)) / pt));
          if (M0.blobs.length > most) { const keep = new Set(M0.blobs.map((b, i) => i).sort((i, j) => M0.blobs[j].s - M0.blobs[i].s || i - j).slice(0, most)); M0.blobs = M0.blobs.filter((b, i) => keep.has(i)); }
          const room = Math.max(0, Math.floor((plain - tris(W.wood) - M0.blobs.length * pt) / Math.max(1, xt)));
          M0.clumps = M0.blobs.map((b, i) => {
            const h = (k) => hashN(i * 977 + k), az = 2 * Math.PI * h(1), up = 0.3 + 0.6 * h(2), w = Math.sqrt(1 - up * up), o = [Math.cos(az) * w, Math.sin(az) * w, up];
            return { p: b.p.map((v, k) => r4(v + o[k] * b.s * 0.92)), o: o.map(r4), d: [r4(-Math.sin(az)), r4(Math.cos(az)), 0], s: r4(sMid), e: 0.7, r: r4(h(3)) };
          }).sort((a, b) => a.r - b.r).slice(0, room);
        }
        const M = M0 && tips ? { ...M0, blobs: anchorBlobs(M0.blobs, W.wood.pos) } : M0, blobGeo = R ? packGeo(lobeTris(17, { ...PUFF, ...(HB.puff || {}) }, PUFF.detail)) : M ? packGeo(blobTris([0, 0, 0], [1, 1, MASS_BLOB.squash], TONES.leaf.map((v) => Math.round(v * MASS_BLOB.shade)), { detail: tips ? MASS_BLOB.ball : MASS_BLOB.detail })) : null;
        // (a mass crown's blobs spend from its budget as its wood does: its bundles give up what they cost; a realistic
        // crown's puffs only from the plants' budget, which `budgeted` holds)
        // (and never more triangles than the crown it stands for: as many of its least bundles given up as its blobs cost)
        const giveUp = M && masses ? Math.ceil((M.blobs.length * blobGeo.n) / Math.max(1, xt)) : 0;
        const kept0 = M ? [...M.clumps].sort((a, b) => a.r - b.r).slice(0, Math.max(1, M.clumps.length - giveUp)) : C0;
        const Q = budgeted({ ...W, clumps: kept0, sites: [] }, { clumpTris: xt, leanTris: xt, sprayTris: 0, woodTris: (W.wood.idx || []).length / 3 + (M ? M.blobs.length * blobGeo.n : 0), canLean: false, scale: budget });
        // (its crown's reach round its stem: its balls' or its bundles' farthest edge)
        const crownR = r4(Math.max(0.5, ...(M ? M.blobs : Q.clumps).map((b) => Math.hypot(b.p[0], b.p[1]) + (M ? b.s : b.s * 0.5))));
        // (a major ball drawn as a crown's lobe, MASS_BLOB.lobe: its variants, each ball one by its rank)
        // ('realistic': its clouds' puffs, PUFF: its variants, each puff one by its rank)
        const ballGeo = tips ? Array.from({ length: MASS_BLOB.lobe.variants }, (_, k) => packGeo(lobeTris(17 + k))) : R ? Array.from({ length: PUFF.variants }, (_, k) => packGeo(lobeTris(17 + k, { ...PUFF, ...(HB.puff || {}) }, PUFF.detail))) : null;
        const T = { ...template('tree', species, { ...W, clumps: Q.clumps, sites: [] }, species), crownR, budget: tips ? { ...Q.budget, tris: (W.wood.idx || []).length / 3 + M.blobs.length * ballGeo[0].n } : Q.budget,
          ...(M ? { blobs: packSites(M.blobs), nBlobs: M.blobs.length, blobGeo: ballGeo ?? [blobGeo] } : {}), ...(tips ? { leaves: false } : {}) };
        // ('realistic': its far card full, its mass baked under its leaves: REALISTIC.far)
        if (R) {
          T.far = REALISTIC.far;
          // (its lowest limb or leaf: the limbs' lowest start, its clouds' puffs' undersides, its bundles kept)
          const pl = (b) => b.p[2] - b.s * PUFF.bottom * (1 + PUFF.amp);
          T.clear = r4(Math.min(W.limbLow ?? Infinity, ...M.blobs.map(pl), ...Q.clumps.map((c) => c.p[2] - c.s * 0.5)));
          // (grown one way: its reach ahead and behind its stem, along +x)
          if (lean) { T.lean = true; T.reach = { front: r4(Math.max(0.5, ...M.blobs.map((b) => b.p[0] + b.s))), back: r4(Math.max(0.5, ...M.blobs.map((b) => b.s - b.p[0]))) }; }
        }
        // (far off the same wood as near: no limb drops and the trunk holds as the tree switches level)
        const TT = { ...T, cross: true, woodFar: T.wood,
          clumpGeo: Array.from({ length: VARIANTS }, (_, k) => packGeo(leafCross(species, { seed: 17 + k, core }).tris)), ...(core ? { core: true } : {}), ...(masses ? { masses: true } : {}) };
        CACHE.set(key, TT);
        if (R && W.skeleton) SKELETON.set(TT, { chains: W.skeleton, puffs: M.blobs.map((b) => ({ p: b.p, o: b.o, s: b.s })), puff: { ...PUFF, ...(HB.puff || {}) } });
      }
    }
  }
  // (the leaves it drops: its own outline, needles for a needled crown; channels/form-flora.js lays them round its foot)
  const T = CACHE.get(key); if (!T.litter) T.litter = needleHabit(species) ? 'needle' : leafOutlineOf(species);
  return CACHE.get(key);
}
function bambooTemplate(species, height, v) {
  const key = `bamboo:${species}:${height}:${v}`;
  if (!CACHE.has(key)) {
    const B = bambooForm(species, { seed: 1 + v, height });
    CACHE.set(key, { ...template('tree', `bamboo:${species}`, { ...B, bark: null }, B.leaf), wood: packWood(B.wood), woodFar: packWood(B.woodFar), culm: true, litter: 'lance', culmMean: B.culm.color.map((v) => r4(lin(v))) });
  }
  return CACHE.get(key);
}
// (`flock`: its stage's realistic crowns are flock, FLOCK: a habit with a `flock` row its mass as puffs, form/bush-form.js
// bushPuffs, drawn as a realistic crown's, its sponge at its own grain; none of its clumps kept)
function bushTemplate(kind, height, adorn, name, flock = false, budget = 1) {
  const FH = flock ? BUSH_HABITS[readBush(kind).form]?.flock ?? null : null;
  const key = `bush:${JSON.stringify(kind)}:${height}:${adorn}${FH ? ':flock' : ''}${budget > 1 ? `:x${budget}` : ''}`;
  if (!CACHE.has(key)) {
    const B0 = bushForm(kind, { seed: 1, height, adorn });
    // (within the plants' budget, FLORA_BUDGET)
    const Q = budgeted(B0, { clumpTris: leafClump(B0.leaf, { seed: 17 }).tris.length, leanTris: leafClump(B0.leaf, { seed: 17, lean: true }).tris.length,
      sprayTris: leafSpray(B0.leaf, { seed: 31 }).tris.length, woodTris: (B0.wood.idx || []).length / 3, scale: budget });
    const PF = FH ? bushPuffs(B0, FH) : [];
    const B = { ...B0, clumps: Q.clumps, sites: Q.sites };
    const extra = adorn ? { adorn: { kind: adorn, list: adorn === 'bloom' ? packBlooms(B.blooms) : packBerries(B.berries), geo: adorn === 'bloom' ? [packGeo(bushBlossom(B.look))] : Array.from({ length: ADORN.berries[1] - ADORN.berries[0] + 1 }, (_, k) => packGeo(bushBerries(B.look, ADORN.berries[0] + k, 1 + k))), lo: ADORN.berries[0] } } : {};
    // (its puffs as a realistic crown's: its sites, its lobes in their variants, its card full, its own leaf)
    const puffs = PF.length ? { blobs: packSites(PF), nBlobs: PF.length, blobGeo: Array.from({ length: PUFF.variants }, (_, k) => packGeo(lobeTris(17 + k, { ...PUFF, ...FH.puff }, FH.detail ?? PUFF.detail))), far: REALISTIC.far, flockLeaf: flockLeafOf(B0.leaf), flockGrain: FH.grain, clumps: packSites([]), nClumps: 0 } : {};
    // (its reach its clumps', as without its puffs: none of them kept, so its outline is the sponge's)
    CACHE.set(key, { ...template('bush', name, B, B.leaf, extra), budget: Q.budget, ...(Q.lean ? { clumpGeo: Array.from({ length: VARIANTS }, (_, k) => packGeo(leafClump(B.leaf, { seed: 17 + k, lean: true }).tris)) } : {}), ...puffs });
  }
  return CACHE.get(key);
}
const packBlooms = (L) => { const a = new Float32Array(L.length * 7); L.forEach((b, i) => a.set([...b.p, ...b.o, b.s], i * 7)); return b64(a); };
const packBerries = (L) => { const a = new Float32Array(L.length * 5); L.forEach((b, i) => a.set([...b.p, b.n, b.s], i * 5)); return b64(a); };

function barkOf(key) {
  const ck = `bark:${key}`;
  if (!CACHE.has(ck)) {
    const B = barkMaterial(key, { size: BARK_SIZE }), png = (rgb) => `data:image/png;base64,${encodePng(rgb, B.W, B.H).toString('base64')}`;
    let m = [0, 0, 0]; for (let i = 0; i < B.W * B.H; i++) for (let k = 0; k < 3; k++) m[k] += lin(B.baseColor[i * 3 + k]);
    CACHE.set(ck, { metres: B.metres, depth: B.depth, base: png(B.baseColor), normal: png(B.normal), orm: png(B.orm), height: png(B.height), mean: m.map((v) => r4(v / (B.W * B.H))) });
  }
  return CACHE.get(ck);
}

/** The species a tree grows as: its own where it names one (`species`, a town's street tree), else its kind's leaf
 *  form's, or (no kind) its cluster's among FLORA_DEFAULT. */
// (a kind may name its species, `species`: a realistic kind the leaf forms have no word for, REALISTIC_HABITS)
export const speciesFor = (t, K) => t.species ?? K?.species ?? (K ? FLORA_SPECIES[K.form] : FLORA_DEFAULT[Math.floor(hashN((t.cluster + 7) * 7919) * FLORA_DEFAULT.length)]);
/** Each tree's size as the form grows it (the plan floraRead draws by): its height and its crown's reach (m), in the
 *  plants' order, so a caller can hold a tree to its room before it is grown. */
export function treeSizes(plants) {
  if (!plants || plants.form === 'bamboo' || plants.form === 'blossom' || !plants.trees.length) return [];
  const kindAt = (t) => (t.kind >= 0 && plants.kinds ? readKind(plants.kinds[t.kind]) : null), at = new Map(plants.trees.map((t, i) => [t, i])), out = [];
  // (a scene that plants its own room, `apart: false`, reads a realistic tree raised to its headroom, as it will stand)
  for (const { t, T, h: h0 } of treePlan(plants, kindAt)) { const h = plants.crowns && plants.apart === false ? tallest(T, h0) : h0; out[at.get(t)] = { h, r: r4((T.crownR ?? T.radius) * (h / T.height)), ...(T.lean ? { back: r4(T.reach.back * (h / T.height)), front: r4(T.reach.front * (h / T.height)) } : {}) }; }
  return out;
}

// the trees' plan: each its species' template at the kind's middle height and its own height, in the order they are
// drawn (by species, each species' trees as placed)
function treePlan(plants, kindAt) {
  const groups = new Map(), plan = [];
  // (a tree its scene gives a way, `toward`, grows one way: its own group, its template REALISTIC.lean's)
  // (a YOUNG tree its scene plants, `young`: the plain crown, airy as a sapling's, though the scene's crowns are read
  // otherwise; never grown one way)
  const leans = (t) => plants.crowns === 'realistic' && Number.isFinite(t.toward) && !t.young;
  for (const t of plants.form === 'bamboo' ? [] : plants.trees) { const K = kindAt(t), sp = speciesFor(t, K), g = t.young && plants.crowns ? `${sp}\u0000young` : leans(t) ? `${sp}\u0000lean` : sp; if (!groups.has(g)) groups.set(g, []); groups.get(g).push([t, K]); }
  // (a crossed broadleaf TO SCALE: grown at its species' own heights, each tree where it ranks among the level's, so its
  // crown stands over a walker's head as a grown tree's does; any other at the level's own)
  const lv = plants.trees.map((t) => t.h), lo = Math.min(...lv), hi = Math.max(...lv);
  // (a scene that plants its own trees, `apart: false`, at its own heights: a geotown's street tree as it was planted)
  const own = plants.crowns && plants.apart === false;
  const scaled = (sp, h) => { const S = SPECIES[sp]; if (own || !S || S.kind !== 'tree' || needleHabit(sp) || !S.heights) return h; const k = hi > lo ? (h - lo) / (hi - lo) : 0.5; return r4((S.heights[0] + (S.heights[1] - S.heights[0]) * k) * FLORA_TALL); };
  for (const [g, list] of groups) {
    const [sp, way] = g.split('\u0000'), hOf = ([t, K]) => scaled(sp, t.h) * (K?.scale ?? 1);
    const hs = list.map(hOf).sort((a, b) => a - b), aim = Math.max(HEIGHT_STEP, Math.round(hs[Math.floor(hs.length / 2)] / HEIGHT_STEP) * HEIGHT_STEP);
    const T = treeTemplate(sp, aim, way === 'young' ? null : plants.crowns ?? null, way === 'lean', budgetOf(plants));
    for (const e of list) plan.push({ t: e[0], K: e[1], T, h: hOf(e) });
  }
  return plan;
}

/** THE REALISTIC PLAN of a stage's plants (era/isekai.js plantItems): each tree the realistic look keeps, its index in
 *  `plants.trees`, its template and its height, as the form render places it (its species, its height among the
 *  level's, trees apart, its headroom); the painted era draws the same trees from it. */
export function realisticPlan(plants) {
  if (!plants || plants.form === 'bamboo' || plants.form === 'blossom' || !plants.trees.length) return [];
  const P = { ...plants, crowns: 'realistic' }, kindAt = (t) => (t.kind >= 0 && plants.kinds ? readKind(plants.kinds[t.kind]) : null), at = new Map(plants.trees.map((t, i) => [t, i]));
  return apart(treePlan(P, kindAt)).map(({ t, T, h }) => ({ i: at.get(t), T, h }));
}
/** A placed tree's turn, as the form render turns it (by where it stands). */
export const treeYaw = (x, y) => 2 * Math.PI * hashN(Math.round(x * 100) * 7 + Math.round(y * 100) * 13);

/**
 * TREES APART (a stage's `crowns`): each tree reads on its own. Its crown's reach (its template's `crownR`, the farthest
 * of its balls' or its bundles' edges round its stem, × the tree's height over the template's) is kept clear of every
 * crown already kept, `gap` × the two reaches between their stems; the tallest kept first. One that would touch is
 * scaled down until it clears, to `least` of its height at the most, and else left out. A tree held for a view is held.
 */
export const APART = Object.freeze({ gap: 1.05, least: 0.75 });
// (a realistic tree's least height: its lowest limb or leaf at REALISTIC.headroom over its foot)
const tallest = (T, h) => (T.clear > 0 ? Math.max(h, (REALISTIC.headroom * T.height) / T.clear) : h);
function apart(plan) {
  const kept = [], out = [];
  plan = plan.map((e) => ({ ...e, h: tallest(e.T, e.h) }));
  const order = plan.map((e, i) => i).sort((a, b) => plan[b].h - plan[a].h || a - b), keep = new Set(), hOf = new Map();
  for (const i of order) {
    const e = plan[i], R0 = (e.T.crownR ?? e.T.radius) * (e.h / e.T.height), least = e.T.clear > 0 ? Math.max(APART.least, tallest(e.T, 0) / e.h) : APART.least;
    if (e.t.held) { keep.add(i); hOf.set(i, e.h); continue; }
    // (the largest share of its reach that clears every crown kept)
    let k = 1;
    for (const o of kept) { const d = Math.hypot(e.t.x - o.x, e.t.y - o.y), room = d / APART.gap - o.R; k = Math.min(k, room / Math.max(1e-6, R0)); }
    if (k < least - 1e-9) continue;
    keep.add(i); hOf.set(i, e.h * k); kept.push({ x: e.t.x, y: e.t.y, R: R0 * k });
  }
  plan.forEach((e, i) => { if (keep.has(i)) out.push({ ...e, h: hOf.get(i) }); });
  return out;
}

/** A RAISED VIEW (a camera whose eye stands `raised` m over what it looks at: an overlook) claims what it looks over: no
 *  crown rising over its eye within `reach` m ahead, in its cone (`spread` m across a metre ahead, past the crown's own
 *  reach). */
export const VIEW_CLEAR = Object.freeze({ raised: 5, reach: 25, spread: 0.6 });
/** The plants with the trees a raised view claims HELD (`held`: planned with the rest, so no other tree's height moves,
 *  and not drawn) and their trunks' ground given back to the grass (`clear`). The cameras: a payload's. */
export function viewHeld(plants, cameras = [], { kinds = null } = {}) {
  if (!plants || plants.form === 'blossom' || plants.form === 'bamboo' || !plants.trees.length) return plants;
  const views = cameras.map((c) => c.worldFraming).filter((w) => w && w.cameraPosition && w.lookAt && w.cameraPosition[2] - w.lookAt[2] >= VIEW_CLEAR.raised);
  if (!views.length) return plants;
  const kindAt = (t) => (t.kind >= 0 && kinds ? readKind(kinds[t.kind]) : null), held = new Set();
  for (const { t, T, h } of treePlan(plants, kindAt)) {
    const r = T.radius * (h / T.height), top = t.z + h;
    for (const { cameraPosition: e, lookAt: l } of views) {
      const d = [l[0] - e[0], l[1] - e[1]], dl = Math.hypot(d[0], d[1]) || 1, along = ((t.x - e[0]) * d[0] + (t.y - e[1]) * d[1]) / dl, across = Math.abs((t.x - e[0]) * d[1] - (t.y - e[1]) * d[0]) / dl;
      if (top > e[2] && along > -r && along < VIEW_CLEAR.reach && across < r + along * VIEW_CLEAR.spread) { held.add(t); break; }
    }
  }
  if (!held.size) return plants;
  const at = new Set([...held].map((t) => `${t.x},${t.y}`));
  return { ...plants, trees: plants.trees.map((t) => (held.has(t) ? { ...t, held: true } : t)), ...(plants.clear ? { clear: plants.clear.filter(([x, y]) => !at.has(`${x},${y}`)) } : {}) };
}

/** THE FALL: the colour each deciduous species turns (linear, the scale of a cube's solved foliage), and how a level's
 *  `autumn` (biocube `flora.autumn`, 0 to 1) turns its trees: each its own share of it (`spread`: the least and the most,
 *  × the autumn, by its dice), and some way toward the year's yellow (`yellow`, by another die, at most `toward`), so a
 *  wood in the fall is never one colour. A species not named here (a conifer, a palm, an evergreen) keeps its green. */
export const AUTUMN = Object.freeze({
  colours: Object.freeze({ maple: Object.freeze([0.62, 0.05, 0.01]), cherry: Object.freeze([0.64, 0.13, 0.02]), beech: Object.freeze([0.58, 0.22, 0.02]),
    oak: Object.freeze([0.46, 0.17, 0.02]), willow: Object.freeze([0.62, 0.5, 0.03]) }),
  yellow: Object.freeze([0.68, 0.5, 0.02]), toward: 0.55, spread: Object.freeze([0.35, 1.4]),
});
export function floraRead(plants, { kinds = null, bushKinds = null, colours, bases, autumn = 0 }) {
  if (!plants || plants.form === 'blossom') return null;
  if (!plants.trees.length && !plants.bushes.length && !plants.shrubs.length) return null;
  // the colours: the cube's foliage and bark (its floor darkened, as the land's wood class), a kind's pick its offer's
  // (the colours it reads: a cube's colour carries more, a `shade` hue among them)
  const C = Object.fromEntries(['foliage', 'grass', 'stone', 'floor', 'accent'].filter((k) => colours[k] !== undefined).map((k) => [k, hexRgb(colours[k])]));
  const offer = floraColours({ foliage: C.foliage, grass: C.grass, rock: C.stone, soil: C.floor, accent: C.accent ?? null });
  const solve = (rgb, ref, base) => [0, 1, 2].map((k) => r4((base[k] * lin(rgb[k])) / Math.max(1e-6, lin(ref[k]))));
  const leafBase = bases.foliage, barkBase = bases.floor.map((v) => v * 0.5);
  const leafOf = (K) => (K && K.leaf ? solve(offer.leaves[K.leaf - 1], C.foliage, leafBase) : leafBase);
  const barkTarget = (K) => (K && K.bark ? solve(offer.barks[K.bark - 1], C.floor, barkBase) : barkBase);
  // (a realistic crown as FLOCK, its stage's setting, its bushes too; none for a stage without realistic crowns or with
  // `flock: false`)
  const flock = plants.crowns === 'realistic' && plants.flock ? plants.flock : null;
  const out = [], templates = [], index = new Map(), barks = {};
  const use = (T) => { if (!index.has(T)) { index.set(T, templates.length); templates.push(T); if (T.bark) barks[T.bark] = barkOf(T.bark); } return index.get(T); };
  // (a bark's tint: half-way from its own colour to the target, so a species keeps its bark and the level its palette; a
  // culm, no bark, a green stem: its colour CULM_TO_LEAF of the way to the level's foliage, so it reads as this world's)
  const tint = (T, target) => { if (T.culm) { const m = T.culmMean; return [0, 1, 2].map((k) => r4(1 - CULM_TO_LEAF + (CULM_TO_LEAF * leafBase[k]) / Math.max(1e-4, m[k]))); } if (!T.bark) return [1, 1, 1]; const m = barks[T.bark].mean; return [0, 1, 2].map((k) => r4(0.5 + (0.5 * target[k]) / Math.max(1e-4, m[k]))); };
  // (a deciduous tree in the fall: its leaves its own way toward its species' colour, some way to the yellow)
  const turnOf = (T, p) => { const fall = autumn > 0 && T.kind === 'tree' && AUTUMN.colours[T.name]; if (!fall) return 0; const d = hashN(Math.round(p.x * 100) * 31 + Math.round(p.y * 100) * 17); return Math.min(1, autumn * (AUTUMN.spread[0] + (AUTUMN.spread[1] - AUTUMN.spread[0]) * d)); };
  const turned = (T, p, leaf) => {
    const fall = autumn > 0 && T.kind === 'tree' && AUTUMN.colours[T.name]; if (!fall) return leaf;
    const e = hashN(Math.round(p.x * 100) * 11 + Math.round(p.y * 100) * 43 + 5);
    const t = turnOf(T, p), y = AUTUMN.toward * e;
    return leaf.map((v, k) => r4(v + (fall[k] + (AUTUMN.yellow[k] - fall[k]) * y - v) * t));
  };
  // (a flock tree's shed in the fall: its own turn × FLOCK.shed, one a plant, for the page; none outside the fall)
  const bare = [];
  const push = (T, p, h, K, soft = false, yaw0 = null) => {
    const ti = use(T), yaw = yaw0 ?? treeYaw(p.x, p.y);
    out.push(p.x, p.y, p.z, r4(h / T.height), r4(yaw), ...turned(T, p, leafOf(K)), ...tint(T, barkTarget(K)), ti, typeof soft === 'number' ? soft : soft ? 1 : 0);
    if (flock && autumn > 0) bare.push(T.far && T.nBlobs > 0 ? r4(FLOCK.shed * turnOf(T, p)) : 0);
  };
  // the trees: each kind's species at the kind's middle height (a level's heights to the nearest HEIGHT_STEP)
  const kindAt = (t) => (t.kind >= 0 && kinds ? readKind(kinds[t.kind]) : null);
  // a bamboo card's culms: each one of the species' templates (its variant), at the clump's middle height, turned to lean
  // out of its clump's middle as a clump's culms do
  if (plants.form === 'bamboo') {
    const hs = plants.trees.map((t) => t.h).sort((a, b) => a - b), aim = Math.max(HEIGHT_STEP, Math.round(hs[Math.floor(hs.length / 2)] / HEIGHT_STEP) * HEIGHT_STEP);
    const mid = new Map(); for (const t of plants.trees) { const m = mid.get(t.cluster) ?? [0, 0, 0]; m[0] += t.x; m[1] += t.y; m[2]++; mid.set(t.cluster, m); }
    for (const t of plants.trees) {
      const m = mid.get(t.cluster), dx = t.x - m[0] / m[2], dy = t.y - m[1] / m[2], v = (t.v ?? 0) % BAMBOO_VARIANTS;
      push(bambooTemplate(FLORA_BAMBOO, aim, v), t, t.h, null, false, Math.hypot(dx, dy) > 0.05 ? r4(Math.atan2(dy, dx)) : null);
    }
  }
  const bySpecies = new Map();
  // (a crown a stage's `crowns` reads stands APART: each tree reads on its own, its crown never joining a neighbour's)
  // (a street's or a yard's, `apart: false`: each where it was planted, its scene having found it room; a realistic one
  // still raised to its headroom)
  const P0 = treePlan(plants, kindAt), P1 = plants.crowns ? (plants.apart === false ? P0.map((e) => ({ ...e, h: tallest(e.T, e.h) })) : apart(P0)) : P0;
  for (const { t, K, T, h } of P1) { if (!T.lean) bySpecies.set(T.name, T); if (!t.held) push(T, t, h, K, false, T.lean ? t.toward : null); }
  // the SKIRT's trees (era/isekai.js plantItems `skirt`), the stage's far clumps grown as the level's own: each its kind's
  // species, the template its trees near the trail grow from (else the species' own middle height), as wide as the
  // painted crown it stands for; past the walk, so no litter and never brushed (SKIRT_FLAG). No bubble of foliage left
  if (plants.form !== 'bamboo') for (const s of plants.skirt ?? []) {
    const K = kindAt(s), sp = speciesFor(s, K), S = SPECIES[sp];
    const T = bySpecies.get(sp) ?? treeTemplate(sp, Math.max(HEIGHT_STEP, Math.round(((S?.heights ? (S.heights[0] + S.heights[1]) / 2 : 9) * FLORA_TALL) / HEIGHT_STEP) * HEIGHT_STEP), plants.crowns ?? null, false, budgetOf(plants));
    bySpecies.set(sp, T);
    push(T, s, r4(tallest(T, (s.r * T.height) / T.radius)), K, SKIRT_FLAG);
  }
  // the bushes: each thicket kind its habit at its middle height; the shrubs the dome, in their season
  for (const b of plants.bushes) {
    const K = readBush(bushKinds[b.kind]), aim = Math.round(((K.height[0] + K.height[1]) / 2) * 10) / 10;
    // (a bush its scene turns, `yaw`: a hedge's segment along its line; any other turned by where it stands)
    push(bushTemplate(bushKinds[b.kind], aim, null, `bush:${K.form}`, !!flock, budgetOf(plants)), b, b.h, K, !!b.soft, Number.isFinite(b.yaw) ? b.yaw : null);
  }
  for (const s of plants.shrubs) {
    const adorn = s.state === 'bloom' || s.state === 'fruit' ? s.state : null;
    push(bushTemplate(SHRUB_HABIT, 1.2, adorn, `shrub:${SHRUB_HABIT}`, !!flock, budgetOf(plants)), s, s.h, null, !!s.soft);
  }
  // (each flock template its leaf, a tree's its species', a bush's its habit's; the page the setting)
  const T = flock ? templates.map((t) => { if (!(t.far && t.nBlobs > 0)) return t; const { flockLeaf: own, flockGrain: grain, ...rest } = t; return { ...rest, flock: { leaf: flock.leaves ? (own !== undefined ? own : flockLeaf(t.name)) : null, ...(grain !== undefined ? { grain } : {}) } }; }) : templates;
  return { templates: T, barks: Object.fromEntries(Object.entries(barks).map(([k, v]) => [k, v])), trees: b64(Float32Array.from(out)), n: out.length / FLORA_STRIDE, lod: FLORA_LOD, leafRef: LEAF_REF.map(r4), ...(autumn > 0 ? { autumn } : {}), ...(flock && T.some((t) => t.flock) ? { flock, ...(bare.some((v) => v > 0) ? { bare: b64(Float32Array.from(bare)) } : {}) } : {}) };
}

/**
 * The fall's LEAF PILES (era/leaf-piles.js) packed beside the trees for the page (channels/form-flora.js): each pile
 * matched to the tree whose leaves it holds (its foot where that tree's stands), and kept only for a tree that turns
 * in the fall and lays its litter (a needled or a far tree none). Its faces welded into one surface a pile, so the page
 * shades it smooth. → { n, verts (Float32 b64: x, y, z, the tree's index, its crease 0…1), idx (Float32 b64: three a
 * triangle) } | null
 */
export function leafPilesRead(flora, piles) {
  if (!flora || !piles?.length) return null;
  const buf = Buffer.from(flora.trees, 'base64'), P = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4), S = FLORA_STRIDE;
  const treeAt = (x, y) => {
    for (let i = 0; i < flora.n; i++) {
      const b = i * S, T = flora.templates[P[b + 11]];
      if (Math.abs(P[b] - x) < 0.01 && Math.abs(P[b + 1] - y) < 0.01) return T.kind === 'tree' && T.litter && T.litter !== 'needle' && AUTUMN.colours[T.name] && P[b + 12] < SKIRT_FLAG ? i : -1;
    }
    return -1;
  };
  const verts = [], idx = [];
  let n = 0;
  for (const p of piles) {
    const ti = treeAt(p.tree[0], p.tree[1]);
    if (ti < 0) continue;
    const at = new Map(), vi = (c) => { const k = `${c[0]},${c[1]}`; if (!at.has(k)) { at.set(k, verts.length / 5); verts.push(c[0], c[1], c[2], ti, c[3] ?? 0); } return at.get(k); };
    for (const f of p.faces) { const q = f.map(vi); for (let k = 1; k + 1 < q.length; k++) idx.push(q[0], q[k], q[k + 1]); }
    n++;
  }
  return n ? { n, verts: b64(Float32Array.from(verts)), idx: b64(Float32Array.from(idx)) } : null;
}
