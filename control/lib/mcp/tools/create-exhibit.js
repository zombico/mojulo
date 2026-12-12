/**
 * create_exhibit / get_exhibit — the exhibit doors: a study object, a science world or a historic culture at its
 * period, asked for by HALL (lib/graph/exhibit/halls.js): `science/fission`, `earth/hydro`, `life/dna`,
 * `math/derivative`, `history/pompeii`.
 *
 * They fold three doors into two. create_view's kinds mint through the same handler (create-view.js
 * `resolveKindEntry`); a history id mints the `historic` manifest create_sketch always took; measure_view's read-back
 * is get_exhibit's `{ ref }`. The old names stay callable by name (RETIRED_PACKS' folded doors); get_view_vocab stays
 * listed as compose_world's manual reader (family `world`), which is no exhibit. A hall id lowers onto the manifest
 * kind its card always minted, so nothing already minted changes.
 */

import { explainSchema, produceExplanation } from '@/lib/graph/exhibit/explain';
import { registerTool } from '@/lib/mcp/server';
import { isToolRefusal } from '@/lib/errors/tool-refusal';
import { listingRows, DETAIL_PROPERTY } from '@/lib/mcp/vocab-listing';
import { getViewVocabCatalog } from '@/lib/graph/views/view-vocab/loader';
import { HALLS, HALL_IDS, exhibitCatalog, exhibitId, resolveExhibit, splitExhibitId } from '@/lib/graph/exhibit/halls';
import { HISTORIC_CULTURES } from '@/lib/graph/historic/historic-city';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { VIEW_KINDS, resolveKindEntry } from '@/lib/mcp/tools/create-view';
import { measureViewSamples } from '@/lib/mcp/tools/measure-view';
import { deriveViewKind } from '@/lib/mcp/tools/save-recipe';
import { createSketchHandler, updateSketchHandler } from '@/lib/mcp/tools/sketch-mint';
import { auditExhibit, auditStates } from '@/lib/graph/exhibit/audit';
import { galleryRooms } from '@/lib/graph/exhibit/gallery';
import { exhibitStart } from '@/lib/graph/exhibit/producer';
import { readRecording } from '@/lib/graph/face-acting/recordings';

// whether this machine holds a narration's recording (the audit says a page is quiet where it does not)
const held = (id) => !!readRecording(id);

/** The kinds folded into a science world (VIEW_KINDS `listed: false`): no exhibit id, their rows render as before. */
const FOLDED = () => Object.entries(VIEW_KINDS).filter(([, k]) => k.listed === false).map(([id]) => id);

/** Every exhibit, by its hall id → its card (the view-vocab catalog's exhibit cards, the book's and the cookbook's). */
export function exhibitCards() {
  return exhibitCatalog(getViewVocabCatalog(), { leave: FOLDED() });
}

function resolveOrTeach(door, id) {
  try {
    return resolveExhibit(id, exhibitCards());
  } catch (err) {
    throw new Error(`${door}: ${err.message}`);
  }
}

// A history exhibit: a culture's entry mints its `historic` scene; a region's hub, the lineage and a record are read only.
async function mintHistory(x, { params, title, ref, folder_ref: folderRef, tour, curation: brief }) {
  const culture = x.card.id;
  if (!HISTORIC_CULTURES[culture]) {
    const cultures = Object.keys(HISTORIC_CULTURES).map((c) => `history/${c}`);
    throw new Error(`create_exhibit: '${x.id}' is read, not made (a hub, the lineage or a record). Make one of: ${cultures.join(', ')}`);
  }
  const p = params && typeof params === 'object' ? params : {};
  const manifest = { ...p, kind: 'historic', culture };
  const res = await createSketchHandler({ title: title || x.card.name, manifest, ref, folder_ref: folderRef });
  return withStory({ ...res, exhibit: x.id }, { tour, brief });
}

