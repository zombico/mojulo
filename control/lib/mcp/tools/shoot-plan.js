/**
 * The shoot plan, written through `forge_motion({ subject: { world_ref }, shoot })` (shootPlanHandler): a camera is a
 * motion to the user, so the plan is forge_motion's. `create_shoot_plan` and `update_shoot_plan` are folded (RETIRED_PACKS'
 * pack_folded_doors): registered and callable by name, never listed. A shoot plan is a world's cameras keyed in After
 * Effects terms plus a cut list (lib/graph/shoot/), stored on the world recipe as `manifest.shoot` and drawn by its
 * World page: each camera as an object with its frustum, point of interest and motion path, LOOK THROUGH, the shots.
 *
 * Both tools read the world first (its moving subjects, its faces, its metres per unit), write through
 * `update_sketch`'s patch path so the world pays its own gate and keeps its revision, and answer with the readout:
 * timings, path lengths and speeds in metres, what each camera follows, the frames where a camera jumps, and the
 * places a move passes through the world (clearance), and what each shot frames (the frame read, shoot/frame.js:
 * `composition`, the shot sizes and the advice on headroom, lead room, jump cuts and screen direction). A key may be
 * said in words (`frame: { on, size, angle, side, place }`, shoot/framing.js), solved here against the world's
 * subjects. Gates advise; nothing here refuses a plan it can read.
 */
import { registerTool } from '@/lib/mcp/server';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { updateSketchHandler } from '@/lib/mcp/tools/sketch-mint';

const SUBJECT_LIST_MAX = 80;

async function readWorld(ref) {
  if (!ref || typeof ref !== 'string') throw new Error('`ref` is the world sketch (`sk_…`) the plan shoots');
  const sketch = SketchRepository.getByRef(ref);
  if (!sketch) throw new Error(`No sketch exists at ref '${ref}'`);
  const { resolveWorldScene } = await import('@/lib/graph/worlds/world-scene');
  const { payload } = (await resolveWorldScene(sketch)) || {};
  if (!payload || !Array.isArray(payload.faces)) {
    throw new Error(`'${ref}' (${sketch.manifest?.kind || 'no kind'}) is not a 3D world, so it has nowhere to put a camera — compose_world or mint_solid makes one`);
  }
  const { shootSubjects } = await import('@/lib/graph/shoot/subjects');
  return { sketch, payload, subjects: shootSubjects(payload) };
}

function subjectsSays(subjects, at) {
  const kinds = {};
  for (const s of subjects.values()) kinds[s.kind] = (kinds[s.kind] || 0) + 1;
  if (!Number.isFinite(at)) return Object.keys(kinds).length ? { counts: kinds, hint: 'pass subjects_at: <seconds> to list where each one is' } : { counts: {} };
  const r2 = (v) => Math.round(v * 100) / 100;
  const list = [...subjects.values()].slice(0, SUBJECT_LIST_MAX).map((s) => {
    const { pos, heading } = s.at(at);
    return { id: s.id, at: pos.map(r2), heading_deg: Math.round(heading * 180 / Math.PI) };
  });
  return { counts: kinds, at_s: at, list };
}

async function commit({ ref, raw, world, aspect, note, notes = [] }) {
  const { normalizeShoot, shootReadout, liveNotes } = await import('@/lib/graph/shoot/plan');
  const { worldIsLive } = await import('@/lib/graph/shoot/subjects');
  const { shootClearance, shootTraffic } = await import('@/lib/graph/shoot/clearance');
  const { frameRead } = await import('@/lib/graph/shoot/frame');
  const mpu = world.payload.metersPerUnit ?? 1;
  const { plan, warnings } = normalizeShoot(raw, { subjects: world.subjects, metersPerUnit: mpu, aspect });
  if (!plan) throw new Error(`Nothing in the plan is a camera with a keyed position: ${warnings.join('; ')} — manual: get_motion_vocab({ id: 'shoot' })`);
  await updateSketchHandler({ ref, patch: [{ op: 'set', path: '/shoot', value: plan }], ...(note ? { note } : {}) });
  const clearance = shootClearance(plan, world.payload.faces, { subjects: world.subjects });
  const traffic = shootTraffic(plan, world.subjects);
  const composition = frameRead(plan, { subjects: world.subjects, metersPerUnit: mpu, aspect });
  const framed = composition.shots.some((s) => s.about) || composition.notes.length;
  return {
    ok: true,
    ref,
    world_url: `/api/sketches/${encodeURIComponent(ref)}/world`,
    readout: shootReadout(plan, { subjects: world.subjects, metersPerUnit: mpu, aspect }),
    ...(framed ? { composition: { ...composition, note: 'advisory: each shot read at its start, middle and end on the subject it is about (size: ecu | cu | mcu | ms | mls | fs | ws | ews; headroom and eyes: shares of the frame from the top; across: 0 left, 1 right); the eyes gate is looking through the camera on the World page' } } : {}),
    ...(clearance.length || traffic.length ? { clearance: {
      ...(clearance.length ? { passes_through: clearance } : {}),
      ...(traffic.length ? { runs_into: traffic } : {}),
      note: 'advisory: passes_through = a move crosses the world\'s faces; runs_into = an eye inside a moving car or walker while its shot plays',
    } } : {}),
    ...(notes.length ? { did: notes } : {}),
    ...(warnings.length ? { warnings } : {}),
    ...(worldIsLive(world.payload) ? { live: { note: 'this world plays live (entities / physics): the plan runs on its clock and cannot rewind', notes: liveNotes(plan, world.subjects) } } : {}),
    plan,
  };
}

