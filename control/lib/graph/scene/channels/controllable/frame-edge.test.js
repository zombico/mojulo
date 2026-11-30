// A FRAME'S EDGE ON THE PAGE (frame-edge.js): every frame's figure carries its forearm blade (assault-frame/figure.js
// `edge`); the page hangs it off that bone, folded, out as far as the rule's `edgeOut` says, its sweep lit through the
// cut (`edgeSwing`), and folded again.
import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { frameEdgeScript } from './frame-edge.js';
import { frameFigure } from '../../../assault-frame/figure.js';
import { STOCK } from '../../../assault-frame/parts.js';

describe('a frame\'s edge on the page', () => {
  it('is on the figure: on its right forearm\'s bone, forward along the arm, its length a share of the frame\'s height', () => {
    const F = frameFigure({ build: Object.keys(STOCK)[0] });
    expect(F.edge.bone).toBe('armLowR');
    expect(F.edge.dir).toEqual([0, 1, 0]);
    expect(F.edge.len).toBeGreaterThan(F.figH * 0.3);
    expect(F.edge.len).toBeLessThan(F.figH * 0.6);
  });

  it('is folded till the frame cuts, out as far as the rule says, its sweep lit across the cut', async () => {
    const THREE = await import(pathToFileURL(path.join(process.cwd(), 'public/vendor/three/three.module.min.js')).href);
    const src = frameEdgeScript();
    const api = new Function('THREE', `${src}; return { __edgeBuild, __edgeStep };`)(THREE);
    const group = new THREE.Group(), bone = new THREE.Object3D(); group.add(bone);
    const E = api.__edgeBuild({ bone: 'armLowR', local: [1.6, 3.9, 3.9], dir: [0, 1, 0], len: 3.1, width: 0.34 }, bone, group, 7.5);
    api.__edgeStep(E, {});
    expect(E.holder.visible).toBe(false);
    api.__edgeStep(E, { edgeOut: 0.5, edgeSwing: 0 });
    expect(E.holder.visible).toBe(true);
    expect(E.holder.scale.y).toBeCloseTo(0.5, 5);
    expect(E.sweep.visible).toBe(false);
    api.__edgeStep(E, { edgeOut: 1, edgeSwing: 0.5 });
    expect(E.holder.scale.y).toBe(1);
    expect(E.sweep.material.opacity).toBeGreaterThan(0.5);
    api.__edgeStep(E, { edgeOut: 0, edgeSwing: 0 });
    expect(E.holder.visible).toBe(false);
    expect(E.sweep.visible).toBe(false);
    // (no footing, never a target: neither the blade nor its sweep is met by a ray)
    const hits = [];
    E.blade.raycast(new THREE.Raycaster(), hits); E.sweep.raycast(new THREE.Raycaster(), hits);
    expect(hits).toEqual([]);
  });
});
