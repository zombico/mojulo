import { describe, expect, it } from 'vitest';
import { FRONT_CARDS } from '../playscape/ui/front-cards/loader.js';
import { readFrontStage } from './front-stage.js';
import { directCard, stageSource } from './title-direction.js';
import { stageConfig, stageCss, playStageRuntime } from './front-stage-page.js';

const card = FRONT_CARDS['hero-pose'];
const direction = { style: 'arcade', focus: [.22, .56] };
describe('stage direction', () => {
  it('leaves the original card and exported script alone without a direction', () => {
    expect(directCard(card)).toBe(card);
    expect(stageSource(playStageRuntime, card, true)).toBe(playStageRuntime.toString());
    expect(stageCss(card, { background: true })).not.toContain('--st-shade');
  });
  it('accepts closed looks and finite normalized coordinates only', () => {
    const errors = (d) => readFrontStage({ composition: card.id, direction: d });
    expect(errors(direction)).toEqual([]);
    for (const d of [null, {}, { style: 'bogus' }, { ...direction, color: 'red' }, ...[[NaN, 0], [0], [1, 2], ['0', 1]].map(focus => ({ ...direction, focus }))]) expect(errors(d)).not.toEqual([]);
  });
  it('places the reading area opposite the picture and uses one layout for measurements and CSS', () => {
    const D = directCard(card, direction, true);
    const css = stageCss(D, { mana: true, background: true });
    const config = stageConfig(D, [], { title: 'Race' });
    expect(config.frames.wide.title.box).toEqual([52, 20, 42, 27]);
    expect(css).toContain('left:52%;top:20%;width:42%;height:27%');
    expect(css).toContain('270deg');
    expect(css).toContain('data-st=focus');
    expect(card.frames.wide.title.box[0]).toBe(4);
    expect(stageSource(playStageRuntime, D, true)).toContain('getImageData');
  });
  it('respects the plate slot when the picture is absent', () => {
    for (const style of ['adventure', 'terminal', 'arcade']) {
      const D = directCard(card, { ...direction, style }, false);
      expect(D.frames.wide.title.align).toBe('start');
      expect(D.frames.wide.subjects).toEqual(card.frames.wide.subjects);
      expect(stageSource(playStageRuntime, D, false)).toBe(playStageRuntime.toString());
      expect(stageCss(D, { mana: true })).toContain('mask-image');
    }
  });
});

it('samples a directed picture and keeps the crop when a local browser denies canvas reads', async () => {
  const { runInNewContext } = await import('node:vm');
  const D = directCard(card, direction, true);
  const source = stageSource(() => ({}), D, true);
  const values = {};
  const style = { setProperty: (k, v) => { values[k] = v; }, removeProperty: (k) => { delete values[k]; } };
  let resize, sample = 255, ink = 255;
  const ctx = {
    clearRect() {}, drawImage() {},
    getImageData() {
      if (sample === null) throw new Error('local file');
      return { data: new Uint8Array(32 * 32 * 4).fill(sample) };
    },
  };
  const env = {
    innerWidth: 1280, innerHeight: 720,
    window: { addEventListener: (_, callback) => { resize = callback; } },
    document: { querySelector: () => ({ style }), createElement: () => ({ getContext: () => ctx }) },
    getComputedStyle: () => ({ color: `rgb(${ink},${ink},${ink})` }),
    Image: class { width = 1280; height = 720; set src(_) { this.onload(); } },
  };
  runInNewContext(`(${source})({stage:{background:'demo.png'}})`, env);
  expect(values['--st-shade']).toBe('90%');
  sample = 0;
  resize();
  expect(values['--st-shade']).toBe('26%');
  ink = 0;
  resize();
  expect(values['--st-shade']).toBe('90%');
  sample = null;
  env.innerWidth = 360;
  resize();
  expect(values['--st-shade']).toBeUndefined();
  expect(style.backgroundPosition).toMatch(/^center,-/);
});