export async function createShootPlanHandler(input = {}) {
  const { ref, plan, note, subjects_at: subjectsAt } = input;
  const world = await readWorld(ref);
  if (plan === undefined) {
    const groups = new Set();
    for (const face of world.payload.faces) {
      if (typeof face.group === 'string' && face.group) groups.add(face.group);
      if (groups.size >= SUBJECT_LIST_MAX) break;
    }
    return { ok: true, ref, subjects: subjectsSays(world.subjects, subjectsAt ?? 0),
      ...(groups.size ? { groups: [...groups] } : {}),
      note: 'Use scout.on for a subject or scout.group for a static face group with height.' };
  }
  if (!plan || typeof plan !== 'object') throw new Error('`plan` is { fps?, cameras: [{ id?, type?, lens?, keys: [{ t, pos, poi?, ease? }] }], shots? }');
  const had = world.sketch.manifest?.shoot ? 'replaced the plan that was there' : null;
  const out = await commit({ ref, raw: plan, world, aspect: input.aspect, note, notes: had ? [had] : [] });
  return { ...out, subjects: subjectsSays(world.subjects, subjectsAt) };
}

export async function updateShootPlanHandler(input = {}) {
  const { ref, ops, note, subjects_at: subjectsAt } = input;
  const world = await readWorld(ref);
  const stored = world.sketch.manifest?.shoot;
  if (!stored) throw new Error(`'${ref}' has no shoot plan yet — forge_motion({ subject: { world_ref }, shoot: { plan } }) makes one`);
  if (!Array.isArray(ops) || !ops.length) {
    if (Number.isFinite(subjectsAt)) return { ok: true, ref, subjects: subjectsSays(world.subjects, subjectsAt) };
    throw new Error('`ops` is a non-empty list of edits (add_key, set_key, ease, retime, add_shot, set_camera, …)');
  }
  const { normalizeShoot } = await import('@/lib/graph/shoot/plan');
  const { applyShootOp } = await import('@/lib/graph/shoot/ops');
  const mpu = world.payload.metersPerUnit ?? 1;
  const aspect = input.aspect;
  let plan = normalizeShoot(stored, { subjects: world.subjects, metersPerUnit: mpu, aspect }).plan;
  if (!plan) throw new Error(`the stored plan on '${ref}' no longer reads; shoot: { plan } replaces it`);
  const notes = [];
  ops.forEach((op, i) => {
    let res;
    try { res = applyShootOp(plan, op); } catch (err) { throw new Error(`op ${i} (${op && op.op}): ${err.message}`); }
    notes.push(res.note);
    plan = normalizeShoot(res.plan, { subjects: world.subjects, metersPerUnit: mpu, aspect }).plan;
    if (!plan) throw new Error(`op ${i} (${op.op}) left no camera with a keyed position`);
  });
  const out = await commit({ ref, raw: plan, world, aspect: input.aspect, note, notes });
  return { ...out, ...(Number.isFinite(subjectsAt) ? { subjects: subjectsSays(world.subjects, subjectsAt) } : {}) };
}

/**
 * The plan's CONTACT SHEET (motion/world-motion.js renderWorldContact): each shot at its start, middle and end (`per`),
 * rendered on the world's own page and laid a row a shot, written into the world's outcome folder as
 * `contact-<stamp>.png` (the stamp of the plan and the sheet's size, so the same plan's sheet is the same file).
 */
