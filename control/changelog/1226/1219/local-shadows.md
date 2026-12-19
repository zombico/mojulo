### Local shadows for WebGPU scenes

Standalone GeoCube exports can opt into static point-light shadows through the last argument of writePage. Custom renderers can import the depth cache and WGSL visibility function from lib/graph/scene/webgpu-local-shadows.js. See the adjacent usage guide for coordinate frames, memory cost and limits.
