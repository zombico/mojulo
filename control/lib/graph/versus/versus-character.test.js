// A fighter who is a character made with create_character: measured off its own skeleton, calibrated on the default
// male hero, its fight read off the sheet it was made from, refused by name when the store has no such character, and
// nothing at all for a roster without one; two characters walked into each other stop with their bodies apart.
import { describe, it, expect } from 'vitest';
import { heroRecord } from '@/lib/mcp/tools/layered.js';
import { resolveCharacters, bodyDials, characterBody, snoutStoop, chestFront, CHEST_BAND } from './versus-character.js';
import { beastWords } from '../beast/tiered.js';
import { characterBase, figurePose, figureSegments, segmentOf } from './versus-figure.js';
import { newVersus, stepVersus } from './versus-core.js';
import { rigJoints } from './versus-rig.js';
import { POSES } from './versus-library.js';
import { rollEgocube } from '../egocube/egocube.js';
import { rosterEntry, readVersusManifest } from './versus-page.js';
import { compileFighter } from './versus-compile.js';
import { readQuick } from '../gameworld/quick.js';
import { rollMascot } from '../egocube/mascot.js';
import { mascotPlanFromSheet } from '../egocube/mascot-form.js';

// rows as the store keeps them: a create_character hero is a layered row with its hero record
const ROWS = {
  him: { kind: 'layered', hero: heroRecord({ cast: 'male' }) },
  reach: { kind: 'layered', hero: heroRecord({ cast: 'male', tune: { armLength: 1.15 }, palette: { Top: '#aa2222' } }) },
  her: { kind: 'layered', hero: heroRecord({ cast: 'female' }) },
  crate: { kind: 'layered', recipe: { parts: {} } },
  // not a person: a mascot (the creature door's ring plan, its skeleton the fight's joints); a four-legged species; a
  // creature on two legs and no arms
  bear: { kind: 'layered', plan: mascotPlanFromSheet(rollMascot({ brief: 'a round friendly bear', seed: 3 })).create.spec.plan },
  wolf: { kind: 'layered', species: 'wolf', recipe: { parts: {} } },
  legs: { kind: 'layered', plan: { schema: 'layered-plan-v1', frame: { up: '+z', front: '+y' },
    joints: { hip: [0.2, 0, 1], knee: [0.22, 0.1, 0.5], toe: [0.22, 0.3, 0.05] },
    segments: [
      { name: 'torso', kind: 'trunk', stations: [{ z: 0.9, r: [0.3, 0.22] }, { z: 1.3, r: [0.32, 0.24] }, { z: 1.7, r: [0.2, 0.16] }], caps: { back: [0, 0, 0.8], tip: [0, 0, 1.8] }, group: 'Torso', tint: '#667', mirror: 'plane' },
      { name: 'thighR', kind: 'segment', from: 'hip', to: 'knee', rA: 0.14, rB: 0.1, group: 'Legs', tint: '#565', mirror: 'name' },
      { name: 'shinR', kind: 'segment', from: 'knee', to: 'toe', rA: 0.1, rB: [0.08, 0.04], over: [0.6, 0.3], group: 'Legs', tint: '#565', mirror: 'name' },
    ] } },
};
const lookup = (ref) => ROWS[ref] ?? null;