// A tour (lib/graph/exhibit/tour.js) is read against the world it rides, and a brief (exhibit/brief.js) against itself
// and the stops that state its claims, so both are set once the exhibit is made, together, through update_sketch's own
// gate. A refusal leaves the exhibit made and says why, so the agent fixes them in place.
async function withStory(res, { tour, brief }) {
  if ((tour === undefined && brief === undefined) || !res || !res.ref) return res;
  const ops = [...(brief !== undefined ? [{ op: 'set', path: '/curation', value: brief }] : []), ...(tour !== undefined ? [{ op: 'set', path: '/tour', value: tour }] : [])];
  try {
    await updateSketchHandler({ ref: res.ref, patch: ops });
    const m = getSketch(res.ref).manifest;
    return { ...res, ...(m.tour ? { tour: { stops: m.tour.stops.length } } : {}), audit: auditExhibit({ tour: m.tour ?? null, brief: m.curation ?? null, held }),
      catalogue: `/api/sketches/${encodeURIComponent(res.ref)}/bible?book=exhibit` };
  } catch (err) {
    return { ...res, [tour !== undefined ? 'tour_refused' : 'brief_refused']: `${err.message} — fix it with update_sketch (set /curation, set /tour); manual: get_view_vocab({ id: 'tour' })` };
  }
}

/** A made exhibit's label in a gallery's lobby: the name of its hall (Life, Earth, History), or null for a world. */
export function exhibitLabel(sketch) {
  const m = sketch?.manifest;
  if (!m) return null;
  const xid = m.kind === 'historic' && typeof m.culture === 'string' ? 'history/x'
    : (() => { const v = deriveViewKind(m.kind); return v ? exhibitId({ id: v.kind, family: v.family }) : null; })();
  const hall = xid && HALLS.find((h) => h.id === splitExhibitId(xid).hall);
  return hall ? hall.name : null;
}

// A gallery (lib/graph/exhibit/gallery.js): made exhibits joined as rooms, by ref; `params` takes its intro and kiosk.
async function mintGallery({ rooms, title, params, ref, folder_ref: folderRef }) {
  const p = params && typeof params === 'object' ? params : {};
  const bad = Object.keys(p).filter((k) => !['intro', 'kiosk', 'curation'].includes(k));
  if (bad.length) throw new Error(`create_exhibit: a gallery's params take intro, kiosk and curation, not '${bad[0]}'`);
  const manifest = { kind: 'gallery', ...(title ? { title } : {}), ...p, rooms };
  const res = await createSketchHandler({ title: title || 'Gallery', manifest, ref, folder_ref: folderRef });
  return { ...res, gallery: `/api/sketches/${encodeURIComponent(res.ref)}/gallery`, rooms: rooms.length, audit: auditGallery(manifest),
    catalogue: `/api/sketches/${encodeURIComponent(res.ref)}/bible` };
}

const getSketch = (r) => SketchRepository.getByRef(r);
function auditGallery(manifest) {
  const all = galleryRooms(manifest, getSketch);
  // a room of prepared states is audited as states; the rest as exhibits
  const rooms = all.filter((r) => !r.states).map((r) => ({ ...r, tour: getSketch(r.ref)?.manifest?.tour ?? null, brief: getSketch(r.ref)?.manifest?.curation ?? null }));
  const a = auditExhibit({ rooms, brief: manifest.curation ?? null, held });
  const states = all.filter((r) => r.states).map((r) => ({ ref: r.ref, ...auditStatesOf(getSketch(r.ref).manifest) }));
  if (!states.length) return a;
  const findings = [...a.findings, ...states.flatMap((st) => st.findings.map((f) => ({ ...f, room: st.ref })))];
  return { ...a, statesRooms: states.map(({ findings: _f, ...st }) => st), findings, warnings: findings.filter((f) => f.level === 'warn').length };
}

