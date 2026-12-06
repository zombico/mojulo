import { createHash } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { clubScore, clubGates, CLUB_MOODS, CLUB_MOOD_NAMES } from './club-score.js';
import { fieldScore, scoreIdentity } from './field-score.js';
import { validateBeatsManifest } from './beats-manifest.js';
import { parseFieldSpec, fieldCue } from './field-cue.js';
import { resolveWorldAudio } from './beats-world.js';
import { suggestScore, levelScoreContext, sceneStyle } from './score-suggest.js';

const SEEDS = Array.from({ length: 40 }, (_, i) => i * 7919 + 3);
// the build-and-drop moods, and the soft end (lo-fi, chill, ambient)
const DROP = CLUB_MOOD_NAMES.filter((m) => !CLUB_MOODS[m].soft);
const SOFT = CLUB_MOOD_NAMES.filter((m) => CLUB_MOODS[m].soft);
const part = (m, name) => m.parts.find((p) => p.name === name);

describe('club score: the principles hold for every seed', () => {
  it('every mood × 40 seeds × 2 identities is valid, warning-free and passes the club gates', () => {
    for (const mood of CLUB_MOOD_NAMES) for (const seed of SEEDS) for (const id of [undefined, 7]) {
      const m = clubScore(mood, { seed, identity: id });
      const v = validateBeatsManifest(m);
      expect([...v.errors, ...(v.warnings || []), ...clubGates(m, mood)], `${mood} ${seed} ${id}`).toEqual([]);
    }
  });

  it('builds and drops: the kick on its own row, the bass, stabs and pad ducked under it, no kick in the break', () => {
    for (const mood of DROP) {
      const m = clubScore(mood, { seed: 5, identity: 7 });
      for (const n of ['bass', 'stabs', 'pad']) expect(part(m, n).duck, `${mood} ${n}`).toMatchObject({ by: 'kick' });
      expect(part(m, 'kick').events.some((e) => e[0] >= 64 && e[0] < 80)).toBe(false);   // bars 16–19
      expect(part(m, 'bass').events[0][0]).toBeGreaterThanOrEqual(16);                     // the bass enters at the build
      expect(part(m, 'lead').events[0][0]).toBeGreaterThanOrEqual(80);                     // the riff waits for drop B
      expect(part(m, 'riser').cue[0].type).toBe('riser');
    }
    expect(part(clubScore('drive', { seed: 5 }), 'kick').events.filter((e) => e[0] < 4)).toHaveLength(4);   // four on the floor
    expect(part(clubScore('drift', { seed: 5 }), 'kick').events.filter((e) => e[0] < 4)).toHaveLength(2);   // half-time
  });

  it('the tempo stays in its band and the seeds vary', () => {
    for (const mood of CLUB_MOOD_NAMES) {
      const ms = SEEDS.map((seed) => clubScore(mood, { seed }));
      expect(ms.every((m) => m.bpm >= CLUB_MOODS[mood].tempo[0] && m.bpm <= CLUB_MOODS[mood].tempo[1])).toBe(true);
      expect(new Set(ms.map((m) => m.key)).size, mood).toBeGreaterThanOrEqual(10);
      expect(new Set(ms.map((m) => JSON.stringify(part(m, 'lead').events))).size, mood).toBeGreaterThanOrEqual(36);
    }
  });

  it("one game, one key: a club cue and a field cue sharing an identity share its tonic and hall", () => {
    for (const g of [11, 222, 3333]) {
      const id = scoreIdentity(g), c = clubScore('rave', { seed: 1, identity: g }), f = fieldScore('battle', { seed: 1, identity: g });
      expect(c.key.replace(/m$/, '')).toBe(f.key.replace(/m$/, ''));
      expect(c.room).toEqual(id.room);
    }
  });

  it('a cast replaces the voices by job and nothing else', () => {
    const plain = clubScore('rave', { seed: 9, identity: 4 });
    const cast = clubScore('rave', { seed: 9, identity: 4, cast: { ground: 'acid-bass', lead: 'hoover', colour: 'orchestra-hit', motion: 'fm-bell', pad: 'string-machine', kit: 'drum-machine-88' } });
    expect(part(cast, 'bass').instrument).toBe('acid-bass');
    expect(part(cast, 'lead').instrument).toBe('hoover');
    expect(part(cast, 'kick').instrument).toBe('drum-machine-88');
    const notes = (m) => JSON.stringify(m.parts.map((p) => p.events || p.rhythm || null));
    expect(notes(cast)).toBe(notes(plain));
    expect([cast.bpm, cast.key, cast.progression]).toEqual([plain.bpm, plain.key, plain.progression]);
  });
});

describe('club score: a new change never moves a minted cue', () => {
  // the five moods, 40 seeds × 2 identities, hashed when the club style landed (2026-10-13). A legitimate change to
  // the writing re-pins with a reason.
  it('drift … peak are byte-identical to their pin', () => {
    const h = createHash('sha256');
    for (const mood of ['drift', 'deep', 'drive', 'rave', 'peak']) for (const seed of SEEDS) for (const id of [undefined, 7]) h.update(JSON.stringify(clubScore(mood, { seed, identity: id })));
    expect(h.digest('hex')).toBe('e3bb3bfef8643fc2c1d3f24088909e5bf33b99db56c5d29938b3cf08293796cd');
  });
});

