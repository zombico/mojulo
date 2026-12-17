import { planPulsarScene } from '../../views/science/pulsar-view.js';
import { alignment } from './pulse.js';

// Match the WebGPU reset camera. Phase is angular, with no time calibration.
export function samplePulsar(recipe, every = 1) {
  const { stats, raymarch } = planPulsarScene(recipe);
  const tilt = raymarch.customUniforms.uObliquity;
  const rad = Math.PI / 180;
  const read = phase => alignment(phase * rad, tilt, stats.inclination * rad, 0);
  const step = Math.max(1, Math.floor(Number(every)) || 1);
  const samples = [];
  for (let phase = 0; phase <= 360; phase += step) {
    samples.push({ phase, alignment: read(phase) });
  }
  // For nonnegative tilt and inclination below pi/2 the positive pole
  // reaches the largest absolute dot product at a quarter turn.
  return {
    kind: 'pulsar-view', scenario: stats.scenario, tier: 'geometry',
    inclination: stats.inclination, obliquity: tilt / rad, azimuth: 0,
    units: { inclination: 'deg', obliquity: 'deg', azimuth: 'deg', phase: 'deg', alignment: 'dimensionless', peakAlignment: 'dimensionless' },
    peakAlignment: read(90),
    limit: 'Absolute magnetic axis alignment over one rotation. No measured flux, pulse timing or detection threshold.',
    series: [{ name: 'alignment', label: 'Pole alignment', count: samples.length, samples }],
  };
}
