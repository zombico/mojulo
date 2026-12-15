/**
 * THE UPDATE LAW's pin (principles.js): an outfit build regenerates on every read of the hero, so what it expands to and
 * what the garment kernel builds from that are a compatibility promise over minted rows. Two hashes per case, at
 * OUTFIT_LAWS_VERSION:
 *   laws    the expansion (expandOutfit: the pieces, paint, rows, kit, tones and trace), on the structured body's parts
 *   rings   the garment parts the kernel builds from it on the anime female (body-garment.js: every copy, skirt and panel)
 * One case per distinct procedure, chosen from the seeded cards in code (trousers worn out, trousers tucked, a dress, an
 * outer layer, drape panels), never the whole catalog. A moved hash is either a change that says an outfit's emission
 * changes AND bumps OUTFIT_LAWS_VERSION (the old version's choices kept for rows stamped with it, its pins kept beside
 * the new), or a body change, which re-pins here alongside its own pins.
 */
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import { OUTFIT_LAWS_VERSION } from './principles.js';
import { SEEDED_OUTFITS } from './styles.js';
import { expandOutfit } from './expand.js';
import { heroRecord, expandLayeredManifest } from '../../mcp/tools/layered.js';

// (rings re-pinned for the hero laws 2, a body change: the hero minted now lifts its neck's root, hero-form.js
// SHOULDER_LINE, and the garments that reach the shoulders follow it; the expansions, the laws hashes, unchanged; and
// again for the hero laws 3, hero-form.js LEG_SET, the leg turned back about the ankle: every garment on the legs or
// the seat follows the hip's joint; and laws and rings rewritten in place for the waistband (1029, unreleased, at the
// operator's word: outfit law 2, a waistband has no ease, body-garment.js `waistband` on the trousers' seat; the dress
// has no seat and keeps its bytes); and the rings again for the game body's construction (1029, unreleased): a sleeve
// that starts on the arm's first ring takes its cap out past the skin's at the shoulder (authored-jacket.js sleeveSeams:
// every case with a sleeve but the trousers worn out), the outer layer fitted onto what it is worn over (fitJacket), and
// the shirt's collar stood on its neckline (standCollar: the tucked shirt's); the laws unchanged; and the tucked shirt's
// laws and rings rewritten in place (1029, unreleased, at the operator's word: "restructure shirt collars") for the
// collar as one construction, its kind and its front carried on its stand and its fall made over it (outfit/collar.js,
// polygonizer/shirt-collar.js: `collar: true` a shirt collar, closed); and the tucked case's laws and rings
// rewritten in place (1029, unreleased, at the operator's word: "are the chest fits too wide … the corrected method"):
// a collared woven shirt worn outermost is fitted as a jacket is (the expander's `tailoring.shirt`, authored-jacket.js
// fitShirt); and the rings again for the hero laws 20, the anime form's rounded body: a garment over it eases out by
// the rounding, outfit-plan.js ROUND_EASE, so every case's pieces but the out-shirt's move a few millimetres off the skin;
// and the rings again for the hero laws 22, the anime frame (hero-form.js ANIME_FRAME): the wrist deeper through the
// hand, the shoe's heel and the shoulder's cone under the torso's skin move the anime female's rings the garments follow,
// the laws as they were
const PINS = {
  1: {
    'out': { laws: 'c3f82aeccde0da38', rings: '60bedc5fd6405b56' },
    'tucked': { laws: '073a4630d0cf5381', rings: '4441eb37826397f3' },
    'dress': { laws: 'bb1fe989040c0422', rings: '6ddf4d3aa9afd248' },
    'outer': { laws: '127769bbfdd8e767', rings: '8f4d4ce6c555f2f5' },
    'panels': { laws: 'd114d51d72f13d3b', rings: 'b1b985a1eea41afa' },
  },
  // (1114: outfit laws 2 moves only the designed pieces, outfit-plan.js: a bodice that lies smooth above the waist's band
  // and the mantle a shoulder cape; the cut's garment rings, what `rings` hashes, are version 1's byte for byte, and the
  // expansion moves only by the laws number its trace carries, `laws: 2`; and the laws re-pinned (2026-11-14, unreleased:
  // outfit laws 2 are this branch's own) for the shoulder under cloth: every piece on the trunk names its `shoulder`,
  // sleeved or sleeveless (body-garment.js layShoulders), which the kernel reads only on a body with shoulder forms, the
  // tiered body's; the anime female's rings here have none and are unchanged)
  2: {
    'out': { laws: '842fd0e78974805a', rings: '60bedc5fd6405b56' },
    'tucked': { laws: '572731e24f224cfa', rings: '4441eb37826397f3' },
    'dress': { laws: '6e0cc6d1bd3cc202', rings: '6ddf4d3aa9afd248' },
    'outer': { laws: '3299d678ad816abd', rings: '8f4d4ce6c555f2f5' },
    'panels': { laws: '25431240e03093d5', rings: 'b1b985a1eea41afa' },
  },
  // (2026-11-30: outfit laws 3 take the waist in under cloth hung from it, body-garment.js `waistEase`: the skirt, the
  // coat's skirt and the drape panels start on what they are worn over and widen to their ease by the hips, so the
  // dress, the outer layer and the panels move their rings; the trousers' cases keep version 2's rings byte for byte,
  // and every expansion moves by its trace's `laws: 3` and the new field)
  3: {
    'out': { laws: '84913a7127193c67', rings: '60bedc5fd6405b56' },
    'tucked': { laws: 'a01a67e42f6153b8', rings: '4441eb37826397f3' },
    'dress': { laws: '43aec0b1892356df', rings: '0aadf137092351e3' },
    'outer': { laws: 'e2904762d48afc71', rings: 'd44c81eabf2e76a1' },
    'panels': { laws: 'ddbf046b2de90e08', rings: 'c5d15f154dfb1b67' },
  },
  // (2026-12-01: outfit laws 4 hang cloth from the body, not from a tail, body-garment.js legHull `hangFrom`: every
  // expansion moves by its trace's `laws: 4` and the new field on its skirts and panels; no seeded card hangs cloth over a
  // tail, so every case keeps version 3's rings byte for byte; the tail law's own test is below)
  4: {
    'out': { laws: 'fb6c47041ba42952', rings: '60bedc5fd6405b56' },
    'tucked': { laws: 'c4ecc32503ad6fa6', rings: '4441eb37826397f3' },
    'dress': { laws: '642a58cc0c5c0d5d', rings: '0aadf137092351e3' },
    'outer': { laws: 'aa9c4d3464fb33a0', rings: 'd44c81eabf2e76a1' },
    'panels': { laws: '7da150cfc20e3aea', rings: 'c5d15f154dfb1b67' },
  },
  5: {
    'out': { laws: '99e831e0e57b239d', rings: '60bedc5fd6405b56' },
    'tucked': { laws: '16047a527932034f', rings: '4441eb37826397f3' },
    'dress': { laws: '4a32f666dd6ea391', rings: '0aadf137092351e3' },
    'outer': { laws: 'c6e4bf7e4dee5948', rings: 'd44c81eabf2e76a1' },
    'panels': { laws: '6e415ca4ce0d6674', rings: 'c5d15f154dfb1b67' },
  },
  6: {
    'out': { laws: '03a7a256a687b4a9', rings: '60bedc5fd6405b56' },
    'tucked': { laws: '60ae01ad887b6ee9', rings: '4441eb37826397f3' },
    'dress': { laws: '90334c3a5153fbb2', rings: '0aadf137092351e3' },
    'outer': { laws: '43370f67e712a670', rings: 'd44c81eabf2e76a1' },
    'panels': { laws: 'ac6f50186e71bf21', rings: 'c5d15f154dfb1b67' },
  },
  7: {
    'out': { laws: '476ca8f51932d3ff', rings: '60bedc5fd6405b56' },
    'tucked': { laws: '9813e9105aa7f5a6', rings: '4441eb37826397f3' },
    'dress': { laws: '28b367dcef8cf433', rings: '0aadf137092351e3' },
    'outer': { laws: 'e83cb43b81b2d374', rings: 'd44c81eabf2e76a1' },
    'panels': { laws: '2729e901b934f016', rings: 'c5d15f154dfb1b67' },
  },
  8: {
    'out': { laws: '32083eb39372a090', rings: '60bedc5fd6405b56' },
    'tucked': { laws: '9e3606b3df86639f', rings: '4441eb37826397f3' },
    'dress': { laws: 'fab07a388feda3e7', rings: '0aadf137092351e3' },
    'outer': { laws: '1915e0168d535629', rings: 'd44c81eabf2e76a1' },
    'panels': { laws: 'b3e73b0bf534aff5', rings: 'c5d15f154dfb1b67' },
  },
  9: {
    'out': { laws: '4cb8c64054c42498', rings: '60bedc5fd6405b56' },
    'tucked': { laws: 'e9dffb771b2c09c8', rings: '4441eb37826397f3' },
    'dress': { laws: 'df58735baef8773e', rings: '0aadf137092351e3' },
    'outer': { laws: '0adcf06562651b5d', rings: 'd44c81eabf2e76a1' },
    'panels': { laws: '4eabf64e9807c21e', rings: 'c5d15f154dfb1b67' },
  },
  10: {
    'out': { laws: '0871c88536cc9c0c', rings: '60bedc5fd6405b56' },
    'tucked': { laws: '32ae2e637ae0813e', rings: '4441eb37826397f3' },
    'dress': { laws: 'd0c89a34e5afeefb', rings: '0aadf137092351e3' },
    'outer': { laws: 'ac9a78d837c19d5c', rings: 'd44c81eabf2e76a1' },
    'panels': { laws: '39999c3c36c1c517', rings: 'c5d15f154dfb1b67' },
  },
  11: {
    'out': { laws: '9e85d5e893bd9f4a', rings: '60bedc5fd6405b56' },
    'tucked': { laws: 'a682f4ddc1e219d6', rings: '4441eb37826397f3' },
    'dress': { laws: 'dc7b87e9f52db10c', rings: '0aadf137092351e3' },
    'outer': { laws: 'c4acd0093373ecba', rings: 'd44c81eabf2e76a1' },
    'panels': { laws: 'a0f6d6f699c4ef79', rings: 'c5d15f154dfb1b67' },
  },
  12: {
    'out': { laws: '06b52df970130349', rings: '60bedc5fd6405b56' },
    'tucked': { laws: '9dff5ab16a1300d1', rings: '4441eb37826397f3' },
    'dress': { laws: '60aa59bbcf58da2a', rings: '0aadf137092351e3' },
    'outer': { laws: '52d150a7ac610046', rings: 'd44c81eabf2e76a1' },
    'panels': { laws: '9af6084f9dafc4bd', rings: 'c5d15f154dfb1b67' },
  },
  19: {
    'out': { laws: 'ad6d54d951e98915', rings: '60bedc5fd6405b56' },
    'tucked': { laws: '3b34b980947617d7', rings: '4441eb37826397f3' },
    'dress': { laws: '2c5293fffd70136b', rings: '0aadf137092351e3' },
    'outer': { laws: '797aef377cdef789', rings: 'd44c81eabf2e76a1' },
    'panels': { laws: 'ae40249f196b8f0c', rings: 'c5d15f154dfb1b67' },
  },
  20: {
    'out': { laws: '5d97f06dda0652c9', rings: '60bedc5fd6405b56' },
    'tucked': { laws: '726a07aeaed0b7b2', rings: '4441eb37826397f3' },
    'dress': { laws: '04ccb001a68721be', rings: '0aadf137092351e3' },
    'outer': { laws: '23c3a0319863d5d6', rings: 'd44c81eabf2e76a1' },
    'panels': { laws: 'de81f6216f758327', rings: 'c5d15f154dfb1b67' },
  },
};