describe('the soft end: lo-fi house, lo-fi beats, ambient', () => {
  it('no beat in ambient; a swung, crushed beat in chill and lofi; tape on the keys; dust under all', () => {
    for (const seed of SEEDS.slice(0, 8)) {
      const amb = clubScore('ambient', { seed, identity: 7 }), chill = clubScore('chill', { seed, identity: 7 }), lofi = clubScore('lofi', { seed, identity: 7 });
      expect(part(amb, 'kick')).toBeUndefined();
      expect(amb.swing).toBeUndefined();
      expect(amb.room.decay).toBeGreaterThan(5);
      expect(part(amb, 'pad').dynamics.length).toBeGreaterThan(0);
      for (const m of [chill, lofi]) {
        expect(m.swing).toBeGreaterThanOrEqual(0.1);
        expect(part(m, 'kick').chain[0]).toMatchObject({ type: 'crush' });
        expect(part(m, 'keys').chain[0]).toMatchObject({ type: 'tape' });
        expect(part(m, 'keys').chordVoice).toBe('chord');
      }
      expect(part(lofi, 'kick').events.filter((e) => e[0] >= 32 && e[0] < 36)).toHaveLength(4);   // a soft four on the floor
      expect(part(lofi, 'bass').duck).toMatchObject({ by: 'kick' });
      for (const m of [amb, chill, lofi]) expect(part(m, 'dust').cue[0].type).toBe('grain');
    }
  });

  it('jazzy chords: sevenths and ninths; ambient holds each chord two bars', () => {
    const chart = clubScore('ambient', { seed: 3 }).progression[0].chords.split(' ');
    expect(chart[0]).toBe(chart[1]);
    for (const mood of ['chill', 'lofi']) expect(clubScore(mood, { seed: 3 }).progression[0].chords).toMatch(/7|9/);
  });

  it('the soft moods are byte-identical to their pin', () => {
    // (the three the pin was taken over, by name: the city's two, shady and vibrant, joined after and are pinned below)
    const h = createHash('sha256');
    for (const mood of ['ambient', 'chill', 'lofi']) for (const seed of SEEDS) for (const id of [undefined, 7]) h.update(JSON.stringify(clubScore(mood, { seed, identity: id })));
    expect(h.digest('hex')).toBe('393fffbc9f743380dc6efd03a1b004003c502dafc0d9c08c056c2f570f42622b');
  });

  it('the city\'s two faces are byte-identical to their pin, and one is the other\'s mirror', () => {
    const h = createHash('sha256');
    for (const mood of ['shady', 'vibrant']) for (const seed of SEEDS) for (const id of [undefined, 7]) h.update(JSON.stringify(clubScore(mood, { seed, identity: id })));
    expect(h.digest('hex')).toBe('526b717c53e6bc819a2945cb46c6e042c92043e9ca9f7b8cb6ff245488a20cd6');
    // (the mirror: the same seed gives the same tempo and the same tonic, minor against its parallel major, and the
    // same melody's rhythm under the shady lead's lean-ins)
    for (const seed of SEEDS.slice(0, 6)) {
      const a = clubScore('shady', { seed, identity: 7 }), z = clubScore('vibrant', { seed, identity: 7 });
      expect(z.bpm).toBe(a.bpm);
      expect(a.key).toBe(`${z.key}m`);
      const beats = (m) => m.parts.find((p) => p.name === 'lead').events.filter((e) => e[2] !== 0.25).map((e) => e[0]);
      expect(beats(z)).toEqual(beats(a));
    }
  });

});

describe('club: reached as a score style', () => {
  it("'club:<mood>' and { style: 'club' } parse; a club mood implies the style; the field and club lists teach", () => {
    expect(parseFieldSpec('club:drive')).toEqual({ mood: 'drive', style: 'club' });
    expect(parseFieldSpec({ score: { mood: 'rave', game: 3 } })).toEqual({ mood: 'rave', style: 'club', game: 3 });
    expect(parseFieldSpec('field:plains')).toEqual({ mood: 'plains' });
    expect(() => parseFieldSpec('club:plains')).toThrow(new RegExp(`club moods: ${CLUB_MOOD_NAMES.join(', ')}`));
    expect(() => parseFieldSpec({ score: { mood: 'disco' } })).toThrow(/or the club moods/);
    expect(fieldCue({ mood: 'deep', style: 'club', seed: 4 })).toEqual(clubScore('deep', { seed: 4 }));
  });

  it('a world soundtrack: looped, and sfx auto takes the synth palette', () => {
    const a = resolveWorldAudio({ soundtrack: 'club:drive', sfx: 'auto' }, { ref: 'lab-1', mechanics: ['collect'] });
    expect(a.soundtrack).toMatchObject({ kind: 'beats-composition', loop: true });
    expect(a.palette).toBe('synth');
  });
});

describe('heroic: lo-fi techno, light on the bass', () => {
  it('drive\'s form with the low end lighter (a held bass, a softer kick) and its melodic voices worn by tape; drive as it was', () => {
    const P = (c, n) => c.parts.find((p) => p.name === n), mean = (ev) => ev.reduce((t, e) => t + e[3], 0) / ev.length;
    const H = clubScore('heroic', { seed: 5, identity: 9 }), D = clubScore('drive', { seed: 5, identity: 9 });
    expect(P(H, 'bass').events.length).toBeLessThan(P(D, 'bass').events.length / 4);
    expect(mean(P(H, 'bass').events)).toBeLessThan(mean(P(D, 'bass').events) * 0.75);
    expect(mean(P(H, 'kick').events)).toBeLessThan(mean(P(D, 'kick').events) * 0.75);
    for (const n of ['lead', 'stabs', 'arp', 'pad', 'bass']) expect(P(H, n).chain?.[0]?.type).toBe('tape');
    expect(P(H, 'kick').chain).toBeUndefined();
    // (the acid's own parts carry no tape: an absent word adds nothing)
    for (const p of D.parts) expect(p.chain).toBeUndefined();
  });
});
