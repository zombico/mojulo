import { skinTrack } from './webgpu-cast.js';
import { IDENT, mul4, trsMatrix } from './scene-gltf-read.js';

// Snapshot a Mojulo level skin at the handoff's clock zero. Leave the entity
// wrapper on the instance so the pack stays in the viewer's Z-up coordinates.
export function standSkin(json, read, parent, wrapper, skinIndex, stands) {
  const skin = json.skins[skinIndex];
  // A level may rename the wrapper to entity:<id>. The skin keeps the figure id.
  const figure = skin.name.replace(/:skin$/, '');
  const clip = stands?.[figure] ?? null;
  const animation = clip && json.animations?.find(a => a.name === clip);
  if (clip && !animation) throw Error('Missing figure stand ' + clip);
  const pose = new Map();
  for (const { sampler, target } of animation?.channels ?? []) {
    const { node, path } = target;
    const output = read(animation.samplers[sampler].output);
    const width = path === 'weights' ? json.meshes[json.nodes[node].mesh].weights.length : path === 'rotation' ? 4 : 3;
    if (!pose.has(node)) pose.set(node, { ...json.nodes[node] });
    pose.get(node)[path] = output.subarray(0, width);
  }
  const world = new Map([[wrapper, IDENT]]);
  function joint(i) {
    if (world.has(i)) return world.get(i);
    if (!parent.has(i)) throw Error('Joint outside figure ' + figure);
    const matrix = mul4(joint(parent.get(i)), trsMatrix(pose.get(i) ?? json.nodes[i]));
    world.set(i, matrix);
    return matrix;
  }
  const inverse = skin.inverseBindMatrices == null ? null : read(skin.inverseBindMatrices);
  const palette = skin.joints.map((id, i) => mul4(joint(id), inverse ? inverse.subarray(i * 16, i * 16 + 16) : IDENT));

  const track = skinTrack(json, read, parent, wrapper, skin, animation, inverse);
  const blocks = [];
  function deform(node, primitive, positions, normals) {
    const mesh = json.meshes[json.nodes[node].mesh];
    const morph = (pose.get(node) ?? json.nodes[node]).weights ?? mesh.weights;
    // Expressions and joint correctives are deltas in bind space.
    for (const [i, target] of (primitive.targets ?? []).entries()) {
      if (!morph?.[i]) continue;
      for (const [attr, stream] of [['POSITION', positions], ['NORMAL', normals]]) {
        if (!stream || target[attr] == null) continue;
        const delta = read(target[attr]);
        for (let k = 0; k < stream.length; k++) stream[k] += morph[i] * delta[k];
      }
    }
    const joints = read(primitive.attributes.JOINTS_0), weights = read(primitive.attributes.WEIGHTS_0);
    const bind = track && { positions:positions.slice(), normals:normals?.slice(), joints, weights };
    const blend = new Float64Array(16);
    for (let v = 0; v < positions.length / 3; v++) {
      blend.fill(0);
      for (let k = 4 * v; k < 4 * v + 4; k++) {
        if (!weights[k]) continue;
        const m = palette[joints[k]];
        for (let c = 0; c < 16; c++) blend[c] += weights[k] * m[c];
      }
      if (!blend[15]) throw Error('Unweighted vertex in ' + figure);
      const p = v * 3, x = positions[p], y = positions[p + 1], z = positions[p + 2];
      for (let c = 0; c < 3; c++) positions[p + c] = (blend[c] * x + blend[4+c] * y + blend[8+c] * z + blend[12+c]) / blend[15];
      if (!normals) continue;
      const nx = normals[p], ny = normals[p+1], nz = normals[p+2];
      for (let c = 0; c < 3; c++) normals[p+c] = blend[c] * nx + blend[4+c] * ny + blend[8+c] * nz;
      const length = Math.hypot(normals[p], normals[p+1], normals[p+2]) || 1;
      for (let c = 0; c < 3; c++) normals[p+c] /= length;
    }
    return bind;
  }
  return { figure, clip, deform, track, blocks };
}