// prepared states, as the audit reads them: each state's label, caption and exhibit kind
function auditStatesOf(m) {
  return auditStates({ states: m.states.map((st) => ({ label: st.label, caption: st.caption, kind: getSketch(st.ref)?.manifest?.kind ?? null })), control: m.control, label: m.label });
}

// Prepared states (lib/graph/exhibit/states.js): the exhibit `id` made once a state, its `params` under the shared ones,
// then one recipe that switches between them, keeping the camera.
async function mintStates(input) {
  const { states, title, ref, folder_ref: folderRef } = input;
  const spec = Array.isArray(states) ? { of: states } : states;
  if (!spec || typeof spec !== 'object' || !Array.isArray(spec.of) || spec.of.length < 2) {
    throw new Error("create_exhibit: `states` is { label?, control?: 'slider' | 'toggle' | 'carousel', of: [{ label, params?, caption? }, …] }, two states or more");
  }
  const bad = Object.keys(spec).filter((k) => !['label', 'control', 'of', 'kiosk'].includes(k));
  if (bad.length) throw new Error(`create_exhibit: \`states\` takes label, control, of and kiosk, not '${bad[0]}'`);
  const made = [];
  for (const [i, st] of spec.of.entries()) {
    if (!st || typeof st !== 'object' || typeof st.label !== 'string') throw new Error(`create_exhibit: states.of[${i}] is { label, params?, caption? }`);
    const res = await createExhibitHandler({
      id: input.id, params: { ...(input.params || {}), ...(st.params || {}) }, title: `${title || input.id} · ${st.label}`,
      ...(input.viewBox ? { viewBox: input.viewBox } : {}), ...(input.scene ? { scene: input.scene } : {}), ...(input.folder_ref ? { folder_ref: input.folder_ref } : {}),
    });
    made.push({ ref: res.ref, label: st.label, ...(st.caption !== undefined ? { caption: st.caption } : {}) });
  }
  const manifest = { kind: 'exhibit-states', ...(title ? { title } : {}), ...(spec.label ? { label: spec.label } : {}), ...(spec.control ? { control: spec.control } : {}), states: made, ...(spec.kiosk !== undefined ? { kiosk: spec.kiosk } : {}) };
  const res = await createSketchHandler({ title: title || input.id, manifest, ref, folder_ref: folderRef });
  return { ...res, exhibit: resolveOrTeach('create_exhibit', input.id).id, page: `/api/sketches/${encodeURIComponent(res.ref)}/states`, states: made.map((m) => ({ ref: m.ref, label: m.label })), audit: auditStatesOf(getSketch(res.ref).manifest) };
}

/**
 * A made exhibit's CONTACT SHEET (motion/tour-contact.js): every stop of its tour as a visitor meets it, a row a stop,
 * shot on its own page and written into its outcome folder as `tour-contact-<stamp>.png` (the stamp of the tour and the
 * sheet's size, so the same tour's sheet is the same file). What the person looks at before the tour is finished.
 */
