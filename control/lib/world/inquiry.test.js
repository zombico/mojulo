import { describe, expect, it } from 'vitest';
import { inquire } from './inquiry.js';

const sample = (view, options) => inquire({ study: 'monthly', view, ...options });
const source = () => sample('source').study;

describe('selective concept inquiry', () => {
  it('keeps analyst guidance in explicit help and out of every result', () => {
    const help = inquire({});
    expect(JSON.stringify(help).length).toBeLessThan(1000);
    expect(help.review).toContain('Sensitivity cannot establish cause');
    expect(help.output).toContain('Graphics are optional');
    expect(help.replay).toContain('preserve earlier results');
    for (const result of [
      inquire(help.example.inquiry), sample('evidence'), sample('causes'), sample('actions'),
      sample('test', { input: 'minutes', action: 'streamline' }), sample('source'),
    ]) {
      for (const key of ['review', 'output', 'replay']) expect(result).not.toHaveProperty(key);
    }
  });

  it('reconciles synthetic reports and returns only the requested evidence', () => {
    const summary = sample();
    expect(summary).toMatchObject({ synthetic: true, change: -2000, reportedMinusModel: [0, 0] });
    expect(JSON.stringify(summary)).not.toMatch(/minutes|shift|streamline|trace/);
    expect(sample('evidence', { input: 'minutes' }).reading).toEqual([12, 18, 'Warehouse · handling minutes per order']);
    const study = source();
    study.reported[1] += 25;
    expect(inquire({ study }).reportedMinusModel).toEqual([0, 25]);
    expect(sample().change).toBe(-2000);
    expect(sample('evidence').reading.slice(0, 2)).toEqual([20000, 18000]);
    expect(inquire({ study }).views).not.toContain('source');
    expect(inquire({ study }).synthetic).toBe(true);
  });

  it('keeps possible drivers and proposed interventions independent until paired', () => {
    const study = source();
    delete study.actions;
    const causes = inquire({ study, view: 'causes' });
    expect(causes.effects.map(e => e.delta)).toEqual([-1800, 2400, 3600]);
    expect(JSON.stringify(causes)).not.toMatch(/streamline|addShift/);
    const fresh = source();
    const original = inquire({ study: fresh, view: 'actions' });
    fresh.inputs.minutes[0] = 5;
    expect(inquire({ study: fresh, view: 'actions' })).toEqual(original);
    expect(sample('actions').effects.map(e => e.delta)).toEqual([640, 900]);
    expect(sample('test', { input: 'minutes', action: 'streamline' })).toMatchObject({
      current: { unchanged: 18000, acted: 18900 }, priorInputOnly: { unchanged: 21600, acted: 20700 },
    });
    expect(sample('causes', { input: 'unitCost' }).effects).toHaveLength(1);
  });

  it('reuses a supplied model without assuming money, months or a preferred direction', () => {
    const study = {
      metric: 'remaining', unit: 'jobs', reported: [2, 5, 'Queue'],
      inputs: { arrivals: [3, 6, 'Intake'] },
      model: { initial: { remaining: 0, capacity: 1 }, next: { remaining: ['-', 'arrivals', 'capacity'] }, steps: 1 },
      actions: { pair: { capacity: 2 } },
    };
    expect(inquire({ study })).toMatchObject({ synthetic: null, change: 3, reportedMinusModel: [0, 0] });
    expect(inquire({ study, view: 'actions' }).effects).toEqual([{ action: 'pair', delta: -1 }]);
    expect(study.model.initial.capacity).toBe(1);
  });

  it('rejects silent substitutions, malformed reports and interventions that rewrite evidence', () => {
    for (const query of [null, { study: 'unknown' }, { study: 'monthly', view: 'other' },
      { study: 'monthly', view: 'test', input: 'minutes' }, { study: 'monthly', view: 'evidence', input: 'constructor' },
      { study: { ...source(), reported: [1, null] } }, { study: { ...source(), inputs: { gross: [1, 2, 'Sales'] } } },
    ]) expect(() => inquire(query)).toThrow();
    for (const key of ['orders', 'contribution', 'missing']) {
      const study = { ...source(), actions: { rewrite: { [key]: 0 } } };
      expect(() => inquire({ study, view: 'actions' })).toThrow(/controls/);
    }
  });
});
