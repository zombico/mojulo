// From control/ run node ../docs/studies/realistic-figures/foot-contact.mjs 81 82 83 84
// Isolate figure geometry under the same gait plan. Report bone and skin
// minima separately so a planted toe cannot mask a sole below the ground.
import assert from 'node:assert/strict';
import { registerMojuloLoader } from '../../../control/scripts/register-loader.mjs';
await registerMojuloLoader();
const { expandLayeredManifest, heroRecord, validateHeroSpec } = await import('@/lib/mcp/tools/layered.js');
const { validateRig, bindLayered, skinLayered, boneFrames, rigNodesAt } = await import('@/lib/graph/polygonizer/station-loft-rig.js');
const { compileLayered } = await import('@/lib/graph/polygonizer/station-loft.js');
const { motionPlan, locomotionClips } = await import('@/lib/graph/polygonizer/hero-motion.js');

const plan = motionPlan({ walk: true, jog: true, sprint: true, walkStop: true, jogStop: true, sprintStop: true });
const versions = process.argv.length > 2 ? process.argv.slice(2).map(Number) : [81, 82, 83, 84];
for (const laws of versions) for (const cast of ['male', 'female']) {
  const spec = { cast, form: 'realistic', physique: { from: 'athletic', laws } };
  assert.deepEqual(validateHeroSpec(spec), []);
  const { recipe } = expandLayeredManifest({ kind: 'layered', hero: heroRecord(spec) });
  const R = validateRig(recipe.rig), { clips, seconds, speeds } = locomotionClips(plan, R);
  const { shankR, footR, toesR } = recipe.parts, foot = { parts: { shankR, footR, toesR } };
  const mesh = compileLayered(foot), skin = bindLayered(mesh, foot, R);
  if (laws >= 84) {
    const joined = mesh.faceIds.filter(id => id.startsWith('shankR/ankle.'));
    assert.equal(joined.length, shankR.slots.length + footR.slots.length);
  }
  const floor = Math.min(...mesh.vertices.map(p => p[2]));
  assert(speeds.walk < speeds.jog && speeds.jog < speeds.sprint);
  for (const [gait, limit] of [['walk', 1.2], ['jog', 3.5], ['sprint', 5]]) {
    const head = [], dt = seconds[gait] / 240;
    let toe = Infinity, sole = Infinity, worst;
    for (const suffix of ['', 'Stop', 'StopLeft']) {
      const name = gait + suffix, steps = suffix ? 120 : 240;
      for (let i = 0; i < (suffix ? 121 : 240); i++) {
        const { nodes } = rigNodesAt(R, clips[name](i / steps));
        if (!suffix) head.push(nodes.headBase[2]);
        for (const { toeBase } of Object.values(R.legs)) toe = Math.min(toe, nodes[toeBase][2] - R.joints[toeBase][2]);
        const pts = skinLayered(mesh, skin, boneFrames(R, R.joints, nodes));
        for (let j = 0; j < pts.length; j++) {
          const height = pts[j][2] - floor;
          assert(Number.isFinite(height));
          if (height < sole) {
            sole = height;
            worst = { clip: name, sample: i, restPoint: mesh.vertices[j] };
          }
        }
      }
    }
    const peakG = Math.max(...head.map((z, i) => Math.abs(head[(i + 1) % 240] + head[(i + 239) % 240] - 2 * z) / (dt * dt * 9.81)));
    console.log(JSON.stringify({ cast, laws, gait, speed: speeds[gait], peakG, toeMinMm: toe * 1000, rightSoleMinMm: sole * 1000, worst }));
    assert(peakG < limit && toe >= -1e-6);
    if (laws >= 82) assert(sole >= -0.0005, `${cast} ${gait} right sole fell more than half a millimetre below rest`);
  }
}