async function tourContactSheet({ ref, size = null }) {
  const sketch = getSketch(ref);
  if (!sketch) throw new Error(`create_exhibit: no exhibit with ref '${ref}'`);
  if (['gallery', 'exhibit-states'].includes(sketch.manifest?.kind)) throw new Error(`create_exhibit: '${ref}' is a ${sketch.manifest.kind}: a contact sheet is one room's tour; ask for each room by its own ref`);
  const params = { ...(size?.width ? { width: size.width } : {}), ...(size?.height ? { height: size.height } : {}) };
  const { createHash } = await import('node:crypto');
  const { mkdirSync, writeFileSync } = await import('node:fs');
  const path = (await import('node:path')).default;
  const { outcomeDirFor, outcomeUrlFor } = await import('@/lib/outcomes-paths');
  const { renderTourContact } = await import('@/lib/motion/tour-contact');
  const { withChromiumFetch } = await import('@/lib/graph/scene/chromium-consent');
  const { value: sheet, fetched } = await withChromiumFetch(() => renderTourContact({ sketch, params }));
  const stamp = createHash('sha256').update(JSON.stringify({ tour: sketch.manifest.tour, params })).digest('hex').slice(0, 12);
  const dir = outcomeDirFor(ref), file = `tour-contact-${stamp}.png`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, file), sheet.png);
  return {
    ok: true, ref, contact: {
      path: path.join(dir, file), url: `${outcomeUrlFor(ref)}${file}`, stops: sheet.rows.length,
      rows: sheet.rows.map((r) => ({ stop: r.shot, ...(r.about ? { about: r.about } : {}), ...(r.frames[0].size ? { size: r.frames[0].size } : {}), ...(r.notes.length ? { notes: r.notes } : {}), seconds: r.frames[0].world_t })),
      ...(sheet.audit.findings.length ? { findings: sheet.audit.findings } : {}),
      ...(sheet.cut ? { cut: sheet.cut } : {}),
      ...(fetched ? { browser_download: fetched } : {}),
      note: 'a row a stop, as a visitor meets it: the view, the lit part, the caption. Look at the PNG and show it to the person (the machine has only measured it): whether it reads is the eyes gate, theirs',
    },
  };
}

export async function createExhibitHandler(input) {
  if (!input || typeof input !== 'object') throw new Error('create_exhibit requires { id, params? } (id: <hall>/<id>), or { rooms }');
  if (input.explain !== undefined) {
    if (Object.keys(input).some(k => k !== 'explain' && input[k] !== undefined)) throw Error('Use explain alone');
    const { createHash } = await import('node:crypto');
    const { mkdirSync, writeFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const { outcomeDirFor, outcomeUrlFor } = await import('@/lib/outcomes-paths');
    const { recipe, html, studies } = await produceExplanation(input.explain);
    const ref = 'study_' + createHash('sha256').update(html).digest('hex').slice(0, 16);
    const dir = outcomeDirFor(ref), file = 'study.html';
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, file), html);
    return { ok: true, recipe: { explain: recipe }, explain: {
      path: join(dir, file), url: outcomeUrlFor(ref) + file, topics: studies.map(s => s.id),
    } };
  }
  // THE START (exhibit/producer.js): a person with a concept to display, before anything is made. It builds nothing:
  // the producer's one question and the fit once their time is known. The exhibit is made new; the halls are samples.
  // On this door because making an exhibit is its intent (as design_game's first call builds nothing and says what to ask)
  if (input.start !== undefined) {
    const others = Object.keys(input).filter((k) => k !== 'start' && input[k] !== undefined);
    if (others.length) throw new Error(`create_exhibit: \`start\` is asked alone: what the person has said so far (not with ${others.join(', ')})`);
    return exhibitStart(input.start);
  }
  if (input.contact !== undefined) {
    const others = Object.keys(input).filter((k) => !['contact', 'viewBox'].includes(k) && input[k] !== undefined);
    if (typeof input.contact !== 'string' || !input.contact || others.length) throw new Error("create_exhibit: `contact` is a made exhibit's ref, asked alone (viewBox sizes its frames): its tour's contact sheet");
    return tourContactSheet({ ref: input.contact, size: input.viewBox });
  }
  if (input.rooms !== undefined) {
    if (input.id !== undefined) throw new Error('create_exhibit: `id` makes one exhibit, `rooms` joins made ones as a gallery; pass one of them');
    return mintGallery(input);
  }
  if (input.states !== undefined) return mintStates(input);
  const x = resolveOrTeach('create_exhibit', input.id);
  if (x.hall === 'history') return mintHistory(x, input);
  const { params, title, viewBox, scene, ref, folder_ref: folderRef } = input;
  // a kind's card is its kind; a kept recipe (the book's, the cookbook's) mints its kind with its params under the caller's
  const recipe = x.card.recipe && typeof x.card.recipe === 'object' ? x.card.recipe : null;
  const kind = recipe?.kind ?? x.card.kind ?? x.card.id;
  const entry = resolveKindEntry(kind);
  if (!entry) throw new Error(`create_exhibit: '${x.id}' names no kind that mints (${kind}); read it with get_exhibit({ id: '${x.id}' })`);
  const merged = { ...(recipe?.params ?? {}), ...(params && typeof params === 'object' ? params : {}) };
  if (title !== undefined) merged.title = title;
  else if (recipe?.title && merged.title === undefined) merged.title = recipe.title;
  if (viewBox !== undefined) merged.viewBox = viewBox;
  if (scene !== undefined) merged.scene = scene;
  if (ref !== undefined) merged.ref = ref;
  if (folderRef !== undefined) merged.folder_ref = folderRef;
  try {
    const res = await entry.handler(merged);
    return res && typeof res === 'object' ? withStory({ ...res, exhibit: x.id }, { tour: input.tour, brief: input.curation }) : res;
  } catch (err) {
    if (isToolRefusal(err)) throw err;
    throw new Error(`${err.message} — its manual: get_exhibit({ id: '${x.id}' }).`);
  }
}