export async function contactSheetHandler({ ref, contact, size = null }) {
  const sketch = SketchRepository.getByRef(ref);
  if (!sketch) throw new Error(`No sketch exists at ref '${ref}'`);
  if (!sketch.manifest?.shoot) throw new Error(`'${ref}' has no shoot plan yet — forge_motion({ subject: { world_ref }, shoot: { plan } }) makes one`);
  const per = contact === true || contact == null ? 3 : Math.max(1, Math.min(3, Math.round(+contact) || 3));
  const params = { per, ...(size?.width ? { width: size.width } : {}), ...(size?.height ? { height: size.height } : {}) };
  const { createHash } = await import('node:crypto');
  const { mkdirSync, writeFileSync } = await import('node:fs');
  const path = (await import('node:path')).default;
  const { outcomeDirFor, outcomeUrlFor } = await import('@/lib/outcomes-paths');
  const { renderWorldContact } = await import('@/lib/motion/world-motion');
  const { withChromiumFetch } = await import('@/lib/graph/scene/chromium-consent');
  const { value: sheet, fetched } = await withChromiumFetch(() => renderWorldContact({ sketch, params }));
  const stamp = createHash('sha256').update(JSON.stringify({ shoot: sketch.manifest.shoot, params })).digest('hex').slice(0, 12);
  const dir = outcomeDirFor(ref), file = `contact-${stamp}.png`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, file), sheet.png);
  return {
    path: path.join(dir, file), url: `${outcomeUrlFor(ref)}${file}`, frames: sheet.rows.reduce((n, r) => n + r.frames.length, 0),
    rows: sheet.rows.map((r) => ({ shot: r.shot, camera: r.camera, ...(r.about ? { about: r.about } : {}), ...(r.size ? { size: r.size } : {}), ...(r.notes.length ? { notes: r.notes } : {}), frames: r.frames.map((f) => ({ at: f.at, world_t: f.world_t, ...(f.size ? { size: f.size } : {}) })) })),
    ...(sheet.cut ? { cut: sheet.cut } : {}),
    ...(sheet.live ? { live: 'this world plays live: its entities are drawn where the page stands them at each instant, not as played' } : {}),
    ...(fetched ? { browser_download: fetched } : {}),
    note: 'a row a shot, its start, middle and end, the rule of thirds over each frame, the frame read under it: look at the PNG (the machine has only read it); whether it reads is the eyes gate, the person\'s',
  };
}

/** One door: `plan` writes (replaces), `ops` edits in place, neither lists what a key can follow; `contact` beside
 * either (or alone, on the plan there) renders the plan's contact sheet. */
export async function shootPlanHandler(input = {}) {
  const { plan, ops, contact, ...rest } = input;
  const size = rest.size ?? { width: 720, height: 540 };
  if (![size.width, size.height].every(n => Number.isInteger(n) && n > 0)) throw new Error('shoot.size needs positive integer width and height');
  rest.aspect = size.width / size.height;
  if (rest.scout !== undefined) {
    if (plan !== undefined || ops !== undefined || contact !== undefined || !rest.scout)
      throw new Error('shoot.scout takes { on, start?, seconds?, side? } alone with optional size');
    const world = await readWorld(rest.ref);
    const { scoutShots, scoutPreview } = await import('@/lib/graph/shoot/scout');
    const ctx = { subjects: world.subjects, faces: world.payload.faces,
      metersPerUnit: world.payload.metersPerUnit ?? 1, aspect: rest.aspect };
    // Generate entropy only at the request boundary. Saving the returned seed replays the cut.
    if((rest.scout.preset==='fight' || rest.scout.cinema) && rest.scout.seed===undefined){
      const {randomBytes}=await import('node:crypto');
      rest.scout={...rest.scout,seed:randomBytes(4).readUInt32LE()};
    }
    const result = scoutShots(rest.scout, ctx);
    if (rest.scout.preview === true) {
      const { png, ...sheet } = await scoutPreview(result, rest.scout, ctx);
      if (png) {
        const { createHash } = await import('node:crypto');
        const { mkdir, writeFile } = await import('node:fs/promises');
        const { join } = await import('node:path');
        const { outcomeDirFor, outcomeUrlFor } = await import('@/lib/outcomes-paths');
        const file = 'scout-' + createHash('sha256').update(png).digest('hex').slice(0,16) + '.png';
        const dir = outcomeDirFor(rest.ref);
        await mkdir(dir, { recursive:true });
        sheet.path = join(dir,file);
        sheet.url = outcomeUrlFor(rest.ref) + file;
        await writeFile(sheet.path,png);
      }
      result.preview = sheet;
    }
    return { ok: true, ref: rest.ref, saved: false, size, ...result };
  }
  if (plan !== undefined && ops !== undefined) throw new Error('shoot: `plan` writes a whole plan, `ops` edits the one there; pass one');
  const wants = contact !== undefined && contact !== false;
  if (wants && plan === undefined && ops === undefined) return { ok: true, ref: rest.ref, contact: await contactSheetHandler({ ref: rest.ref, contact, size: rest.size }) };
  const out = ops !== undefined ? await updateShootPlanHandler({ ...rest, ops }) : await createShootPlanHandler({ ...rest, ...(plan !== undefined ? { plan } : {}) });
  return wants && out.plan ? { ...out, contact: await contactSheetHandler({ ref: rest.ref, contact, size: rest.size }) } : out;
}

