import { expect, it } from 'vitest';
import { emitThreeWorld } from './scene-three.js';

const corners = [[-4,-4,0],[4,-4,0],[4,4,0],[-4,4,0]];
const sceneOptions = { faces: [{ corners, fill: '#384659' }], haze: { color: '#97abcd', density: .02 }, hazeHeight: 2 };
function bindHaze(wetRoad, scene, camera) {
  const html = emitThreeWorld({ ...sceneOptions, wetRoad });
  const source = html.match(/\{\n  const HH = [\s\S]*?\n\};?\n?\}/)?.[0]
    ?? html.match(/\{\n  const HH = [\s\S]*?\n  \};\n\}/)?.[0];
  expect(source).toBeTruthy();
  new Function('scene', 'camera', source)(scene, camera);
}

it('the wet-road mirror reuses main-eye altitude haze without overwriting it', () => {
  const camera = { position: { z: 3 } }, mirror = { position: { z: -2.96 } };
  const scene = { fog: { isFogExp2: true, density: .02 } };
  bindHaze({ quads: [corners] }, scene, camera);
  scene.onBeforeRender(null, scene, camera, null);
  expect(scene.fog.density).toBeCloseTo(.008);
  scene.onBeforeRender(null, scene, mirror, {});
  expect(scene.fog.density).toBeCloseTo(.008);
  // The next weather tick may thicken the base; don't compound the height falloff.
  scene.fog.density = .04;
  scene.onBeforeRender(null, scene, camera, null);
  scene.onBeforeRender(null, scene, mirror, {});
  expect(scene.fog.density).toBeCloseTo(.016);
  scene.onBeforeRender(null, scene, camera, null);
  expect(scene.fog.density).toBeCloseTo(.016);
});
