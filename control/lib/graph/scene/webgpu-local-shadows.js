// Static indexed geometry. Positions and lights use the same coordinate frame.
// Keep this function self-contained so standalone pages can embed it.
export function createLocalShadowMap({
  device, lights, vertices, indices, instances, draws,
  dynamic = false, resolution = 192, stride = 28, positionOffset = 0, indexFormat = 'uint32',
}) {
  const layers = lights.length * 6
  if (!layers || layers > device.limits.maxTextureArrayLayers ||
      !Number.isInteger(resolution) || resolution < 1 || resolution > device.limits.maxTextureDimension2D)
    throw new RangeError('Invalid local shadow map dimensions')
  for (const light of lights) {
    if (light?.length !== 3 || !Array.from(light).every(Number.isFinite))
      throw new TypeError('Expected a finite xyz position for each light')
  }

  const step = Math.max(16, device.limits.minUniformBufferOffsetAlignment)
  const poses = new Float32Array(layers * step / 4)
  for (let layer = 0; layer < layers; layer++)
    poses.set([...lights[Math.floor(layer / 6)], layer % 6], layer * step / 4)

  const module = device.createShaderModule({ code: `
    @group(0) @binding(0) var<uniform> light: vec4f;
    ${instances ? `
    struct Transform { p: vec4f, q: vec4f, s: vec4f }
    @group(0) @binding(1) var<storage,read> transforms: array<Transform>;
    fn worldPoint(p: vec3f, i: u32) -> vec3f {
      let t = transforms[i];
      let v = p * t.s.xyz;
      return t.p.xyz + v + 2. * cross(t.q.xyz, cross(t.q.xyz, v) + t.q.w * v);
    }` : ''}
    @vertex fn localCast(@location(0) p: vec3f, @builtin(instance_index) i: u32) -> @builtin(position) vec4f {
      let d = ${instances ? 'worldPoint(p, i)' : 'p'} - light.xyz;
      let face = u32(light.w);
      let axis = face / 2u;
      let depth = d[axis] * select(1., -1., face % 2u == 1u);
      let xy = vec2f(d[(axis+1u)%3u], d[(axis+2u)%3u]);
      return vec4f(xy, depth - .055, depth);
    }` })
  const pipeline = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module, entryPoint: 'localCast', buffers: [{
      arrayStride: stride, attributes: [{ shaderLocation: 0, offset: positionOffset, format: 'float32x3' }],
    }] },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less',
      depthBias: 1, depthBiasSlopeScale: 1.2 },
  })
  const texture = device.createTexture({
    label: 'Local light depth', size: [resolution, resolution, layers], format: 'depth24plus',
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
  })
  const uniforms = device.createBuffer({ size: poses.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
  try {
    device.queue.writeBuffer(uniforms, 0, poses)
    const layout = pipeline.getBindGroupLayout(0)
    const faces = Array.from({length:layers},(_,layer)=>{
      const view = texture.createView({ dimension:'2d', baseArrayLayer:layer, arrayLayerCount:1 })
      const entries = [{ binding:0, resource:{ buffer:uniforms, offset:layer*step, size:16 } }]
      if(instances) entries.push({binding:1,resource:{buffer:instances}})
      return {view,group:device.createBindGroup({layout,entries})}
    })
    function refresh(){
      const encoder = device.createCommandEncoder()
      for (const {view,group} of faces) {
        const pass = encoder.beginRenderPass({colorAttachments:[],depthStencilAttachment:{
          view,depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'store',
        }})
        pass.setPipeline(pipeline)
        pass.setBindGroup(0,group)
        pass.setVertexBuffer(0, vertices)
        pass.setIndexBuffer(indices, indexFormat)
        for (const d of draws) if(!d.hidden)
          pass.drawIndexed(d.indexCount,d.count??1,d.firstIndex??0,d.baseVertex??0,d.first??0)
        pass.end()
      }
      device.queue.submit([encoder.finish()])
    }
    refresh()
    const view=texture.createView({dimension:'2d-array'})
    if(!dynamic) uniforms.destroy()
    return {texture,view,...(dynamic?{refresh}:{}),destroy(){
      if(dynamic) uniforms.destroy()
      texture.destroy()
    }}
  } catch (error) {
    uniforms.destroy()
    texture.destroy()
    throw error
  }
}

// Match the dominant face and the WebGPU viewport Y flip of localCast.
export const localShadowWGSL = /* wgsl */ `
fn pointVisibility(atlas: texture_depth_2d_array, cmp: sampler_comparison,
                   delta: vec3f, normal: vec3f, id: i32) -> f32 {
  let pixel = 1. / f32(textureDimensions(atlas).x);
  let d = delta + normal * (.008 + 1.45 * pixel * length(delta));
  let size = abs(d);
  let axis = select(select(2u, 1u, size.y > size.z), 0u, size.x >= max(size.y, size.z));
  let z = max(size[axis], .055);
  let layer = id * 6 + i32(axis) * 2 + select(0, 1, d[axis] < 0.);
  let uv = vec2f(.5) + vec2f(.5, -.5) * vec2f(d[(axis+1u)%3u], d[(axis+2u)%3u]) / z;
  let compareZ = 1. - .055 / max(.055, z - .005);
  let tap = vec2f(.65, .65) * pixel;
  let sum = textureSampleCompareLevel(atlas, cmp, uv + tap, layer, compareZ)
          + textureSampleCompareLevel(atlas, cmp, uv - tap, layer, compareZ)
          + textureSampleCompareLevel(atlas, cmp, uv + vec2f(tap.x, -tap.y), layer, compareZ)
          + textureSampleCompareLevel(atlas, cmp, uv + vec2f(-tap.x, tap.y), layer, compareZ);
  return .25 * sum;
}`

// Standalone viewer adapter. Only mesh pipelines bind the depth array.
// Keep the other pipelines that call lamped (including grains) independent.
export function withLocalShadows(viewer, options) {
  if (!options) return viewer
  const { maxLights = 4, resolution = 192 } = options
  if (!Number.isInteger(maxLights) || maxLights < 1 || maxLights > 32 ||
      !Number.isInteger(resolution) || resolution < 16 || resolution > 512)
    throw new RangeError('Local shadows require 1–32 lights and a 16–512 pixel face')

  function replace(key, value) {
    if (viewer.split(key).length !== 2) throw Error('Missing or ambiguous local shadow hook ' + key)
    viewer = viewer.replace(key, () => value)
  }

  const shader = `
    @group(0) @binding(27) var pointDepth: texture_depth_2d_array;
    ${localShadowWGSL}
    fn localLight(p: vec3f, n: vec3f, i: u32, w: f32) -> f32 {
      if (w <= 0. || i >= textureNumLayers(pointDepth) / 6u) { return 1.; }
      return pointVisibility(pointDepth, shadowS, p - lamps[i].p.xyz, n, i32(i));
    }`
  const noop = 'fn localLight(p: vec3f, n: vec3f, i: u32, w: f32) -> f32 { return 1.; }'
  const start = 'const drawModule = device.createShaderModule('
  replace(start, `const pointCount = QS.get('localShadows') === '0' ? 0 : Math.min(${maxLights}, SC.lights.length);
const pointCode = pointCount ? ${JSON.stringify(shader)} : ${JSON.stringify(noop)};
${start}`)
  const lamped = viewer.match(/fn lamped\([\s\S]*?\n\}/)?.[0]
  if (!lamped?.includes('l += lamps[i]')) throw Error('Missing lamped shader')
  const meshLamps = lamped.replace('fn lamped(', 'fn meshLamps(')
    .replace('l += lamps[i]', 'l += localLight(p, n, i, w) * lamps[i]')
  replace(lamped, lamped + '\n${pointCode}\n' + meshLamps)
  replace('let energy = lamps[i].c.rgb * w * w', 'let energy = localLight(v.world, G, i, w) * lamps[i].c.rgb * w * w')
  viewer = viewer.replaceAll('lamped(v.world, n)', 'meshLamps(v.world, n)')

  const layout = 'const meshL0 = device.createBindGroupLayout({ entries: ['
  replace(layout, layout + `
    ...(pointCount ? [{binding:27,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:'depth',viewDimension:'2d-array'}}] : []),`)
  const group = 'const meshGroup = (uniform, reflection) => device.createBindGroup({ layout: meshL0, entries: ['
  replace(group, `
const pointMap = pointCount && (${createLocalShadowMap.toString()})({
  device, lights: SC.lights.slice(0, pointCount).map(l => l.at), resolution: ${resolution}, dynamic: ${options.dynamic===true},
  vertices: meshVB, indices: meshIB, instances: instB,
  draws: SOLID.filter(d => {
    const m = SC.materials[d.material];
    return d.first < SC.instances && m.castsLocal !== false && !m.water && !m.cloud && !m.unlit && !m.sway && !m.cutoff && !m.leaf;
  })
});
${group}
  ...(pointMap ? [{binding:27,resource:pointMap.view}] : []),`)
  return viewer
}
