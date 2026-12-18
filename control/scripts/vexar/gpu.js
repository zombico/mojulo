import * as THREE from '../../public/vendor/three/three.module.min.js';
import { createHouseRenderer } from '../../lib/graph/scene/house-renderer.js';
import { vistaWGSL } from './vista.js';

export function native(canvas, scene, grains, rows) {
  return createHouseRenderer(THREE, canvas, scene, grains, rows, {
    sandOrigin: [-0.1, 1.08, -0.3],
    wear: window.fixture.wear,
    vista: vistaWGSL,
    onError: (message) => {
      document.querySelector('#error').textContent = message;
    },
  });
}