const L = (id) => SEEDED_OUTFITS[id].language;
const PROCEDURES = {
  out: (id) => L(id).bottom && L(id).bottom.kind !== 'skirt' && !L(id).tuck && !L(id).outer && !L(id).panels,
  tucked: (id) => L(id).bottom && L(id).bottom.kind !== 'skirt' && L(id).tuck && !L(id).outer && !L(id).panels,
  dress: (id) => !!L(id).dress,
  outer: (id) => !!L(id).outer,
  panels: (id) => !!L(id).panels?.length && !L(id).outer,
};
const hash = (o) => createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 16);
const HAVE = new Set(['torso', 'pectoral', 'bust', 'navel', 'pelvis', 'thigh', 'shank', 'foot', 'toes', 'upperArm', 'foreArm', 'neck', 'hand']);

describe('outfit laws: the update law pin', () => {
  it(`version ${OUTFIT_LAWS_VERSION} carries a pin for every procedure`, () => {
    expect(Object.keys(PINS[OUTFIT_LAWS_VERSION] || {}).sort()).toEqual(Object.keys(PROCEDURES).sort());
  });
  // (the current version, and versions 4, 3, 2 and 1 for the rows stamped with them: their pins kept, their bytes held)
  for (const version of [...new Set([OUTFIT_LAWS_VERSION, 19, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1])]) for (const [name, test] of Object.entries(PROCEDURES)) {
    it(`${name}: the laws and the rings are as pinned (laws ${version})`, { timeout: 60000 }, () => {
      const style = Object.keys(SEEDED_OUTFITS).find(test); expect(style, `a seeded card for '${name}'`).toBeTruthy();
      const build = { type: 'outfit', style, ...(version === OUTFIT_LAWS_VERSION ? {} : { laws: version }) };
      const laws = hash(expandOutfit(build, { have: HAVE, scale: 1 }));
      const parts = expandLayeredManifest({ kind: 'layered', title: 't', hero: heroRecord({ cast: 'female', head: 'anime', outfit: build }) }).recipe.parts;
      const rings = hash(Object.keys(parts).filter((n) => parts[n].garment).sort().map((n) => [n, parts[n]]));
      if (process.env.REPIN) console.log('PIN', version, name, laws, rings);
      expect({ laws, rings }, `${name} (${style})`).toEqual(PINS[version][name]);
    });
  }
});

