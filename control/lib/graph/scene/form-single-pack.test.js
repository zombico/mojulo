import { describe, it, expect } from 'vitest';
import { emitThreeWorld } from './scene-three.js';

// A FORM PAGE SHIPS ONE MAP (scene-three.js `formDrops`): the form render (gen-7) draws the land, its plants and its far
// land in place of the painted groups it hides, so those groups are not sent at all (they were drawn until the form was
// up, then hidden); the stamped plants among the repeats too; what stays is sent as it was, and a page with no form land
// is as it was. The form land is the page's ground: the free walk joins its meshes once it is up.

const quad = (group, x) => ({ group, corners: [[x, 0, 0], [x + 1, 0, 0], [x + 1, 1, 0], [x, 1, 0]], fill: '#808080' });
const LAND = { light: { sun: [] }, box: [[0, 1], [0, 1], [0, 1]], sun: [0, 0, 1], ranges: [], hides: ['isekai:ground', 'isekai:trees:oak'], far: ['isekai:ridge'], layers: { keys: [] }, dress: {} };
const faces = [quad('isekai:ground', 0), quad('isekai:ridge', 2), quad('play:cover', 4)];
const repeats = [{ template: [quad('x', 0)], transforms: [{ pos: [8, 0, 0] }], group: 'isekai:trees:oak' }, { template: [quad('x', 0)], transforms: [{ pos: [9, 0, 0] }], group: 'play:crate' }];
const sent = (html, name) => html.includes(`"name":"${name}"`);

describe('a form page ships one map', () => {
  it('sends none of the painted groups the form draws in its place, nor its far ring, nor its stamped plants; the rest as it was', () => {
    const page = emitThreeWorld({ faces, repeats, form: { land: LAND } });
    expect(sent(page, 'isekai:ground')).toBe(false);
    expect(sent(page, 'isekai:ridge')).toBe(false);
    expect(sent(page, 'isekai:trees:oak')).toBe(false);
    expect(sent(page, 'play:cover')).toBe(true);
    expect(sent(page, 'play:crate')).toBe(true);
    // (a page with no form land, a paint page: every group sent)
    const paint = emitThreeWorld({ faces, repeats });
    for (const g of ['isekai:ground', 'isekai:ridge', 'isekai:trees:oak', 'play:cover']) expect(sent(paint, g)).toBe(true);
  });

  it('the free walk stands on the form land once it is up; a paint page\'s walk as it was', () => {
    expect(emitThreeWorld({ faces, form: { land: LAND }, walk: true })).toContain('walkDown.intersectObjects(__walkOn(), false)');
    const paint = emitThreeWorld({ faces, walk: true });
    expect(paint).toContain('walkDown.intersectObjects(walkColliders, false)');
    expect(paint).not.toContain('__walkOn');
  });
});