// get_exhibit({ ref }): a made exhibit's physical time series in declared real units (measure_view's read-back).
function measureExhibit({ ref, every }) {
  const sketch = SketchRepository.getByRef(ref);
  if (!sketch) throw new Error(`get_exhibit: no exhibit with ref '${ref}'`);
  let result;
  try {
    result = measureViewSamples(sketch.manifest, { every });
  } catch (err) {
    throw new Error(err.message.replace(/^measure_view:/, 'get_exhibit:'));
  }
  const v = deriveViewKind(sketch.manifest?.kind);
  const xid = v ? exhibitId({ id: v.kind, family: v.family }) : null;
  return { ok: true, ref: sketch.ref, title: sketch.title, ...(xid ? { exhibit: xid } : {}), ...result };
}

export async function getExhibitHandler(input) {
  const { id, hall, ref, every, detail, audit } = input && typeof input === 'object' ? input : {};
  if (ref !== undefined) {
    if (typeof ref !== 'string' || !ref) throw new Error('get_exhibit: `ref` is a made exhibit\'s sketch ref');
    if (audit === true) {
      const sketch = getSketch(ref);
      if (!sketch) throw new Error(`get_exhibit: no exhibit with ref '${ref}'`);
      const a = sketch.manifest?.kind === 'gallery' ? auditGallery(sketch.manifest)
        : sketch.manifest?.kind === 'exhibit-states' ? auditStatesOf(sketch.manifest) : auditExhibit({ tour: sketch.manifest?.tour ?? null, brief: sketch.manifest?.curation ?? null, held });
      return { ok: true, ref, audit: a, page: 'every stop framed is measured in a browser: node scripts/exhibit-audit.mjs <its exported world.html>' };
    }
    return measureExhibit({ ref, every });
  }
  if (id) {
    const x = resolveOrTeach('get_exhibit', id);
    return { ok: true, id: x.id, hall: x.hall, card: x.card, _telemetrySignal: { id_requested: true, found: true } };
  }
  if (hall !== undefined && !HALL_IDS.includes(hall)) throw new Error(`get_exhibit: no hall '${hall}' (halls: ${HALL_IDS.join(', ')})`);
  const all = [...exhibitCards().entries()].filter(([, c]) => c.index !== false);
  const rows = all.filter(([xid]) => !hall || splitExhibitId(xid).hall === hall)
    .map(([xid, c]) => ({ ...c, id: xid }));
  return {
    ok: true,
    ...(hall ? {} : { halls: HALLS.map((h) => ({ ...h, count: all.filter(([xid]) => splitExhibitId(xid).hall === h.id).length })) }),
    cards: listingRows(rows.map(({ id: xid, family, entry, summary, when, name }) => ({ id: xid, name, family, entry, summary, when })), { detail: detail === true }),
    _telemetrySignal: { id_requested: false, found: true },
  };
}