const POINT = "[x,y,z] (world units) or { follow: 'car:2', offset?, frame?: 'subject' }";

export function registerShootPlanTools() {
  registerTool({
    name: 'create_shoot_plan',
    description:
      "Folded into forge_motion({ subject: { world_ref }, shoot: { plan } }). Put cameras in a 3D world as visible objects with a SHOOT PLAN, in After Effects words: two-node (position + point of interest) or one-node cameras, a lens in mm ('35mm'), keys with Easy Ease / ease in / ease out / hold, and a cut list of shots. The World page draws each camera's frustum and motion path (a dot per frame) and can LOOK THROUGH it. A key may follow a moving car, walker or mover. Returns the readout (timings, metres, speeds, jumps) and where a move passes through geometry. Omit `plan` to list what can be followed. Manual: get_motion_vocab({ id: 'shoot' }). Edit with `shoot: { ops }`; render with shot.motion 'plan'.",
    inputSchema: {
      type: 'object',
      properties: {
        ref: { type: 'string', description: 'The world sketch (`sk_…`) to shoot.' },
        plan: {
          type: 'object',
          additionalProperties: true,
          description: `{ fps?, cameras: [{ id?, type?: 'two-node'|'one-node', lens?: '35mm', keys: [{ t (s), pos, poi?, yaw?/pitch?, roll?, lens?, ease?: 'linear'|'easy ease'|'easy ease in'|'easy ease out'|'hold' }] }], shots?: [{ name, camera, span: [t0, t1], in?: transition, on?: event }], pieces?: [{ kind, attach, keys }] } (manual: get_motion_vocab shoot). pos/poi: ${POINT}. Replaces the world's plan.`,
        },
        subjects_at: { type: 'number', description: 'List the followable subjects where they are at this time (s).' },
        note: { type: 'string', description: 'Revision note.' },
      },
      required: ['ref'],
    },
    handler: createShootPlanHandler,
  });

  registerTool({
    name: 'update_shoot_plan',
    description:
      "Folded into forge_motion({ subject: { world_ref }, shoot: { ops } }). Edit a world's shoot plan in place, op by op, in camera-operator and After Effects terms: add_key / set_key (by time; `to` moves it) / remove_key, ease (one key, some, all: AE's F9), retime, set_camera (lens, path, one-node ↔ two-node keeping the view), add_camera / remove_camera, add_shot / set_shot (`in`: fade, wipe, iris, pipe, portal; `on`: an event that cuts to it) / remove_shot / move_shot, add_piece / set_piece / piece_key / remove_piece (walls, floors, ceilings, pipes, frames riding a camera or in the world), set { fps }. Same readout and clearance as a written plan. Manual: get_motion_vocab({ id: 'shoot' }).",
    inputSchema: {
      type: 'object',
      properties: {
        ref: { type: 'string', description: 'The world sketch carrying the plan.' },
        ops: {
          type: 'array',
          minItems: 1,
          items: { type: 'object', additionalProperties: true, properties: { op: { type: 'string', enum: ['add_camera', 'remove_camera', 'set_camera', 'add_key', 'set_key', 'remove_key', 'ease', 'retime', 'add_shot', 'set_shot', 'remove_shot', 'move_shot', 'add_piece', 'set_piece', 'piece_key', 'remove_piece', 'set', 'frame', 'move'] } }, required: ['op'] },
          description: `In order; cameras by id, keys by \`t\` (s), shots by name or index. E.g. { op:'set_key', camera:'a', t:2, lens:'85mm', ease:'easy ease in' }. pos/poi: ${POINT}.`,
        },
        subjects_at: { type: 'number', description: 'List the followable subjects where they are at this time (s).' },
        note: { type: 'string', description: 'Revision note.' },
      },
      required: ['ref'],
    },
    handler: updateShootPlanHandler,
  });
}
