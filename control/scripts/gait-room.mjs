// node scripts/gait-room.mjs Gaits.html [modern-anime] [casual] [maki/satoru] [--idle]
// One mesh per cast, real rig clips at their export sampling rate.
import { registerMojuloLoader } from './register-loader.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
await registerMojuloLoader();
const { heroRecord, heroPlanOf, expandLayeredManifest } = await import('@/lib/mcp/tools/layered.js');
const { compileLayered } = await import('@/lib/graph/polygonizer/station-loft.js');
const { validateRig, layeredClip, bindLayered } = await import('@/lib/graph/polygonizer/station-loft-rig.js');
const { poseLayered, heroClipSeconds, gestureClearance } = await import('@/lib/graph/polygonizer/hero-gesture.js');
const { locomotionClips, motionPlan } = await import('@/lib/graph/polygonizer/hero-motion.js');
const { stampHero, withDefaultForm } = await import('@/lib/graph/polygonizer/motion-stamp.js');
const idle = process.argv.includes('--idle');
const [file = idle ? 'Idle.html' : 'Gaits.html', animeStyle = 'modern-anime', style = 'casual', pair = 'maki/satoru'] = process.argv.slice(2).filter(a => a !== '--idle');
const [female, male = female] = pair.split('/');
const frames = idle ? 64 : 24, gestures = ['relaxed', 'proud', 'reserved'], motions = idle ? ['idle'] : ['walk', 'jog', 'sprint'];
const pack = a => gzipSync(Buffer.from(a.buffer), { level: 4 }).toString('base64');
// Delta from the previous frame, separating each axis and byte so gzip
// can reuse the small changes. Keep the original 0.1 mm coordinates.
function packCycle(points, n) {
  const bytes = new Uint8Array(points.byteLength);
  for (let j = 0; j < points.length; j++) {
    const delta = points[j] - (j < 3*n ? 0 : points[j-3*n]);
    const k = (j % 3) * n * frames + Math.floor(j / 3);
    bytes[k] = delta;
    bytes[k + points.length] = delta >> 8;
  }
  return pack(bytes);
}
function capture(cast, animeBody) {
  const make = gesture => stampHero(withDefaultForm({ head: 'anime', cast, animeStyle, animeBody, gesture,
    motion: { walk: true, jog: true, sprint: true }, hair: cast === 'female' ? 'bob' : 'textured-crop',
    outfit: { type: 'outfit', style, language: { head: false } } }));
  const { recipe } = expandLayeredManifest({ kind: 'layered', hero: heroRecord(make('relaxed')) });
  const mesh = compileLayered(recipe), R = validateRig(recipe.rig), skin = bindLayered(mesh, recipe, R);
  const indices = new Uint32Array(mesh.faces.flat()), colors = new Uint8Array(mesh.faces.length * 3);
  mesh.faces.forEach(([v], i) => {
    const hex = recipe.palette[mesh.groups[i]] || recipe.parts[mesh.provenance[v].part]?.tint || '#999999';
    const rgb = parseInt(hex.slice(1), 16);
    colors.set([rgb >> 16, rgb >> 8, rgb], i * 3);
  });
  const n = mesh.vertices.length, clips = {};
  console.error(cast, n, mesh.faces.length);
  for (const gesture of gestures) {
    let baked;
    if (idle) {
      const hero = heroRecord(make(gesture)), { clips } = heroPlanOf(hero);
      baked = { clips: { idle: layeredClip(clips.idle, R) }, seconds: heroClipSeconds(hero, clips), speeds: { idle: 0 } };
    } else {
      const plan = motionPlan(make(gesture).motion);
      for (const name of motions) if (recipe.locomotion[name].girths) plan[name].girths = recipe.locomotion[name].girths;
      baked = locomotionClips(plan, R, { keys: frames });
    }
    clips[gesture] = {};
    for (const name of motions) {
      const points = new Int16Array(frames * 3 * n);
      let floor = Infinity, top = -Infinity, clearance = 0;
      for (let i = 0; i < frames; i++) {
        const pose = baked.clips[name](i / frames);
        const { mesh: posed } = poseLayered(mesh, recipe, pose, { R, skin });
        if (process.env.CHECK_HANDS) clearance = Math.max(clearance, gestureClearance(mesh, posed.vertices).worstMm);
        let j = i * 3 * n;
        for (const p of posed.vertices) {
          floor = Math.min(floor, p[2]); top = Math.max(top, p[2]);
          for (const x of p) {
            if (!Number.isFinite(x) || Math.abs(x) > 3.2767) throw Error('Invalid coordinate');
            points[j] = Math.round(x * 10000);
            j++;
          }
        }
      }
      console.error(gesture, name, baked.speeds[name], floor.toFixed(3), top.toFixed(3), clearance);
      clips[gesture][name] = { seconds: baked.seconds[name], speed: baked.speeds[name], floor, top, data: packCycle(points, n) };
    }
  }
  return { cast, animeBody, n, indices: pack(indices), colors: pack(colors), clips };
}
const data = { frames, gestures, motions, animeStyle, style, models: [capture('female', female), capture('male', male)] };
writeFileSync(file, readFileSync(new URL('./gait-room.html', import.meta.url), 'utf8').replace('/*DATA*/', () => JSON.stringify(data).replaceAll('<','\\u003c')));
