import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import { buildExplanation } from './explain.js';
describe('offline study', () => {
  it('separates direction and treatment from measurements', () => {
    const base = { topic: 'pendulum' };
    const a = buildExplanation(base);
    expect(buildExplanation(base).html).toBe(a.html);
    const b = buildExplanation({ ...base, directionSeed: 18, presentationSeed: 6 });
    expect(b.studies[0].runs).toEqual(a.studies[0].runs);
    expect(b.studies[0].direction).not.toBe(a.studies[0].direction);
    expect(() => buildExplanation({ topic: '</script>' })).toThrow();
    expect(() => buildExplanation({ modelSeed: -1 })).toThrow();
  });
  it('guides, pauses on measured events, scrubs paired runs and reveals predictions', () => {
    const { html, studies } = buildExplanation({});
    const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true });
    const w = dom.window,
      $ = (q) => w.document.querySelector(q);
    let tick;
    w.requestAnimationFrame = (fn) => {
      tick = fn;
      return 1;
    };
    expect(studies[0].runs[0].event).toBeLessThan(studies[0].runs[1].event);
    expect(studies[1].runs[0].event).toBeLessThan(studies[1].runs[1].event);
    expect(studies[2].runs.map((r) => r.frames.at(-1)[2])).toEqual([0, 2]);
    expect(studies[3].runs[0].spacing).toBeGreaterThan(studies[3].runs[1].spacing);
    for (const [j, s] of studies.entries()) {
      $('select').value = j;
      $('select').onchange();
      $('#play').click();
      tick(w.performance.now() + 11000);
      expect(+$('input').value).toBe(s.runs[0].event);
      expect($('#play').textContent).toBe('Play');
      $('#focus').click();
      $('#b').click();
      $('#guess button').click();
      expect($('article').children.length).toBe(2);
      expect($('[role=status]').textContent).toContain('→');
      $('input').value = 10;
      $('input').oninput();
      expect($('article').innerHTML).not.toMatch(/NaN|undefined|Infinity/);
      $('#reset').click();
      expect(+$('input').value).toBe(0);
      $('#play').click();
    }
    w.close();
  }, 30000);
});
