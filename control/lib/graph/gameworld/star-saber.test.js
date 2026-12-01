// THE STAR SABER as a rule (star-saber.js): each ability held adds its moves on its beat and its numbers, and nothing
// else; none held, the rule as it was; a boss gives its own, else the next not held.
import { describe, it, expect } from 'vitest';
import { starSaberRule, bossSaber, STAR_SABER_IDS, STAR_SABER_ORDER, STAR_SABER_TAKES } from './star-saber.js';
import { JUMPS } from '../polygonizer/hero-jump.js';
import { feelRule } from './feel/lower.js';

const R = feelRule({ pole: 'galaxy-boy', variant: 'saber', takes: true });

describe('the Star Saber as a rule', () => {
  it('none held, the rule as it was; held, each its moves on its beat', () => {
    expect(starSaberRule(R, [])).toBe(R);
    const all = starSaberRule(R, [...STAR_SABER_IDS]), M = all.moveset;
    expect(M.airTree.J.move).toBe('saber-spin'); expect(M.airTree.dS.move).toBe('saber-rise');
    // (Lightning Step a dash the runtime runs whole, not a move: its numbers on the rule)
    expect(M.airTree.D).toBeUndefined(); expect(all.starSaber.dive.span).toBeGreaterThan(4);
    expect(M.tree['L+'].move).toBe('saber-charged'); expect(M.airTree['L+'].move).toBe('saber-charged-air');
    expect(M.tree.L.move).toBe(R.moveset.tree.L.move);
    expect(all.starSaber.abilities).toEqual(STAR_SABER_ORDER);
  });
  it('the double jump only with Crescent Cutter; the orange only with Stardust Crusade', () => {
    expect(R.airJumps ?? 0).toBe(0);
    expect(starSaberRule(R, ['crescent']).airJumps).toBe(1);
    expect(starSaberRule(R, ['mastery']).airJumps ?? 0).toBe(0);
    expect(starSaberRule(R, ['stardust']).strikeFx.color).not.toBe(R.strikeFx.color);
    // (purple: its red under its blue)
    { const c = starSaberRule(R, ['stardust']).strikeFx.color; expect(c & 0xff).toBeGreaterThan((c >> 16) & 0xff); expect((c >> 16) & 0xff).toBeGreaterThan((c >> 8) & 0xff); }
    expect(starSaberRule(R, ['mastery']).strikeFx.color).toBe(R.strikeFx.color);
  });
  it('Moondragon and Crescent Cutter play their own poses (the uppercut, the tuck), each a clip of the hero\'s jumps; none held, none', () => {
    expect(starSaberRule(R, ['moondragon', 'crescent']).starSaber.poses).toEqual({ 'saber-rise': 'saber_rise', 'saber-spin': 'saber_tuck' });
    expect(starSaberRule(R, ['mastery']).starSaber.poses).toBeUndefined();
    for (const clip of Object.values(STAR_SABER_TAKES)) expect(JUMPS[clip]).toBeTruthy();
  });
  it('a boss gives its own, else the next not held; an unknown ability is refused', () => {
    expect(bossSaber('crucible', [])).toBe('stardust');
    expect(bossSaber('crucible', ['stardust'])).toBe(STAR_SABER_ORDER[0]);
    expect(bossSaber('nobody', STAR_SABER_ORDER.slice(0, 2))).toBe(STAR_SABER_ORDER[2]);
    expect(bossSaber('nobody', [...STAR_SABER_ORDER])).toBeNull();
    expect(() => starSaberRule(R, ['cape'])).toThrow(/abilities/);
  });
});