describe('versus: a character as a fighter', () => {
  it('measures the default male hero as the fight\'s canonical body, and a woman as her own', async () => {
    const [him, her] = await resolveCharacters([{ id: 'a', hero: { ref: 'him' } }, { id: 'b', hero: { ref: 'her' } }], lookup);
    expect(him).toMatchObject({ id: 'a', character: 'him', body: { arm: 1, leg: 1, torso: 1, girth: 1 } });
    expect(him.hero).toBeUndefined();
    expect(her.body.height).toBeLessThan(him.body.height);
    expect(her.body.girth).not.toBe(1);
  });

  it('a longer-armed character reaches further with the same moveset, in its own colour', async () => {
    const [plain, long] = await resolveCharacters([{ id: 'a', style: 'zoner', hero: { ref: 'him' } }, { id: 'b', style: 'zoner', hero: { ref: 'reach' } }], lookup);
    expect(long.body.arm).toBeGreaterThan(plain.body.arm);
    expect(long.color).toBe('#aa2222');
    const [P, L] = [plain, long].map((e, k) => compileFighter(rosterEntry(e, k).recipe));
    expect(L.moves['stand.L'].reach).toBeGreaterThan(P.moves['stand.L'].reach);   // the jab: an arm's reach
    expect(rosterEntry(long, 1)).toMatchObject({ character: 'reach', color: '#aa2222' });
  });

  it('a dial past what the fight reads is held at its edge and said', () => {
    const ref = { m: { height: 1.7, arm: 0.6, leg: 0.85, torso: 0.55 }, girth: 1 };
    const { body, held } = bodyDials({ height: 0.6, arm: 0.6, leg: 0.85, torso: 0.55 }, 3, ref);
    expect(body.height).toBe(1000);
    expect(body.girth).toBe(2);
    expect(held.map((h) => h.split(' ')[0])).toEqual(['height', 'arm', 'leg', 'torso', 'girth']);
  });

  it('refuses by name what is not a stored character, and a body beside one', async () => {
    await expect(resolveCharacters([{ id: 'a', hero: { ref: 'nobody' } }], lookup)).rejects.toThrow(/roster\[0\]\.hero\.ref 'nobody' is not a stored character/);
    await expect(resolveCharacters([{ id: 'a', hero: { ref: 'crate' } }], lookup)).rejects.toThrow(/'crate' has no skeleton to fight with: a fighter stands on two legs and fights with two arms/);
    await expect(resolveCharacters([{ id: 'a', hero: { ref: 'him' }, cast: 'brute' }], lookup)).rejects.toThrow(/roster\[0\]: cast: a fighter's body is its character's/);
    await expect(resolveCharacters([{ id: 'a', hero: 'him' }], lookup)).rejects.toThrow(/roster\[0\]: hero is \{ ref \}/);
    await expect(resolveCharacters([{ id: 'a', hero: { ref: 'him' }, archetype: 'zoner' }], lookup)).rejects.toThrow(/'zoner' is a fight style: give it as style/);
    // unmeasured, a character never reaches the page as a stick default
    expect(readVersusManifest({ roster: [{ id: 'a', hero: { ref: 'him' } }] }).errors[0]).toMatch(/is a character .* measured from the store/);
  });

  it('a body that is not a person fights when it stands on two legs with two arms: measured off its own skeleton, in its own colour', async () => {
    const [him, bear] = await resolveCharacters([{ id: 'a', hero: { ref: 'him' } }, { id: 'b', name: 'Bruno', tradition: 'brawler', hero: { ref: 'bear' } }], lookup);
    expect(bear).toMatchObject({ id: 'b', name: 'Bruno', character: 'bear', tradition: 'brawler' });
    // (a mascot: shorter than the man, broader for its height, its colour its palette's)
    expect(bear.body.height).toBeLessThan(him.body.height);
    expect(bear.body.girth).toBeGreaterThan(him.body.girth);
    expect(bear.color).toMatch(/^#[0-9a-f]{6}$/i);
    const F = compileFighter(rosterEntry(bear, 1).recipe);
    expect(F.moves['stand.L'].reach).toBeGreaterThan(0);
  });

  it('beastfolk with a snout carry their heads low, by how far the head reaches forward; a person stands as before', async () => {
    const kin = (k) => heroRecord(beastWords({ cast: 'male', beast: { kin: k } }));
    expect(['lupine', 'draconic', 'ursine', 'feline', 'avian', 'serpentine', 'insectoid'].map((k) => snoutStoop(kin(k)))).toEqual([26, 26, 16, 16, 16, 10, 10]);
    expect(snoutStoop(ROWS.him.hero)).toBe(0);
    const rows = { wolf: { kind: 'layered', hero: kin('lupine') } };
    const [wolf, own, man] = await resolveCharacters([{ id: 'w', hero: { ref: 'wolf' } }, { id: 'o', hero: { ref: 'wolf' }, stance: { stoop: 8 } }, { id: 'm', hero: { ref: 'him' } }], (r) => rows[r] ?? ROWS[r]);
    expect(wolf.stance).toMatchObject({ stoop: 26 });
    expect(own.stance.stoop).toBe(8);   // (the entry's own word over its head's)
    expect(man.stance?.stoop).toBeUndefined();
    expect(() => compileFighter(rosterEntry(wolf, 0).recipe)).not.toThrow();
  });

  it('a body that cannot fight is refused with the reason: four legs, no arms; and its own strikes are a hero\'s', async () => {
    await expect(resolveCharacters([{ id: 'a', hero: { ref: 'wolf' } }], lookup)).rejects.toThrow(/'wolf' is a four-legged wolf: a fighter stands on two legs and fights with two arms/);
    await expect(resolveCharacters([{ id: 'a', hero: { ref: 'legs' } }], lookup)).rejects.toThrow(/'legs'('s body has no arms| has no skeleton) to fight with/);
    await expect(resolveCharacters([{ id: 'a', hero: { ref: 'bear' }, moves: 'hero' }], lookup)).rejects.toThrow(/roster\[0\]\.moves: a fighter's own strikes are a hero's/);
  });

  it('a roster without a character comes back as given (adds nothing)', async () => {
    const roster = [{ id: 'a', archetype: 'grappler' }];
    expect(await resolveCharacters(roster, lookup)).toBe(roster);
    expect(rosterEntry(roster[0])).not.toHaveProperty('character');
  });

  it('the quick fight takes a character in its roster, and says what is wrong with one', () => {
    expect(() => readQuick({ goal: 'fight', roster: [{ id: 'a', style: 'rushdown', hero: { ref: 'him' } }] })).not.toThrow();
    expect(() => readQuick({ goal: 'fight', roster: [{ id: 'a', hero: { ref: 'him' }, cast: 'lithe' }] })).toThrow(/quick\.roster\[0\]: cast: a fighter's body is its character's/);
  });

  it('a character made from a sheet fights as the sheet reads, the entry\'s own words over it; one without a sheet is an all-rounder', async () => {
    const sheet = rollEgocube({ facets: { role: 'frontline', archetype: 'hero', motivation: 0.1 }, seed: 3 });
    const rows = { ...ROWS, made: { ...ROWS.him, egocube: { ref: 'cube', rev: 1, print: 'p' } } };
    const sheetOf = (rec) => (rec.ref === 'cube' ? sheet : null);
    const [read, over, plain] = await resolveCharacters([{ id: 'a', hero: { ref: 'made' } }, { id: 'b', hero: { ref: 'made' }, style: 'zoner', name: 'Kai' }, { id: 'c', hero: { ref: 'him' } }], (r) => rows[r] ?? null, sheetOf);
    expect(read).toMatchObject({ archetype: 'grappler', name: 'The Hero', sheet: 'cube', character: 'made' });
    expect(read.signature).toContain('reversal');
    expect(read.reads[0]).toMatchObject({ facet: 'role', value: 'frontline', word: 'grappler' });
    expect(over).toMatchObject({ archetype: 'zoner', name: 'Kai' });
    expect(plain).toMatchObject({ archetype: 'all-rounder', name: 'c' });
    expect(plain).not.toHaveProperty('reads');
  });
});

describe('versus: a body\'s chest', () => {
  // a trunk of bones (facing +y, z up) and a box of corners: a front at `y` across the chest's band, the arms outside it
  const BONES = [{ id: 'pelvis', head: [0, 0, 1], tail: [0, 0, 1.1] }, { id: 'neck', head: [0, 0, 1.5], tail: [0, 0, 1.6] }, { id: 'upperArmL', head: [-0.2, 0, 1.45], tail: [-0.2, 0, 1.2] }, { id: 'upperArmR', head: [0.2, 0, 1.45], tail: [0.2, 0, 1.2] }];
  const at = (u) => 1 + 0.5 * u;
  const pos = (pts) => Buffer.from(new Float32Array(pts.flat()).buffer).toString('base64');
  it('reads the trunk\'s front before the pelvis → neck line in the chest\'s band, not the belly under it nor an arm beside it', () => {
    const mid = (CHEST_BAND[0] + CHEST_BAND[1]) / 2;
    const parts = [{ pos: pos([[0, 0.19, at(mid)], [0.05, 0.1, at(mid)], [0, 0.3, at(CHEST_BAND[0] - 0.1)], [0.25, 0.4, at(mid)]]) }, null];
    expect(chestFront(BONES, parts)).toBe(0.19);
    // (a body with nothing in the band, or no trunk to read, has no chest)
    expect(chestFront(BONES, [{ pos: pos([[0, 0.3, at(0.2)]]) }])).toBeNull();
    expect(chestFront(BONES.slice(2), parts)).toBeNull();
  });
});

describe('versus: two characters at close range', () => {
  // a body's trunk as the arena draws it (its mesh posed on the sim's figure, the arms and legs left out), along the
  // plane in the world (mm): [back-most, front-most]
  const ARMS_LEGS = /arm|hand|thumb|index|middle|ring|little|elbow|thigh|shank|shin|knee|foot|toe|meta|hip/i;
  const trunkSpan = (pack, F, p) => {
    const B = characterBase(pack.bones), S = figureSegments(B, figurePose(B, rigJoints(F.body, POSES.guard), { face: p.face, stance: F.stance }));
    let lo = Infinity, hi = -Infinity;
    pack.parts.forEach((part, i) => {
      if (!part || ARMS_LEGS.test(pack.bones[i].id)) return;
      const { R, from, at } = S[segmentOf(pack.bones[i].id)], v = new Float32Array(Uint8Array.from(Buffer.from(part.pos, 'base64')).buffer);
      for (let k = 0; k < v.length; k += 3) {
        const fwd = R[1][0] * (v[k] - from[0]) + R[1][1] * (v[k + 1] - from[1]) + R[1][2] * (v[k + 2] - from[2]) + at[1];
        const x = p.x + p.face * fwd * 1000;
        lo = Math.min(lo, x); hi = Math.max(hi, x);
      }
    });
    return [lo, hi];
  };

  it('walked into each other, they stop where their trunks, as the arena draws them, are apart: the widest stance too', async () => {
    const [him, her] = await resolveCharacters([{ id: 'a', style: 'rushdown', hero: { ref: 'him' } }, { id: 'b', style: 'rushdown', hero: { ref: 'her' } }], lookup);
    const fighters = [him, her].map((e, k) => compileFighter(rosterEntry(e, k).recipe));
    const ctx = { fighters };
    let s = newVersus(ctx, { rules: { intro: 1 } });
    for (let k = 0; k < 90; k++) s = stepVersus(s, [{ x: 1, y: 0, b: 0 }, { x: -1, y: 0, b: 0 }], ctx);
    expect(s.p.map((p) => p.st)).toEqual(['walkF', 'walkF']);
    const [a, b] = s.p[0].x < s.p[1].x ? [0, 1] : [1, 0];
    const packs = await Promise.all([ROWS.him, ROWS.her].map(characterBody));
    const left = trunkSpan(packs[a], fighters[a], s.p[a]), right = trunkSpan(packs[b], fighters[b], s.p[b]);
    expect(right[0] - left[1]).toBeGreaterThan(0);
    // and no further apart than a hand's width: they still fight at close range
    expect(right[0] - left[1]).toBeLessThan(120);
  }, 60000);
});
