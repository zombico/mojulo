/**
 * The form render's land page (scene/channels/form-land.js): the ground's own parallax kinds. Pebbles, cracked earth and
 * fractured plates, each drawn from its card in GROUND_PARALLAX, marched only near and faded by its cells' size on the
 * screen; a pebble a stone's colour.
 */
import { describe, expect, it } from 'vitest';

import { inflateSync } from 'node:zlib';
import { formLandScript, GROUND_PARALLAX, STONE_LADDER, STONE_STILL, FAR_LAND, packLand, LAND_PACK } from './form-land.js';
import { FAR_GROUPS } from '../../form/land-read.js';

const land = { light: { sun: [1, 1, 1], ambient: [0.2, 0.2, 0.2] } };

describe('the ground\'s parallax kinds', () => {
  it('draws each kind from its card, marched only within its reach, finer kinds smaller', () => {
    const page = formLandScript(land), P = GROUND_PARALLAX;
    for (const k of ['pebbles', 'cracks', 'plates']) {
      expect(page).toContain(P[k].cell.toFixed(3));
      expect(page).toContain(P[k].depth.toFixed(3));
    }
    expect(P.pebbles.cell).toBeLessThan(P.cracks.cell);
    expect(P.cracks.cell).toBeLessThan(P.plates.cell);
    expect(page).toContain(`camD < ${P.near.toFixed(1)}`);
    // (the bare soil's dry and damp field, the trail's stretches, and a pebble a stone's own colour)
    expect(page).toContain(`/ ${P.dry.toFixed(1)}`);
    expect(page).toContain(`/ ${P.stretch.toFixed(1)}`);
    expect(page).toContain('uStoneBase * tone');
  });

  it('draws a trail\'s rubble as its pebbles only where its dress says so, in clusters over its share', () => {
    expect(formLandScript(land)).not.toContain('roadP');
    const page = formLandScript({ ...land, dress: { pebbles: 0.35 } });
    expect(page).toContain('+ roadP');
    expect(page).toContain('smoothstep( 0.590, 0.710,');
  });

  it('a still field lays its biggest stones once and never swaps them as the eye moves; any other the ladder, as it was', () => {
    const ladder = formLandScript(land), still = formLandScript(land, null, { still: true });
    expect(ladder).toContain('ladder(pov, CO.eye, CO.reach, CO.px)');
    expect(ladder).not.toContain('const KEEP = new Uint8Array(D.stones.n)');
    expect(still).not.toContain('ladder(pov, CO.eye, CO.reach, CO.px)');
    expect(still).toContain(`k < Math.min(ord.length, ${STONE_STILL.most})`);
    expect(still).toContain('window.__formStones');
    // (a still field's big stones are their block, never the chipped shape: a few dozen facets each, where the ladder's
    // page keeps its chipped stones as it was)
    expect(still).toContain("!pov ? (big ? 'block' : 'pebble')");
    expect(ladder).toContain("!pov ? (big ? 'chipped' : 'pebble')");
    // (and no ground to a ray: a probe of a still field's ground never tests its stones one by one)
    expect(still).toContain('im.receiveShadow = true; im.raycast = function () {}; scene.add(im)');
    expect(ladder).toContain('im.receiveShadow = true; scene.add(im)');
  });

  it('samples the natural layers stochastically only where the land asks (a cube\'s outside.tiling): absent, as it was', () => {
    const grid = formLandScript(land), stoch = formLandScript({ ...land, tiling: 'stochastic' });
    expect(grid).not.toContain('STOCHASTIC TILING');
    expect(stoch).toContain('STOCHASTIC TILING');
    expect(stoch).toContain('textureGrad( tBase, aA, gxS, gyS )');
    expect(stoch.length).toBeGreaterThan(grid.length);
  });

  it('a lean ground marches no height and lays its kinds on the trail alone; a full one as it was', () => {
    const full = formLandScript(land), lean = formLandScript({ ...land, parallax: false });
    expect(full).not.toContain('false && ');
    expect((lean.match(/if \( false && /g) || []).length).toBe(5);
    expect(lean).toContain('bare = 0.0; fines = 0.0;');
    expect(lean).toContain('float wK2 = 0.0,');
  });

  it('a lean ground that keeps its cliffs (parallax \'cliffs\') cuts their relief coarser; any other land the full cut', () => {
    expect(formLandScript(land)).toContain(', NS = 6;');
    expect(formLandScript({ ...land, parallax: false, reliefCut: 3 })).toContain(', NS = 3;');
    expect(formLandScript({ ...land, reliefCut: 9 })).toContain(', NS = 6;');   // (out of its range: the full cut)
    // (and the rock's own march kept: one condition of the lean ground's five lifted)
    const rock = formLandScript({ ...land, parallax: false, reliefCut: 3, rockParallax: true });
    expect((rock.match(/if \( false && /g) || []).length).toBe(4);
    expect(rock).not.toContain('float wK2 = 0.0,');                       // (its plates over the rock, as a full ground's)
    expect(rock).toContain('bare = 0.0; fines = 0.0;');                  // (the open ground's kinds still the trail's alone)
  });

  it('draws the tall grass\'s stand only on a land that has it', () => {
    expect(formLandScript(land)).not.toContain("T.kind === 'stand'");
    expect(formLandScript({ ...land, grass: { stand: { scale: 2 } } })).toContain("T.kind === 'stand'");
  });

  it('carries the view cone before its grass, the reach fixed only when the world fixes it', () => {
    const page = formLandScript(land), cone = page.indexOf('window.__mojCone = K;');
    expect(cone).toBeGreaterThan(-1);
    expect(cone).toBeLessThan(page.indexOf('const CONE = window.__mojCone'));
    expect(page).toContain('let fixed = null;');
    expect(formLandScript({ ...land, cone: { reach: 40 } })).toContain('let fixed = 40;');
  });

  it('draws the stones on a ladder by the screen\'s rule: chipped inside the reach, the block past it, none under a pixel', () => {
    const page = formLandScript({ ...land, stones: { n: 1, shapes: 1, px: '', base: [0.5, 0.5, 0.5], forms: { near: [], far: [] } }, layers: { tile: [1], mean: [[0.5, 0.5, 0.5]] } });
    expect(STONE_LADDER.px).toBeLessThanOrEqual(1);
    expect(page).toContain("big && d < reach ? 'chipped' : (2 * r) / (pxm * Math.max(d, 0.1)) < SL.px ? null : big ? 'block' : 'pebble'");
    // (the aerial camera as it was: chipped if it casts, the block if not)
    expect(page).toContain("!pov ? (big ? 'chipped' : 'pebble')");
  });

  it('draws the stage\'s far ring as its far land: facets in the land\'s colours, under more of the sky\'s air the farther', () => {
    const page = formLandScript(land);
    expect(FAR_GROUPS.has('isekai:ridge')).toBe(true);
    expect(page).toContain("if (R.key === 'far') { farLand(R); continue; }");
    expect(page).toContain('flatShading: true');
    expect(FAR_LAND.air[0]).toBeLessThan(FAR_LAND.air[1]);
    expect(FAR_LAND.rise[0]).toBeLessThan(FAR_LAND.rise[1]);
    // (what the read could not class otherwise, a town's own buildings, stays painted)
    expect(page).toContain("if ((water && D.depth) || R.key === 'unread') continue;");
  });

  it('reads what stands only once what it draws in its place is hidden: a painted crown is never a structure\'s card', () => {
    const page = formLandScript(land), stands = page.indexOf('--- the far structures');
    expect(stands).toBeGreaterThan(page.indexOf('for (const g of D.hides) if (meshes[g]) meshes[g].visible = false;'));
    expect(stands).toBeGreaterThan(page.indexOf('const U = new Set(D.far)'));
  });

  it('draws no sky over a land that has none (a cavern): the reflections in the rock\'s dark, no gen-7 sky', () => {
    const page = formLandScript({ light: { sun: [1, 1, 1], ambient: [0.2, 0.2, 0.2] }, sky: null });
    expect(page).toContain('const SK = D.sky || { zenith: [10, 11, 13], horizon: [10, 11, 13] };');
    expect(page).toContain('if (D.sky) {');
    expect(page.indexOf('if (D.sky) {')).toBeLessThan(page.indexOf('the light that lights the land, seen'));
  });

  it('reads the same page twice', () => {
    expect(formLandScript(land)).toBe(formLandScript(land));
  });
});

// A FAR LAND'S OWN HAZE (a glyph map's far range, worlds/world-scene.js MAP_HAZE): the page's fog thinned over it and less
// of the sky's air; absent, not a byte of it
describe('a far land\'s own haze', () => {
  it('thins the fog and the air over the far land only when the land read asks', () => {
    const plain = formLandScript(land), hazed = formLandScript({ ...land, haze: { fog: 0.3, air: [0.08, 0.42] } });
    expect(plain).not.toContain('0.300 * fogDensity');
    expect(plain).toContain(JSON.stringify(FAR_LAND));
    expect(hazed).toContain('0.300 * fogDensity * fogDensity');
    expect(hazed).toContain(JSON.stringify({ ...FAR_LAND, air: [0.08, 0.42] }));
  });
});

// A LAND READ WITHOUT FAR STRUCTURES (a metro's, worlds/world-scene.js: its buildings keep their own tiers): no card baked;
// absent, the channel as it was
describe('a land read that asks for no far structures', () => {
  it('leaves the far structures out only when the land read says so', () => {
    expect(formLandScript(land)).toContain('the far structures: what stands');
    expect(formLandScript({ ...land, structures: false })).not.toContain('the far structures: what stands');
  });
});


// RAIN ON THE LAND (`form.rain`, era/wetness.js): a film of no thickness over all of it, the sky held in it; a land
// that is not rained on has none of it
describe('a land it rains on', () => {
  it('wears the film and holds the sky only when it rains, heavier in a downpour', () => {
    const dry = formLandScript(land), rain = formLandScript({ ...land, rain: 1 }), pour = formLandScript({ ...land, rain: 2 });
    expect(dry).not.toContain('RAIN on the land');
    expect(dry).not.toContain('m.envMap = skyEnv; m.envMapIntensity = 0.6');
    for (const page of [rain, pour]) { expect(page).toContain('RAIN on the land'); expect(page).toContain('m.envMap = skyEnv; m.envMapIntensity = 0.6'); }
    expect(rain).toContain('float rw = 0.8 *');
    expect(pour).toContain('float rw = 1.0 *');
  });
});

describe('the land packed for its page', () => {
  // (a city's grass map: half-metre cells over a metro, mostly the same few bytes)
  const big = Buffer.alloc(LAND_PACK.from, 0); big.fill(255, 1000, 4000);
  const read = { ...land, pos: Buffer.alloc(64).toString('base64'), grass: { cell: 0.5, size: [2, 2], px: big.toString('base64') } };
  it('a large array rides deflated, the same bytes inflated; a small one as it was; the payload held is untouched', () => {
    const P = packLand(read);
    expect(P.packed).toBe(1);
    expect(P.grass.px.startsWith('z:')).toBe(true);
    expect(P.grass.px.length).toBeLessThan(read.grass.px.length / 20);
    expect(inflateSync(Buffer.from(P.grass.px.slice(2), 'base64')).equals(big)).toBe(true);
    expect(P.pos).toBe(read.pos);
    expect(read.grass.px.startsWith('z:')).toBe(false);
    expect(packLand(land)).toBe(land);
  });
  it('the page inflates what was packed before it reads it, and carries nothing for a land that was not', () => {
    expect(formLandScript(read)).toContain("DecompressionStream('deflate')");
    expect(formLandScript(land)).not.toContain('DecompressionStream');
  });
});
