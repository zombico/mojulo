#!/usr/bin/env node
// Generate a deterministic, offline hard-surface comparison. No images or assets are required.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
import { bevelBoxFaces } from '../lib/graph/form/bevel-box.js';
import { applyHardSurface, hardSurfaceShot } from '../lib/graph/materials/hard-surface.js';
import { emitThreeWorld } from '../lib/graph/scene/scene-three.js';

const args = process.argv.slice(2);
const capture = args.includes('--capture');
const output = resolve(args.find((arg) => arg !== '--capture') || 'hard-surface-proof');
mkdirSync(output, { recursive: true });
const viewBox = { width: 960, height: 600 };
const views = [
  { name: 'Studio', pos: [4.5, -6.8, 3.8], target: [0, 0, 1.47], vfov: 32 },
  { name: 'Bevel close', pos: [-2.4, -5.0, 3.65], target: [-0.36, -0.56, 1.57], vfov: 31 },
];
const camera = ({ name, pos, target, vfov }) => ({
  name,
  worldFraming: { cameraPosition: pos, lookAt: target,
    horizontalFov: 360 / Math.PI * Math.atan((viewBox.width / viewBox.height) * Math.tan(vfov * Math.PI / 360)),
    pictureCenter: [viewBox.width / 2, viewBox.height / 2] },
});
const facesFor = (segments, smooth) => {
  const faces = [];
  const box = (center, size, radius, fill, group, count = 3) => faces.push(...bevelBoxFaces({
    center, size, radius, segments: count, face: { fill, group },
  }));
  const disc = (x, z, y, radius, depth, fill, group, samples = 32) => {
    const ring = (d) => Array.from({ length: samples }, (_, i) => {
      const a = i * 2 * Math.PI / samples;
      return [x + radius * Math.cos(a), d, z + radius * Math.sin(a)];
    });
    const a = ring(y), b = ring(y - depth);
    faces.push({ corners: b, group, fill });
    if (depth) for (let i = 0; i < samples; i++) {
      const j = (i + 1) % samples;
      faces.push({ corners: [a[i], a[j], b[j], b[i]], group, fill });
    }
  };
  box([0, 0, 1.34], [3.8, 1.48, 2.26], 0.21, '#87915f', 'case', segments);
  box([0, 0.52, 1.34], [3.78, 0.42, 2.19], 0.16, '#4e5649', 'rear', segments);
  box([0, -0.741, 1.34], [3.48, 0.16, 1.94], 0.07, '#687651', 'panel');
  for (const x of [-1.36, 1.36]) {
    box([x, 0, .1], [.52, 1.22, .19], .07, '#353839', 'feet');
    box([x * .48, .06, 2.53], [.31, .35, .15], .045, '#303434', 'feet');
  }
  box([0, .06, 2.68], [1.67, .25, .16], .062, '#4c5145', 'feet');
  box([-0.93, -.855, 1.33], [1.29, .105, 1.44], .05, '#414746', 'trim');
  box([-0.93, -.918, 1.33], [1.18, .07, 1.33], .03, '#252a29', 'grille');
  for (let row = 0; row < 13; row++) for (let col = 0; col < 11; col++) {
    const x = -1.44 + col * .102 + (row % 2) * .032, z = .75 + row * .095;
    if (x > -.40 || ((row === 0 || row === 12) && (col === 0 || col > 9))) continue;
    disc(x, z, -.957, .029, 0, '#101313', 'grille', 8);
  }
  box([.81, -.873, 1.78], [1.61, .12, .53], .042, '#323735', 'trim');
  box([.81, -.949, 1.78], [1.38, .038, .35], .014, '#595d49', 'window');
  for (let i = 0; i < 25; i++) {
    box([.20 + i * .052, -.970, 1.79], [.012, .003, (i % 4 === 0) ? .125 : .057], 0, '#dfdab2', 'marks');
  }
  box([.88, -.979, 1.78], [.019, .005, .22], 0, '#e48841', 'marks');
  for (const [x, r] of [[.53, .18], [1.25, .26]]) {
    disc(x, .96, -.838, r + .036, .07, '#a5a193', 'trim');
    disc(x, .96, -.913, r, .17, '#4b4d48', 'rear');
    disc(x, .96, -1.084, r - .025, .023, '#9f9d8d', 'trim');
    box([x, -1.112, .96 + r * .59], [.031, .012, .061], .009, '#dc9d56', 'marks');
    for (let k = 0; k < 24; k++) {
      const a = k * Math.PI / 12;
      disc(x + Math.cos(a) * (r - .015), .96 + Math.sin(a) * (r - .015), -.958, .018, .12, '#5f615b', 'rear', 6);
    }
  }
  for (const x of [-1.58, 1.58]) for (const z of [.48, 2.17]) {
    disc(x, z, -.834, .055, .04, '#aca99d', 'trim', 14);
    box([x, -.875, z], [.062, .007, .014], 0, '#41443c', 'marks');
  }
  const ground = (ex, ey) => [[-ex, -ey, 0], [ex, -ey, 0], [ex, ey, 0], [-ex, ey, 0]];
  faces.push({ corners: ground(28, 28), fill: '#303436', group: 'floor' });
  // Explicit contact plane used only when the finish profile is shown.
  return { geometry: faces.map((f) => smooth ? f : { ...f, cornerNormals: undefined }),
    grounding: { corners: ground(2.55, 1.14), decal: 'shadow', shadowAlpha: .7, shadowProfile: 'rim' } };
};
const names = ['faceted', 'rounded', 'finished'];
const rows = [];
for (const [i, name] of names.entries()) {
  const { geometry, grounding } = facesFor(i === 0 ? 2 : 5, i !== 0);
  const light = hardSurfaceShot('studio').light;
  // Same native gloss across the first two views isolates edge geometry + normals.
  const comparo = applyHardSurface(geometry, {
    finishes: i === 2 ? { case: 'enamel', panel: 'matte', rear: 'matte', trim: 'brushed',
      grille: 'matte', feet: 'rubber', window: 'glass' } : { case: 'enamel' },
    shot: 'studio', shade: true,
  });
  const faces = i === 2 ? [...comparo.faces, grounding] : comparo.faces;
  writeFileSync(join(output, name + '.html'), emitThreeWorld({ faces, viewBox, cameras: views.map(camera),
    light, title: 'Field receiver: ' + name, inline: true, capture, hud: !capture,
    bg: '#303436', decollide: false }));
  const corners = JSON.stringify(geometry.map((f) => f.corners));
  rows.push({ name, faces: geometry.length, positionSha256: createHash('sha256').update(corners).digest('hex') });
}
writeFileSync(join(output, 'manifest.json'), JSON.stringify({ views, rows }, null, 2) + '\n');
console.log(output);
