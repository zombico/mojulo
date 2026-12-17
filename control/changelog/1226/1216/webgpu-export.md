### WebGPU scene export

Use `mojulo call export_model --ref <saved-ref> --format webgpu` to write a standalone HTML viewer and recipe for a saved scene. GeoCity water uses the baked lake elevation, with a distance map where sand, riprap and quay walls intersect it. Static stage rooms with lamps can bake indirect light. The viewer requires WebGPU and omits skinned figures.