export function registerExhibitTools() {
  registerTool({
    name: 'create_exhibit',
    description:
      'Use explain alone for an offline HTML study with guided playback, prediction and paired experiments. '
      + 'Make an EXHIBIT: an animated 3D study object, a science demo composed from laws, or a historic city at its period, '
      + 'served live at `/api/sketches/<ref>/world` (a tiny deterministic recipe, regenerated on render). Ask by hall: '
      + '`<hall>/<id>`, halls science, space, earth, life, math, history (`science/fission`, `earth/hydro`, `life/dna`, '
      + "`math/derivative`, `history/pompeii`). Find one via semantic_search({ kinds: ['view_vocab'] }) or "
      + 'get_exhibit({ hall }); read its manual with get_exhibit({ id }) before passing `params`. Reach for "teach me '
      + '<phenomenon>", "a museum exhibit about…", "show me ancient Egypt", "a demo for my class". `rooms` joins made ones as a gallery.',
    inputSchema: {
      type: 'object',
      properties: {
        explain: explainSchema,
        id: { type: 'string', description: "The exhibit, '<hall>/<id>'. Manual: get_exhibit({ id })." },
        params: { type: 'object', description: "Its own knobs (its card's manual). A history culture's: scene, focus, form, view, seed, people." },
        title: { type: 'string', description: 'Title for the resulting sketch.' },
        viewBox: { type: 'object', description: 'Optional render size { width, height }.' },
        scene: { type: 'object', description: 'Optional scene options, e.g. { bg: "#05040a" }.' },
        ref: { type: 'string', description: 'Optional stable sketch ref.' },
        folder_ref: { type: 'string', description: 'Optional sketch folder to file under.' },
        tour: { type: 'object', description: "Optional stops to step through: { stops: [{ caption, camera, highlight? }] }. Manual: get_view_vocab({ id: 'tour' })." },
        curation: { type: 'object', description: "Optional, the expert's brief: { aims, audiences?, claims: [{ id, text, cite, grade }], expert? }. Manual: get_view_vocab({ id: 'tour' })." },
        states: { type: 'object', description: "Prepared versions of `id`, switched in one page: { label?, control?: slider|toggle|carousel, of: [{ label, params, caption? }] }." },
        rooms: { type: 'array', items: { type: 'string' }, description: 'Instead of id: made exhibits (refs) joined as one gallery; params: { intro, kiosk, curation }.' },
        start: { type: 'object', description: "A person's exhibit before it is made: { concept?, people?, time?, brought?, scales? } → the one question to ask, the fit. Builds nothing." },
        contact: { type: 'string', description: "A made exhibit's ref: its tour's contact sheet, a PNG a row a stop." },
      },
      required: [],
    },
    handler: createExhibitHandler,
  });

  registerTool({
    name: 'get_exhibit',
    description:
      "Read an exhibit. `id` ('<hall>/<id>', or the bare id a search hit carries): its card in full, the depiction, "
      + 'routing phrases and parameter manual, or a history entry with its basis (attested, reconstructed, conjectural) '
      + 'and starters. No `id`: the halls and their rows (`hall` filters). `ref`: a made exhibit\'s physical time series '
      + 'in declared real units, re-planned from its recipe (the measurable kinds only; the rest refuse rather than '
      + 'return render units; `every` downsamples). Read-only.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: "'<hall>/<id>'." },
        hall: { type: 'string', enum: HALL_IDS, description: 'List one hall.' },
        detail: DETAIL_PROPERTY,
        ref: { type: 'string', description: 'A made exhibit to measure.' },
        every: { type: 'number', description: 'With `ref`: every Nth sample (default 1).' },
        audit: { type: 'boolean', description: 'With `ref`: its audit (tour, claims, reading) instead.' },

      },
      required: [],
    },
    handler: getExhibitHandler,
  });
}
