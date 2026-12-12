import { describe, it, expect } from 'vitest';
import { bugParams, bugPlan } from './species.js';
import { prepareBug } from './gait.js';
import { behaviorPose } from './behavior.js';
import { mv, sub } from '../fauna/vec.js';
import { speciesPlan } from '../fauna/species.js';
import { expandPlan } from '../polygonizer/station-loft-plan.js';
import { compileLayered, auditLayered } from '../polygonizer/station-loft.js';

describe('arthropod plates and turtle shells', () => {
  it.each(['greenCrab', 'lobster', 'scorpion'])('%s opens and closes the movable finger', (id) => {
    const ctx = prepareBug(bugParams(id), id);
    for (const side of ['R', 'L']) {
      const d = ctx.K.bones.find((b) => b.id.endsWith('Dactyl' + side));
      const v = sub(d.tail, d.head);
      const height = (word) => mv(behaviorPose(ctx, word, .25).local[d.id], v)[2];
      expect(height('alert')).toBeLessThan(v[2]);
      expect(height('eat')).toBeGreaterThan(v[2]);
    }
  });

  it('meets at a narrow dorsal seam and preserves ladybird markings', () => {
    const plan = bugPlan('ladybird');
    const rings = plan.segments.find((s) => s.name === 'elytronR').stations;
    const { points } = rings[Math.floor(rings.length / 2)];
    expect(Math.abs(points.front[0])).toBeLessThan(.03 * Math.max(...Object.values(points).map(([x]) => x)));
    const mesh = compileLayered(expandPlan(plan));
    expect(Object.values(mesh.parts.elytronR.groups)).toContain('Spot');
  });

  it.each(['tortoise', 'pondTurtle', 'seaTurtle'])('%s has an intact shell with integral scutes', (id) => {
    const mesh = compileLayered(expandPlan(speciesPlan(id)));
    expect(auditLayered(mesh).torso.pass).toBe(true);
    expect(Object.values(mesh.parts.torso.groups)).toEqual(expect.arrayContaining(['ShellSeam', 'ShellEdge', 'ShellCentre', 'Belly']));
  }, 30000);
});
