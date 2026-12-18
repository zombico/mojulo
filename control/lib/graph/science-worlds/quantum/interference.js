import { QUANTUM_LAW } from './laws.js';

// Keep the aperture width, incident packet, grid and random stream fixed.
export function slitModel(separation) {
  if (!Number.isFinite(separation) || separation < 3 || separation > 6.75)
    throw Error('Double-slit separation must be 3–6.75 nm.');
  const model = structuredClone(QUANTUM_LAW.slits.example);
  model.laws[0].separation = separation + ' nm';
  return { ...model, seed: 17, detections: 2000 };
}