describe('outfit laws 4: cloth hangs from the body, not from a tail', () => {
  // (the smallest case: an apron, a front panel to the knee, over an open vest's tail on the hip)
  const language = { top: { family: 'woven', sleeve: 'elbow', hem: 'hip' }, bottom: { family: 'woven', kind: 'trousers', leg: 'long' },
    outer: { family: 'woven', sleeve: 'none', hem: 'hip', open: true }, panels: [{ at: 'front', length: 'knee', width: 0.75 }], feet: 'boots' };
  const apron = (laws) => { const parts = expandLayeredManifest({ kind: 'layered', title: 't', hero: heroRecord({ cast: 'female', head: 'anime', outfit: { type: 'outfit', style: 'adventurer', language, laws } }) }).recipe.parts;
    const P = Object.keys(parts).find((n) => /^panel0.*_panel$/.test(n));
    // (how far its hem stands off the axis, front of the body: the furthest point of its last ring)
    const st = parts[P].stations, last = st[st.length - 1];
    return { name: P, reach: Math.max(...Object.values(last.points).map((q) => Math.hypot(q[0], q[1]))) };
  };
  it('an apron over an open vest falls nearer the legs than version 3 held it, off the vest\'s flared hem', { timeout: 60000 }, () => {
    const v3 = apron(3), v4 = apron(4);
    expect(v4.name).toBe(v3.name);
    expect(v4.reach).toBeLessThan(v3.reach - 0.02);
  });
});

