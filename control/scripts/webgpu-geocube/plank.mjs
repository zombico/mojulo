// Optional base-colour replacement for the original Mojulo floor material.
// Validate both the name and the embedded image. An edited GLB keeps its artist's map.
import { plankPalette } from '../../lib/graph/finishes/plank-field.js';

export function packedPlank(gltf, bin, material) {
  const prefix = 'floor:skin:';
  if (!material.name?.startsWith(prefix) || (material.alphaMode ?? 'OPAQUE') !== 'OPAQUE') return null;
  const tex = material.pbrMetallicRoughness?.baseColorTexture;
  if (!tex || tex.extensions || tex.texCoord) return null;
  const source = gltf.textures[tex.index];
  if (!source || source.extensions) return null;
  const sampler = gltf.samplers?.[source.sampler];
  if (sampler && ((sampler.wrapS ?? 10497) !== 10497 || (sampler.wrapT ?? 10497) !== 10497 ||
      sampler.magFilter != null || sampler.minFilter != null)) return null;
  const image = gltf.images[source.source];
  if (!image || image.mimeType !== 'image/png' || image.bufferView == null) return null;
  const view = gltf.bufferViews[image.bufferView], start = view.byteOffset ?? 0;
  const bytes = bin.subarray(start, start + view.byteLength);
  const palette = plankPalette(material.name.slice(prefix.length), 'data:image/png;base64,' + bytes.toString('base64'));
  // RGB24 is exactly representable in a float32, including 0xffffff.
  return palette?.map(([r, g, b]) => (Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255)) ?? null;
}
