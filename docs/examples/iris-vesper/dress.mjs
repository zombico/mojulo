// From control run node ../docs/examples/iris-vesper/dress.mjs /path/to/output
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { vesperWave } from './wave.mjs';
import { registerMojuloLoader } from '../../../control/scripts/register-loader.mjs';

await registerMojuloLoader();
const { stampHero } = await import('@/lib/graph/polygonizer/motion-stamp.js');
const { heroRecord, expandLayeredManifest, validateHeroSpec } = await import('@/lib/mcp/tools/layered.js');
const { resolveWorldScene } = await import('@/lib/graph/worlds/world-scene.js');
const { emitThreeWorld } = await import('@/lib/graph/scene/scene-three.js');
const { compileLayered, auditLayered } = await import('@/lib/graph/polygonizer/station-loft.js');

const { ANIME_WAVE, WAVE_TWIST, withWaveHand } = await import('@/lib/graph/polygonizer/hero-form.js');

const out = process.argv[2];
if (!out) throw new Error('Supply an output directory.');
mkdirSync(out, { recursive: true });
const original = JSON.parse(readFileSync(new URL('./hero.json', import.meta.url), 'utf8'));
const outfit = structuredClone(original);
outfit.paint = ['gloves'];
const fittingStand = { shL: { yaw: 25, pitch: 16 }, elbowL: 15 };
outfit.gesture = ['relaxed', fittingStand];
outfit.palette.Top = '#483677';
outfit.palette.Outer = '#F3EBDF';
outfit.outfit.language = {
  ...outfit.outfit.language,
  top: { neckline: 'strapless', sleeve: 'none', collar: false, fit: 'fitted' },
  bottom: { kind: 'skirt', family: 'woven', leg: 'midi', cut: 'aline' },
  dress: true,
  tuck: true,
};
outfit.outfit.pieces = outfit.outfit.pieces.filter(piece =>
  ['standCollar', 'detachedSleeve', 'bracers', 'waistRibbon'].includes(piece.kind));
outfit.outfit.pieces.find(piece => piece.kind === 'detachedSleeve').gap = 0.019;
const layered = structuredClone(outfit);
layered.outfit.language.outer = {
  neckline: 'strapless', family: 'woven', sleeve: 'none', hem: 'knee', cut: 'aline',
};

