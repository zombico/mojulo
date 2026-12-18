import { rigsAt } from './rig-track.js';
import { actingAt } from './acting.js';
import { lightAt } from './lighting.js';
import { sunLitFaces } from '../form/sun-light.js';
import { makeSunShadow } from '../era/sun.js';
import { decodeSrgb, encodeSrgb } from '../color-theorist/light.js';

// Pinhole above a z-up stage. Roll is the angle of world X above screen horizontal.
export function overhead({ width, height, span, altitude, roll = 0, center = [0, 0] }) {
  if (![width, height, span, altitude].every((n) => Number.isFinite(n) && n > 0) || !Number.isFinite(roll))
    throw Error('Invalid camera');
  const c = Math.cos(roll),
    s = Math.sin(roll),
    scale = (z) => ((width / span) * altitude) / (altitude - z);
  function project([x, y, z = 0]) {
    if (z >= altitude) throw Error('Point behind camera');
    x -= center[0];
    y -= center[1];
    const k = scale(z);
    return [width / 2 + k * (x * c - y * s), height / 2 - k * (x * s + y * c)];
  }
  function plane(u, v, z = 0) {
    const x = (u - width / 2) / scale(z),
      y = (height / 2 - v) / scale(z);
    return [center[0] + x * c + y * s, center[1] + y * c - x * s, z];
  }
  return { project, plane, scale };
}

// Sample a lit and a fully shaded corner with Form. Visibility is resolved per texel.
export function formStage(faces, light, { cell = 0.25 } = {}) {
  if (!(light.dir[2] > 0)) throw Error('Expected daylight above ground');
  const visible = makeSunShadow(faces, light.dir, { cell });
  const cache = new Map();
  function response(normal = [0, 0, 1]) {
    const key = normal.join(',');
    if (!cache.has(key)) {
      const face = {
        corners: [
          [0, 0, 0],
          [1, 0, 0],
          [0, 1, 0],
        ],
        normal,
        fill: '#ffffff',
      };
      const [shade, sun] = sunLitFaces([face], light, { albedo: true, lift: 0, shadow: (p) => (p[0] > 0 ? 1 : 0) })
        .faces[0].cornerLight;
      cache.set(key, [shade, sun]);
    }
    return cache.get(key);
  }
  function ground([x, y, z]) {
    const [a, b, c] = light.dir;
    return [x - (z * a) / c, y - (z * b) / c, 0];
  }
  return { visible, response, ground };
}

export function shadePass(stage, normal = [0, 0, 1]) {
  const tables = stage
    .response(normal)
    .map((rgb) =>
      rgb.map((gain) =>
        Uint8ClampedArray.from(
          { length: 256 },
          (_, i) => 255 * encodeSrgb(Math.min(1, decodeSrgb(i / 255) * gain)),
        ),
      ),
    );
  return function apply(pixels, pointAt) {
    const { width, height, data } = pixels;
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const k = 4 * (x + width * y);
        if (!data[k + 3]) continue;
        const t = tables[stage.visible(pointAt(x + 0.5, y + 0.5))];
        for (let i = 0; i < 3; i++) data[k + i] = t[i][data[k + i]];
      }
    return pixels;
  };
}

// Each draw function receives the same frame and camera. Equal depths retain authored order.
export function composite(ctx, layers, shot) {
  for (const layer of [...layers].sort((a, b) => a.depth - b.depth)) {
    if ((layer.start != null && shot.frame < layer.start) || (layer.end != null && shot.frame >= layer.end))
      continue;
    ctx.save();
    try {
      ctx.globalAlpha *= layer.opacity ?? 1;
      layer.draw(ctx, shot);
    } finally {
      ctx.restore();
    }
  }
}

// Resolve all overlapping tracks on the same half-open clock used by plan2D.
// Incomplete artwork remains visible in the return value so previewers can report it.
export function frameLayers(plan, eventId, frame) {
  const event = plan.events.find((e) => e.id === eventId);
  if (!event || !Number.isSafeInteger(frame) || frame < 0) throw Error('Invalid event or frame');
  // An event without shots has one implicit shot over its whole length: hold it to the same clock.
  if (frame >= event.frames) throw Error('Frame outside coverage');
  const assets = new Map(plan.assets.map((a) => [a.key, a]));
  const shot = event.shots?.find((s) => s.start <= frame && frame < s.end);
  if (event.shots && !shot) throw Error('Frame outside coverage');
  const keys = shot ? (shot.plate ? [shot.plate] : []) : event.keys;
  const plates = keys.map((k) => assets.get(k)).filter((a) => a.kind === 'background' || a.kind === 'pass');
  const cast = event.exposures
    .filter((x) => x.start <= frame && frame < x.end)
    .map((x) => ({
      who: x.who,
      ...(Object.hasOwn(event.acting ?? {}, x.who) ? { acting: actingAt(event.acting[x.who], frame) } : {}),
      drawings: x.layers.map((key) => assets.get(key)),
    }));
  return {
    plates,
    cast,
    ...(event.rigs ? { rigs: rigsAt(event, shot, frame) } : {}),
    ...((shot ?? event).look ? { look: (shot ?? event).look } : {}),
    ...((shot ?? event).vexar ? { vexar: (shot ?? event).vexar } : {}),
    ...(shot ? { camera: shot.camera, localFrame: frame - shot.start, light: lightAt(shot, frame) } : {}),
  };
}

// Parallel, z-up. Elevation is measured from the horizon, target is the height at frame centre.
export function parallelCamera({ width, height, span, roll = 0, elevation = Math.PI / 4, target = 0 }) {
  if (
    ![width, height, span].every((n) => Number.isFinite(n) && n > 0) ||
    ![roll, elevation, target].every(Number.isFinite) ||
    elevation <= 0 ||
    elevation > Math.PI / 2
  )
    throw Error('Invalid parallel camera');
  const k = width / span,
    c = Math.cos(roll),
    s = Math.sin(roll),
    sn = Math.sin(elevation),
    cs = Math.cos(elevation);
  return {
    scale: () => k,
    project: ([x, y, z = 0]) => [
      width / 2 + k * (x * c - y * s),
      height / 2 - k * ((x * s + y * c) * sn + (z - target) * cs),
    ],
    plane: (u, v, z = 0) => {
      const a = (u - width / 2) / k,
        b = ((height / 2 - v) / k - (z - target) * cs) / sn;
      return [a * c + b * s, b * c - a * s, z];
    },
  };
}
