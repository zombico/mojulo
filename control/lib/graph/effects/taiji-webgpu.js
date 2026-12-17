import { makeWorldTaiji, readWorldTaiji } from './world-taiji.js';

// Reuse the CPU's random stream, branch choices, bases and shear law. Each tracer
// points at its own contiguous slice of legs. Only anchors and clocks vary.
export function packTaiji(spec) {
  return packCompiledTaiji(readWorldTaiji(spec).map(field => ({field, compiled: makeWorldTaiji(field)})));
}

// Low-level packing for already compiled fields, including the isolated scaling lab.
export function packCompiledTaiji(fields) {
  const particles = [], legs = [], frames = [], roots = [];
  for (const { field, compiled } of fields) {
    const { anchor, write, segments, seeds } = compiled;
    if (!seeds.length) continue;
    const index = roots.length, first = frames.length / 16;
    roots.push({ anchor, write, start: field.start, offset: particles.length / 8, count: seeds.length });
    for (const s of segments) {
      frames.push(...s.base, s.node.height, ...s.w, first + segments.indexOf(s.parent ?? s),
        ...s.u.map(x => x * s.node.radius), 0, ...s.v.map(x => x * s.node.radius), 0);
    }
    seeds.forEach((s, i) => {
      particles.push(s.x, s.y, s.z, s.rise, s.length, legs.length / 4, s.route.length, index);
      for (const leg of s.route)
        legs.push(leg.start, leg.speed, first + segments.indexOf(leg.segment), i < field.dust ? 1 : 2);
    });
  }
  const clocks = new Float32Array(4 * roots.length);
  function update(seconds, world) {
    for (let i = 0; i < roots.length; i++) {
      const root = roots[i], t = seconds - root.start, p = root.anchor(t, world);
      if (p) clocks.set(p, 4 * i);
      clocks[4 * i + 3] = p ? t : -1;
    }
    return clocks;
  }
  return { count: particles.length / 8, roots, update, clocks,
    data: [particles, legs, frames].map(values => new Float32Array(values)) };
}

export const taijiCompute = `
struct Seed { initial: vec4f, route: vec4f }
struct Frame { base: vec4f, axis: vec4f, u: vec4f, v: vec4f }
@group(0) @binding(0) var<storage, read> seeds: array<Seed>;
@group(0) @binding(1) var<storage, read> legs: array<vec4f>;
@group(0) @binding(2) var<storage, read> frames: array<Frame>;
@group(0) @binding(3) var<storage, read> clocks: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> positions: array<vec4f>;

fn radial(frame: Frame, xy: vec2f) -> vec3f {
  return xy.x * frame.u.xyz + xy.y * frame.v.xyz;
}
@compute @workgroup_size(64)
fn stepField(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= arrayLength(&seeds)) { return; }
  let s = seeds[i].initial;
  let r = seeds[i].route;
  let clock = clocks[u32(r.w)];
  let t = clock.w;
  if (t < 0.) { positions[i] = vec4f(0.); return; }
  let d = r.x * fract(s.z + s.w * t / r.x);
  var leg = legs[u32(r.y)];
  var angle = leg.y * t;
  for (var j = 1u; j < u32(r.z); j++) {
    let next = legs[u32(r.y) + j];
    if (d < next.x) { break; }
    var elapsed = t;
    if (s.w > 0.) { elapsed = (d - next.x) / s.w; }
    angle += (next.y - leg.y) * elapsed;
    leg = next;
  }
  let frame = frames[u32(leg.z)];
  let h = d - leg.x;
  let xy = s.xy * cos(angle) + vec2f(-s.y, s.x) * sin(angle);
  let offset = mix(radial(frames[u32(frame.axis.w)], xy), radial(frame, xy),
    smoothstep(0., frame.base.w * .25, h));
  positions[i] = vec4f(clock.xyz + frame.base.xyz + offset + frame.axis.xyz * h, leg.w);
}`;

// Renderer-owned device. Encode before drawing on the same command encoder.
// One clock update per submission. Output is xyz + kind (0 hidden, 1 dust, 2 leaf).
export async function createTaijiGPU(device, spec) {
  return createPackedTaijiGPU(device, packTaiji(spec));
}

export async function createPackedTaijiGPU(device, pack, partitions = 1, shader = taijiCompute) {
  if (!pack.count) return null;
  const chunk = pack.count / partitions;
  if (!Number.isInteger(partitions) || partitions < 1 || !Number.isInteger(chunk) ||
      (partitions > 1 && (chunk * 16) % device.limits.minStorageBufferOffsetAlignment))
    throw Error('Partitions must be equal and storage-buffer aligned');
  const pipeline = await device.createComputePipelineAsync({ layout: 'auto',
    compute: { module: device.createShaderModule({ code: shader }), entryPoint: 'stepField' } });
  const U = GPUBufferUsage;
  const buffers = [];
  function allocate(size, usage) {
    const buffer = device.createBuffer({ size, usage: U.STORAGE | usage });
    buffers.push(buffer);
    return buffer;
  }
  function destroy() { for (const buffer of buffers) buffer.destroy(); }
  try {
    for (const data of pack.data) device.queue.writeBuffer(allocate(data.byteLength, U.COPY_DST), 0, data);
    const clock = allocate(pack.clocks.byteLength, U.COPY_DST);
    const positions = allocate(pack.count * 16, U.VERTEX | U.COPY_SRC);
    // Slice only the seed and output bindings. Leg and frame references stay absolute.
    const bind = (first, count) => device.createBindGroup({ layout: pipeline.getBindGroupLayout(0),
      entries: buffers.map((buffer, binding) => {
        const stride = binding === 0 ? 32 : binding === 4 ? 16 : 0;
        return { binding, resource: stride ? {buffer, offset:first*stride, size:count*stride} : {buffer} };
      }) });
    const group = bind(0,pack.count);
    const split = partitions > 1 ? Array.from({length:partitions}, (_,i)=>bind(i*chunk,chunk)) : [group];
    function encode(encoder, seconds, world, separate = false) {
      device.queue.writeBuffer(clock, 0, pack.update(seconds, world));
      const pass = encoder.beginComputePass();
      pass.setPipeline(pipeline);
      if (separate) {
        for (const part of split) {
          pass.setBindGroup(0, part);
          pass.dispatchWorkgroups(Math.ceil(chunk / 64));
        }
      } else {
        pass.setBindGroup(0, group);
        pass.dispatchWorkgroups(Math.ceil(pack.count / 64));
      }
      pass.end();
    }
    return { encode, positions, count: pack.count, destroy };
  } catch (error) {
    destroy();
    throw error;
  }
}
