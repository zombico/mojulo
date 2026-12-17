// glTF defaults apply to missing factors. A missing map multiplies by white.
// Keep the texture references separate even when the writer packs them together.
export function materialInputs(material, image) {
  const p = material.pbrMetallicRoughness || {};
  const texture = (info) => info ? image(info.index) : null;
  return {
    version: 1,
    ...(material.extras?.mojulo?.fabric ? { fabric: material.extras.mojulo.fabric } : {}),
    metallic: p.metallicFactor ?? 1,
    roughness: p.roughnessFactor ?? 1,
    metallicRoughness: texture(p.metallicRoughnessTexture),
    occlusion: texture(material.occlusionTexture),
    occlusionStrength: material.occlusionTexture?.strength ?? 1,
    normalScale: material.normalTexture?.scale ?? 1,
    emissiveStrength: material.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1,
  };
}
