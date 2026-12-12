import { expect, it } from 'vitest';
import { lipContactLift, relationalHead } from './head-relational.js';

it('returns the lip contact curve to the centre and both corners', () => {
  expect(lipContactLift(0)).toBe(0);
  expect(lipContactLift(1)).toBe(0);
  expect(lipContactLift(1.2)).toBe(0);
  expect(lipContactLift(1/3)).toBeGreaterThan(lipContactLift(0.7));
});

for (const sex of ['male', 'female']) {
  it('keeps the ' + sex + ' smile closed and releases the lips for speech', () => {
    const pose = actions => relationalHead({ sex, relations: { lipShape: 1 }, actions, ears: false });
    const rest = pose({}), smile = pose({ smile: 0.65 }), speech = pose({ jaw: 0.23, lipsPart: 0.4 });
    expect(rest.lipGap).toBe(0);
    expect(smile.lipGap).toBeCloseTo(0);
    expect(smile.mouth).toBeFalsy();
    expect(speech.lipGap).toBeGreaterThan(0.004);
    expect(speech.mouth).toBeTruthy();
    const corner = h => h.vajras.find(v => v.name === 'upperLipR').a;
    expect(corner(smile).z).toBeGreaterThan(corner(rest).z);
    expect(corner(smile).x).toBeGreaterThan(corner(rest).x);
  });
}
