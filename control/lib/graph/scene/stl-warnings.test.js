import { it, expect } from 'vitest';
import { stlWarnings } from './stl-warnings.js';

const clean = { closure: { audited: true, closed: true }, print_measure: { triangles: 80 } };
it('keeps a clean handoff quiet', () => expect(stlWarnings(clean)).toEqual([]));
it('explains potential supports once and uses the selected profile', () => {
  const warnings = stlWarnings({ ...clean, printer: { self_support_deg: 52 },
    print_advisories: [{ kind: 'overhang' }, { kind: 'overhang' }] });
  expect(warnings).toHaveLength(1);
  expect(warnings[0]).toContain('52°');
  expect(warnings[0]).toContain('support removal');
});
it('groups fine features without suggesting supports for powder', () => {
  const warnings = stlWarnings({ ...clean, print_advisories: [
    { kind: 'thin_wall' }, { kind: 'tiny_feature' }, { kind: 'trapped_volume' }, { kind: 'over_bed' }] });
  expect(warnings).toHaveLength(3);
  expect(warnings.join(' ')).not.toMatch(/support/i);
});
it('distinguishes missing checks, open geometry and a failed union', () => {
  expect(stlWarnings({})).toHaveLength(2);
  expect(stlWarnings({ ...clean, closure: { audited: true, closed: false }, union: { applied: false } })).toHaveLength(2);
});