writeFileSync(join(out, 'Iris-Layered-Dress.json'), JSON.stringify(layered, null, 2) + '\n');
const petal = structuredClone(layered);
petal.outfit.language.outer.drapeCut = 'petal';
petal.outfit.pieces.find(p => p.kind === 'detachedSleeve').flareGap = 0.034;
writeFileSync(join(out, 'Iris-Petal.json'), JSON.stringify(petal, null, 2) + '\n');
const waves = structuredClone(petal);
Object.assign(waves.hair, { ripple: 0.52, part: -0.31, sweep: 0.32, fringe: 1.12, ridge: 0.86, flute: 0.16 });
waves.palette.Hair = '#A998E7';
const silk = structuredClone(waves);
silk.outfit.materials = {
  Outer: 'silk', Top: 'silk', TopFold: 'velvet', OutfitSecond: 'silk',
  Glove: 'leather', Shoes: 'leather', OutfitTrim: 'gold', Buckle: 'gold',
};
const iris = structuredClone(silk);
iris.outfit.language.outer.petalTrim = 'diamond';
iris.outfit.intent.palette.accent = '#547CA1';
writeFileSync(join(out, 'Iris-Finish.json'), JSON.stringify(iris, null, 2) + '\n');
const evening = structuredClone(iris);
evening.paint = [];
evening.outfit.pieces = evening.outfit.pieces.filter(p => p.kind !== 'bracers');
Object.assign(evening.outfit.language, { hands: 'vesperGloves', feet: 'vesperBoots' });
Object.assign(evening.outfit.materials, { Gloves: 'leather', Cap: 'satin', Gilt: 'gold', Gem: 'glass' });
const rest = {
  index: { mcp: 6, pip: 8, dip: 4, spread: 3 }, middle: { mcp: 11, pip: 13, dip: 6 },
  ring: { mcp: 16, pip: 19, dip: 8 }, little: { mcp: 19, pip: 23, dip: 10, spread: -3 },
};
evening.gesture.push({ fingersR: rest, fingersL: rest, wristR: { flex: 5 }, wristL: { flex: 7 } });
writeFileSync(join(out, 'Iris-Evening.json'), JSON.stringify(evening, null, 2) + '\n');
const dusk = structuredClone(evening);
dusk.toon = { light: {
  toLight: [0.68, 0.62, 0.58], bounce: 0.9, soft: 0.16,
  thresholds: { Skin: -0.08, Hair: 0.31 },
  shade: { Hair: '#62539C' },
} };
dusk.palette.HairHighlight = '#DAC8FF';
writeFileSync(join(out, 'Iris-Dusk.json'), JSON.stringify(dusk, null, 2) + '\n');
const flow = { ...dusk, animeFlow: true, motion: { walk: { armOut: 8, armSwing: 16, strideLength: 0.48, stanceKnee: 0, swingLift: 24, heelMax: 65 } } };
writeFileSync(join(out, 'Iris-Flow.json'), JSON.stringify(flow, null, 2) + '\n');
const pivot = (facing, yaw, shoulders = 0) => ({
  facing, shoulders, head: { yaw }, crouch: 0.045,
  shL: { yaw: 10, pitch: 5 }, shR: { yaw: -10, pitch: -5 }, elbowL: 12, elbowR: 15,
});
const breeze = { ...flow, motion: { ...flow.motion, walkStop: { seconds: 0.95 } }, clips: {
  turn: { seconds: 2.4, keys: [pivot(-18, -6), pivot(-16, 18, 5), pivot(23, 14, 9),
    pivot(21, 4, 1), pivot(21, 4), pivot(18, -16, -6), pivot(-20, -10, -7), pivot(-18, -6)] },
  crosswind: { seconds: 3, gust: [3.8, -2.8, 0.55], keys: [pivot(0, 6)] },
} };
writeFileSync(join(out, 'Iris-Breeze.json'), JSON.stringify(breeze, null, 2) + '\n');
// Current presentation. Keep Breeze as a reproducible design comparison.
const vesper = structuredClone(breeze);
vesper.laws = 26;
// Balance the forearm against the exposed upper arm under the detached sleeve.
vesper.tune = { ...vesper.tune, upperArm: 1.045, forearm: .84 };
vesper.animeNeck = 'segmented';
vesper.animeElbows = 'rotor';
vesper.animeShoulders = true;
vesper.animeWrists = true;
// Keep the low cuff outside the fuller bend through the entire lift.
vesper.outfit.pieces.find(p => p.kind === 'detachedSleeve').hold = .74;
vesper.outfit.laws = 20;
vesper.outfit.language.construction = 'tailored';
vesper.outfit.language.outer.cloth = 'silk';
// Keep her stride and arm carriage. Let the gait solver handle knee and heel timing.
vesper.motion.walk = { armOut: 8, armSwing: 16, strideLength: .48 };
vesper.clips.wave = vesperWave();
// Hold the elbow still to separate forearm roll from wrist bending.
vesper.clips.palm = { seconds: 4, keys: [0, -42, -75, -90, -75, -42, 0, 42, 75, 85, 75, 42].map(twist => ({
  ...vesper.clips.wave.keys[4], wristR: { twist },
})) };
vesper.clips.bow = { seconds: 3, keys: [0, .08, .65, 1, .94, .42, .04, 0].map(t => ({
  crouch: .045 + .065 * t, hinge: 12 * t, spine: { curl: .52 * t },
  head: { pitch: -12 * t }, shL: { yaw: 10, pitch: 5 + 13 * t },
  shR: { yaw: -10, pitch: -5 + 13 * t }, elbowL: 12 + 10 * t, elbowR: 15 + 10 * t,
})) };
// Isolate a single shoulder. Keep the opposite arm and rib cage quiet.
vesper.clips.reach = { seconds: 6, keys: [
  [0, 12], [42, 20], [84, 15], [84, 15], [26, 50], [-32, 80],
  [-32, 80], [24, 64], [85, 40], [142, 18], [142, 18], [64, 24],
].map(([pitch, elbowR]) => ({
  shR: { yaw: -12, pitch, roll: 0 }, elbowR, shL: { yaw: 10, pitch: 5 }, elbowL: 12,
})) };
writeFileSync(join(out, 'Iris-Vesper.json'), JSON.stringify(vesper, null, 2) + '\n');
const studies = { Vesper: vesper, Breeze: breeze, Flow: flow, Dusk: dusk, Waves: waves, Silk: silk, Iris: iris, Evening: evening };
// Append Breeze-silk, Breeze-cotton, Breeze-canvas or Breeze-wool to
// compare the same dress and clips with only language.outer.cloth changed.
const study = process.argv[3];
if (['Knee','Pelvis','PelvisBase'].includes(study)) {
  const variant = structuredClone(vesper);
  variant.outfit = { type: 'outfit', style: 'bikeShorts', laws: 20, language: {
    top: { sleeve: 'none', fit: 'fitted' }, construction: 'tailored' } };
  variant.palette.Shoes = '#eeeaf9';
  variant.animeKnees = true;
  variant.paint = [{ part: ['thigh', 'shank', 'foreArm', 'upperArm'], group: 'Skin' }, 'bikeShorts'];
  variant.clips.bend = { seconds: 4, keys: [0,12,35,65,90,110,120,120,100,69,40,12].map(kneeR => ({
    support: 'L', hipR: { pitch: .48*kneeR, yaw: -4 }, kneeR,
    shR: { yaw: -12, pitch: -12 }, shL: { yaw: 12, pitch: 18 }, elbowR: 32, elbowL: 45,
  })) };
  if (study !== 'Knee') {
    if (study === 'Pelvis') variant.animePelvis = true;
    // Same authored hinge, foot placement and timing in both studies.
    const squat = [[0,0],[.12,5],[.32,14],[.53,23],[.72,32],[.9,40],[1,45],[1,45],[.85,38],[.6,26],[.32,14],[.09,4]];
    variant.clips.squat = { seconds: 4, keys: squat.map(([crouch,hinge]) => ({
      crouch, hinge,
      support: 'both', head: { pitch: -hinge*.55 },
      shR: { yaw: -13, pitch: 12+crouch*42 }, shL: { yaw: 13, pitch: 12+crouch*42 },
      elbowR: 18, elbowL: 18,
    })) };
  }
  studies[study] = variant;
  writeFileSync(join(out, 'Iris-'+study+'.json'), JSON.stringify(variant, null, 2) + '\n');
}
for (const cloth of ['silk', 'cotton', 'canvas', 'wool']) {
  if (study !== 'Breeze-' + cloth) continue;
  const variant = structuredClone(breeze);
  variant.outfit.language.outer.cloth = cloth;
  studies[study] = variant;
  writeFileSync(join(out, 'Iris-' + study + '.json'), JSON.stringify(variant, null, 2) + '\n');
}
// Request Jacket, Blouse or Coat to compare construction on the same rig.
const wardrobe = {
  Jacket: {style: 'suit', language: {outer: {family: 'woven', hem: 'hip', sleeve: 'long', fit: 'fitted', cloth: 'canvas', front: 'zip'}}, colour: '#497f86'},
  Blouse: {style: 'blouse', language: {top: {family: 'woven', hem: 'hip', sleeve: 'long', fit: 'fitted', cloth: 'cotton'}}, colour: '#eed5b3'},
  Coat: {style: 'suit', language: {outer: {family: 'woven', hem: 'knee', sleeve: 'long', fit: 'eased', cloth: 'wool', cut: 'aline', front: 'double', lapel: 'peak', buttons: 3}}, colour: '#9e4956'}
};
if (Object.hasOwn(wardrobe, study)) {
  const { style, language, colour } = wardrobe[study];
  const variant = structuredClone(breeze);
  variant.outfit = { type: 'outfit', style, language: { ...language, construction: 'tailored' } };
  variant.palette = { ...variant.palette, Top: study === 'Blouse' ? colour : '#f2eadd',
    Outer: colour, Bottom: '#273148', Trim: '#c49a64', Button: '#c49a64' };
  studies[study] = variant;
  writeFileSync(join(out, 'Iris-' + study + '.json'), JSON.stringify(variant, null, 2) + '\n');
}
for (const [name, input] of Object.hasOwn(studies, study) ? [[study, studies[study]]] : [
  ['Petal', petal],
  ...(process.argv.includes('--petal') ? [] : [
    ['Slip', outfit],
    ['Overdress', layered],
    ['Greeting', { ...layered, gesture: ['relaxed', fittingStand, withWaveHand(ANIME_WAVE, WAVE_TWIST.anime)[2]] }],
  ]),
]) {
  const { toon, ...spec } = input;
  const errors = validateHeroSpec(spec);
  if (errors.length) throw new Error(errors.join('\n'));
  const manifest = expandLayeredManifest({ kind: 'layered', hero: stampHero(heroRecord(spec)), ...(toon ? { toon } : {}) });
  const mesh = compileLayered(manifest.recipe);
  for (const [part, report] of Object.entries(auditLayered(mesh))) {
    if (/^(petalWaist|petalClasp|top_torso|outer_torso|skirt_skirt|outerSkirt_skirt|adorn\.(detachedSleeve|standCollar))/.test(part) && !report.pass)
      throw new Error('Invalid geometry in ' + part);
  }
  if (name === 'Vesper') {
    const { validateRig, bindLayered, layeredClip, rigNodesAt } = await import('@/lib/graph/polygonizer/station-loft-rig.js');
    const { poseLayered } = await import('@/lib/graph/polygonizer/hero-gesture.js');
    const { deepStrictEqual, ok } = await import('node:assert/strict');
    const { recipe } = manifest;
    const R = validateRig(recipe.rig), skin = bindLayered(mesh, recipe, R);
    // During the greeting, keep the elbow planted and the fingers leading.
    const wave = layeredClip(recipe.clips.wave, R);
    const strokes = Array.from({ length: 26 }, (_, i) => rigNodesAt(R, wave((15 + i) / 60)).nodes);
    const span = joint => {
      const xs = strokes.map(n => n[joint][0]);
      return Math.max(...xs) - Math.min(...xs);
    };
    ok(span('elbowR') < .005);
    ok(span('wristR') < .045);
    ok(span('middleTipR') > .075);
    for (const n of strokes) {
      ok(n.indexMcpR[0] < n.littleMcpR[0], 'palm turned over');
      ok(n.middleTipR[2] > n.wristR[2], 'hand dropped');
    }
    ok(recipe.parts.foreArmR.stations.some(row => row.id === "stElbowArc0"), "elbow rotor missing");
    const bow = layeredClip(recipe.clips.bow, R, { loop: false });
    for (const t of [0, .45, 1]) {
      const pose = bow(t);
      const base = poseLayered(mesh, recipe, pose, { R, skin });
      const bent = poseLayered(mesh, recipe, pose, { R, skin, lumbar: true });
      deepStrictEqual(base.nodes, bent.nodes);
      ok(bent.mesh.vertices.every(p => p.every(Number.isFinite)));
      if (t === .45) {
        for (const part of ['petalWaist', 'petalClasp', 'top_torso', 'outer_torso']) {
          ok(mesh.pointIds.some((id, i) => id.startsWith(part + '/') &&
            bent.mesh.vertices[i].some((x, k) => Math.abs(x - base.mesh.vertices[i][k]) > 1e-6)), part);
        }
      }
    }
  }
  const { payload } = await resolveWorldScene({ manifest, ref: 'sk_iris', title: name, kind: 'layered' });
  const view = emitThreeWorld({ ...payload, inline: true, spin: false, reviewFrame: name === 'Vesper' || name === 'Knee' || name.startsWith('Pelvis') ? 'full' : 'portrait', walk: false, hud: false, bg: '#eae5df' });
  writeFileSync(join(out, name + '.html'), view);
  console.log(name, mesh.faces.length, 'triangles');
}
