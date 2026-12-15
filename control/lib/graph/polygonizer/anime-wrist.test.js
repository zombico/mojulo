import { expect, it } from 'vitest';
import { heroRecord, expandLayeredManifest, validateHeroSpec } from '../../mcp/tools/layered.js';
import { compileLayered } from './station-loft.js';
import { bindLayered, validateRig, rigNodesAt } from './station-loft-rig.js';
import { poseLayered } from './hero-gesture.js';
import { withAnimeWrists } from './anime-wrist.js';

const base = { cast: 'female', head: 'anime', animeStyle: 'modern-anime', look: 'heroine' };
const build = spec => expandLayeredManifest({ kind: 'layered', hero: heroRecord(spec) }).recipe;
it('keeps existing records intact and limits the option to compatible frames', () => {
  expect(heroRecord({ ...base, animeWrists: false })).toEqual(heroRecord(base));
  for (const change of [{ head: 'landmark' }, { core: 'streamlined' }, { laws: 21 }, { animeWrists: 1 }])
    expect(validateHeroSpec({ ...base, animeWrists: true, ...change }).join()).toMatch(/animeWrists/);
});

for (const cast of ['female','male']) it('preserves ' + cast + ' wrist width and finger positions throughout a turn', () => {
  const spec = { ...base, cast, look: cast === 'female' ? 'heroine' : 'lead', animeShoulders: true,
    animeElbows: 'rotor', outfit: { type: 'outfit', style: 'casual', laws: 20, language: { hands: 'vesperGloves' } } };
  const before = build(spec), recipe = build({ ...spec, animeWrists: true });
  expect(withAnimeWrists(recipe)).toBe(recipe);
  expect(recipe.rig.bones.slice(0,-6)).toEqual(before.rig.bones);
  const R = validateRig(recipe.rig), old = validateRig(before.rig);
  const mesh = compileLayered(recipe), skin = bindLayered(mesh, recipe, R);
  const at = pose => poseLayered(mesh,recipe,pose,{ R,skin }).mesh.vertices;
  const rest = at({});
  for (const s of ['R','L']) {
    const turn = twist => ({ ['wrist'+s]: { twist } });
    const pose = { ['sh'+s]: { pitch: 63, roll: 85 }, ['elbow'+s]: 105,
      ['wrist'+s]: { twist: -90, flex: 14, deviation: 12 }, ['fingers'+s]: { index: 20 } };
    const a = rigNodesAt(old,pose).nodes, b = rigNodesAt(R,pose).nodes;
    for (const k of Object.keys(a)) expect(b[k]).toEqual(a[k]);
    const arm = 'foreArm'+s, glove = 'vesperGloves_'+arm;
    const prev = before.parts[glove].stations, next = recipe.parts[glove].stations;
    expect(next[0]).toEqual(prev[0]);
    expect(next.at(-1)).toEqual(prev.at(-1));
    expect(next[2].points.front[1]).toBeGreaterThan(prev[2].points.front[1]);
    const flex = at({ ['wrist'+s]: { flex: 35, deviation: -10 } });
    const mid = mesh.pointIds.indexOf(arm+'/st1.front');
    expect(mid).toBeGreaterThanOrEqual(0);
    expect(flex[mid]).toEqual(rest[mid]);
    const rows = ['foreArm'+s+'/st2.', 'vesperGloves_foreArm'+s+'/st4.', 'vesperGlovesCuff_foreArm'+s+'/st0.'];
    for (const twist of [-90,45,85]) {
      const v = at(turn(twist));
      for (const row of rows) {
        const ids = mesh.pointIds.flatMap((k,i) => k.startsWith(row) ? [i] : []);
        expect(ids.length).toBeGreaterThan(4);
        const width = pts => Math.max(...ids.flatMap(i => ids.map(j => Math.hypot(...pts[i].map((x,k) => x-pts[j][k])))));
        expect(width(v)/width(rest)).toBeGreaterThan(.96);
      }
    }
  }
  const bad = structuredClone(recipe.rig);
  bad.hands.R.rollMarkers.foreRoll1RAim = 2;
  expect(() => validateRig(bad)).toThrow(/rollMarkers/);
});

it('tapers articulated palms without moving the fingers', () => {
  const before = build({ ...base, animeShoulders: true, animeElbows: 'rotor' });
  const after = withAnimeWrists(before);
  for (const side of ['L', 'R']) {
    const key = 'hand' + side;
    const a = before.parts[key].stations, b = after.parts[key].stations;
    const width = row => {
      const pts = Object.values(row.points);
      return Math.max(...pts.flatMap(p => pts.map(q => Math.hypot(...p.map((x,i) => x-q[i])))));
    };
    expect(width(b[0])).toBeLessThan(width(a[0]));
    expect(width(b[1])).toBeLessThan(width(a[1]));
    expect(width(b[3])).toBeGreaterThan(0.88 * width(a[3]));
    expect(width(b[3])).toBeLessThan(width(a[3]));
    for (const digit of ['index','middle','ring','little','thumb']) {
      const id = digit + '1' + side;
      const find = recipe => recipe.rig.bones.find(bone => bone.id === id);
      expect(find(after)).toBeDefined();
      expect(find(after)).toEqual(find(before));
    }
  }
});
