import { it, expect } from 'vitest';
import { streetArt } from './street-art.js';

it('fits district prints to the outside of the hoardings and pier tags below their caps', () => {
  const art = streetArt(7);
  for (const ring of ['core','outskirts']) for (let i=0;i<8;i++)
    art.panel({ ring, id: ring }, 'e', [0,i*2.4,0], i);
  for (let i=0;i<200;i++) art.pier([i,0,0], 'x', 1);
  const groups = art.repeats(120, {});
  expect(groups.length).toBe(5);
  for (const { group, template, transforms, near } of groups) {
    const pier = group.endsWith('-tag');
    expect(near).toBe(65);
    expect(transforms.length).toBeLessThanOrEqual(16);
    expect(transforms[0].rotZ).toBe(pier ? Math.PI : Math.PI/2);
    expect(template.length).toBeGreaterThan(0);
    expect(template.every(f => f.corners.every(([x,y,z]) => Math.abs(x)<(pier?.8:1.2) &&
      z+transforms[0].pos[2] < (pier?2:2.4) && y < .01))).toBe(true);
  }
});
