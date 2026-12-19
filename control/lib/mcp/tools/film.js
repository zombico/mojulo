/**
 * film — the animation studio's door: a FILM (lib/graph/film/film.js) written, read, approved and run, through
 * forge_motion's `film` argument (the door that owns the film intent, as `shoot` writes a world's cameras there). One
 * call does, in order: write (`write`, or `patch`), approve (`approve`), run (`run`); a call with only `ref` reads.
 * Every call answers with the film's readout (lib/graph/film/readout.js): its scenes, its departments, their advice and
 * what to do next. It advises; it refuses only a recipe that is not a film.
 *
 *   film: { write: <a film>, title? }                 a new film row (kind `film`), or the row `ref` names replaced
 *   film: { order: <a client's characters, places and events> }   a film made to ORDER (film/order.js): its cast the
 *                                                     client's, a scene an event, the brief kept in the recipe
 *   film: { ref, deliver: true }                      the cutscene handed back to who ordered it, as it stands
 *   film: { ordered_by: <the client's ref> }          every film that client ordered, and how far each has got
 *   film: { ref, patch: [{ op: 'set' | 'remove', path, value? }] }   edited at JSON Pointers ('/scenes/1/script')
 *   film: { ref, read: 'scripts' }                    the readout with everything written beside it (scenario/doctor.js
 *                                                     filmWords): each scene's script in the cut's order, each sheet
 *   film: { ref, approve: { <scene id>: 'board' | null } }   the person's approval of a scene's board, stamped by what
 *                                                     the board is drawn from (film.js sceneStamp); null withdraws it
 *   film: { ref, run: 'storyboard' | 'animatic' | 'film' | 'blender', scenes?: [<id>] }
 *     storyboard  each scene's board (scene-film.js writeStoryboard) under one motion outcome, its front page the
 *                 film's book; seconds, no actor minted
 *     animatic    the boards and ONE cut (motion.mp4): every scene's panels on one clock, joined by cuts, the film's
 *                 voice and each dub's laid end to end (a scene without a dub speaks its own voice; one without voice
 *                 is silent), the captions joined the same way, muxed as tagged tracks
 *     film        THE FILM, SHOT IN MOJULO (scene-film.js writeNativeFilm): each scene played on its set's own World
 *                 page by its cast and shot by its coverage (scenes/<id>/film.mp4), then ONE cut (motion.mp4): the
 *                 scenes joined in order, the sound laid as the animatic's is. No other program. RESUMABLE as the
 *                 Blender run is (a scene shot at its current stamp is kept; the cut is made once every scene is)
 *     blender     each scene's Blender film pack (scene-film.js writeSceneFilm) under scenes/<id>/blender/, each hero
 *                 minted once a call, and cut.py joining the scenes' renders in order; RESUMABLE: the call works
 *                 until its budget (MOJULO_RUN_BUDGET_MS, else 300 s), records what it made in the row (`made`) and
 *                 says what is `pending`; the next call goes on (a scene made at its current stamp is kept)
 *
 * A scene's recorded lines and dubs are bound when written (scene-voice.js): the row keeps them bound.
 */
import { statSync, mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { sceneLook } from '@/lib/graph/scene/studio-looks.js';
import { readFilm, sceneScreenplay, sceneOrder, sceneStamp, setRef, setAsk, isRoomAsk, FILM_KIND, isFilmKind, FILM_MANUAL } from '@/lib/graph/film/film.js';
import { filmReadout, orderStamp } from '@/lib/graph/film/readout.js';
import { reflowFilm } from '@/lib/graph/film/dramaturgy.js';
import { filmOfOrder } from '@/lib/graph/film/order.js';
import { filmWords } from '@/lib/graph/scenario/doctor.js';
import { filmBookHtml } from '@/lib/graph/film/book.js';
import { packStamp } from '@/lib/graph/film/pack-stamp.js';

export const FILM_RUNS = Object.freeze(['storyboard', 'animatic', 'film', 'blender']);
export const FILM_BUDGET_MS = 300_000;
/** the least a scene's frames are shot for in a call, once its page is up: a slow page still gets on */
const NATIVE_FLOOR_MS = 60_000;
/** the floor of a room asked for with no size: width east to west, depth north to south */
const ROOM_SIZE = Object.freeze(['14ft', '18ft']);
const isPlain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const r3 = (v) => Math.round(v * 1000) / 1000;

async function store() {
  const { SketchRepository } = await import('@/lib/db/repositories/sketches');
  const { outcomeDirFor, outcomeUrlFor } = await import('@/lib/outcomes-paths');
  return { SketchRepository, outcomeDirFor, outcomeUrlFor, getRow: (r) => SketchRepository.getByRef(r) };
}

/** a film's scenes' recordings bound (paths become recordings the row keeps); a scene that will not parse is left as written */
async function bindFilmVoices(F) {
  const { bindScreenplayVoice } = await import('@/lib/mcp/tools/scene-voice.js');
  const scenes = F.scenes.map((S) => {
    if (S.voice === undefined && S.dub === undefined) return S;
    try {
      const b = bindScreenplayVoice(sceneScreenplay(F, S.id));
      return { ...S, ...(b.voice ? { voice: b.voice } : {}), ...(b.dub ? { dub: b.dub } : {}) };
    } catch (e) {
      if (/\.wav|recording|not held|locale|language tag/i.test(e.message)) throw new Error(`film: scene ${S.id}: ${e.message}`);
      return S;
    }
  });
  return { ...F, scenes };
}

/** A film's sets as the readout says them: each one's world, and for a place asked for what its words decided and
 * which of them nothing read (the geocube's own `brief`, kept on the world the film made) */
function setsOf(F, getRow) {
  return Object.entries(F.sets ?? {}).map(([id, V]) => {
    const ref = setRef(V), M = ref ? getRow(ref)?.manifest : null, B = M?.brief;
    return {
      id, ref, ...(M ? { kind: M.kind, ...(M.show ? { show: M.show } : {}), ...(M.style !== undefined ? { style: typeof M.style === 'string' ? M.style : M.style?.from ?? 'its own' } : {}) } : {}),
      ...(typeof V === 'object' ? { asked: V.room !== undefined ? `a ${V.room} room${V.style ? ` in ${V.style}` : ''}` : V.words ?? `${typeof V.cube === 'string' ? V.cube : 'a cube'} as ${V.show ?? 'a place'}` } : {}),
      ...(B && typeof V === 'object' && V.words !== undefined ? { read: (B.read ?? []).map((r) => r.word), unread: B.unread ?? [] } : {}),
    };
  });
}

/** each scene played: its set read, its recordings checked, its plan; an error kept by scene, never thrown */
export async function playFilm(F, { getRow }) {
  const { prepareScreenplay, planSceneFilm, setAdvice } = await import('@/lib/mcp/tools/scene-film.js');
  const worlds = new Map();
  const played = {};
  for (const id of sceneOrder(F)) {
    try {
      // (`worlds`: a set several scenes play in is read once a call, not once a scene)
      const prep = await prepareScreenplay(sceneScreenplay(F, id), { getRow, worlds });
      const plan = planSceneFilm(prep.screenplay, { getRow, style: F.style ?? null, grain: F.grain ?? null, set: prep.set });
      played[id] = { prep, plan, set: prep.set, advice: [...prep.advice, ...await setAdvice(plan, prep.set)] };
    } catch (e) {
      played[id] = { error: e.message.replace(/\n\(manual:[^)]*\)$/, '') };
    }
  }
  return played;
}

/** the made record's boards as the book shows them */
function boardsOf(made, outcomeUrlFor) {
  const B = made?.storyboard;
  if (!B?.motion_ref) return {};
  const url = outcomeUrlFor(B.motion_ref);
  return Object.fromEntries(Object.entries(B.scenes ?? {}).map(([id, s]) => [id, { page: `${url}scenes/${id}/index.html`, panels: Array.from({ length: s.panels ?? 0 }, (_, k) => `${url}scenes/${id}/panels/${String(k + 1).padStart(2, '0')}.svg`) }]));
}

/** The render worker's progress on the film's Blender packs (scripts/render-film.mjs writes render.json; the tool only
 * reads it, and never launches Blender) */
export async function renderProgressOf(made) {
  const B = made?.blender;
  if (!B?.motion_ref) return null;
  const { outcomeDirFor } = await store();
  const dir = outcomeDirFor(B.motion_ref), scenes = {};
  let remade = false;
  for (const id of Object.keys(B.scenes ?? {})) {
    const f = path.join(dir, 'scenes', id, 'blender', 'render.json');
    if (!existsSync(f)) continue;
    // (a pack made again since its render is another pack: the record is the old scene's, and so is a cut of it)
    try {
      const R = JSON.parse(readFileSync(f, 'utf8'));
      if (R.pack !== packStamp(path.dirname(f))) { remade = true; continue; }
      scenes[id] = { preset: R.preset, frames: R.frames, done: R.done, encoded: R.encoded ?? null };
    } catch { /* a record being written: read next time */ }
  }
  const cut = remade ? null : ['final', 'draft'].map((p) => `cut-${p}.mp4`).find((c) => existsSync(path.join(dir, c))) ?? null;
  return { dir, scenes, cut };
}

/**
 * A film's VIDEO, for whoever plays it (a game's cutscene: game/flow-films.js): the scenes rendered in Blender and cut
 * where there is one, else the film shot in mojulo (its cut, of the film as it is now written), else the animatic.
 * → { url, file, what: 'rendered' | 'film' | 'animatic' } or null (no video made yet)
 */
export async function filmVideoOf(row) {
  if (!isFilmKind(row?.manifest?.kind)) return null;
  const { outcomeDirFor, outcomeUrlFor } = await store();
  const made = row.manifest.made ?? {}, progress = await renderProgressOf(made);
  if (progress?.cut) return { url: `${outcomeUrlFor(made.blender.motion_ref)}${progress.cut}`, file: path.join(progress.dir, progress.cut), what: 'rendered' };
  const N = made.native?.cut?.stamp === orderStamp(row.manifest.film) ? made.native.motion_ref : null, shot = N ? path.join(outcomeDirFor(N), 'motion.mp4') : null;
  if (shot && existsSync(shot)) return { url: `${outcomeUrlFor(N)}motion.mp4`, file: shot, what: 'film' };
  const A = made.animatic?.motion_ref, file = A ? path.join(outcomeDirFor(A), 'motion.mp4') : null;
  return file && existsSync(file) ? { url: `${outcomeUrlFor(A)}motion.mp4`, file, what: 'animatic' } : null;
}

/** The videos of the films a game's flow names: { <film ref>: { url, file, what } } (a film with none is left out) */
export async function flowFilmVideos(manifest, getRow) {
  const { flowFilms } = await import('@/lib/graph/game/flow-films.js');
  const out = {};
  for (const { film } of flowFilms(manifest?.flow)) if (!(film in out)) { const V = await filmVideoOf(getRow(film)); if (V) out[film] = V; }
  return out;
}

/** The film's book, read live (the bible route's `book=film`) */
export async function filmBook(row) {
  const { getRow, outcomeUrlFor } = await store();
  const F = row.manifest.film, played = await playFilm(F, { getRow });
  const readout = filmReadout(F, played, { sets: setsOf(F, getRow), approvals: row.manifest.approvals ?? {}, made: row.manifest.made ?? {}, ref: row.ref, progress: await renderProgressOf(row.manifest.made) });
  return filmBookHtml({ film: { ...F, title: F.title ?? row.title }, readout, boards: boardsOf(row.manifest.made, outcomeUrlFor) });
}

/** a motion outcome folder for a run, filed as forge_motion files any (recipe.json, a Motion Project tag) */
async function runFolder(row, kind, reuse = null) {
  const { outcomeDirFor, outcomeUrlFor } = await store();
  const ref = reuse ?? `mo_${randomUUID().replace(/-/g, '').slice(0, 12)}`, dir = outcomeDirFor(ref);
  mkdirSync(dir, { recursive: true });
  return { ref, dir, url: outcomeUrlFor(ref), kind };
}

async function fileRun(row, run, title, meta) {
  const { OpsTagRepository } = await import('@/lib/db/repositories/ops-tags');
  writeFileSync(path.join(run.dir, 'recipe.json'), JSON.stringify({ motion_ref: run.ref, kind: 'film', title, film_ref: row.ref, shot: { motion: `film:${run.kind}` }, meta: { ...meta, createdAt: Math.floor(Date.now() / 1000) } }, null, 2));
  const tags = OpsTagRepository.listTagsForMember({ memberKind: 'motion', memberRef: run.ref });
  if (!tags.length) {
    const tag = OpsTagRepository.forge({ title: `Film: ${title}`, descriptorMd: `The film ${row.ref}'s ${run.kind} (${run.ref}).` });
    OpsTagRepository.bind({ tagRef: tag.tagRef, memberKind: 'motion', memberRef: run.ref });
  }
}

/** The boards, and with `animatic` the cut (see the header) */
async function runBoards(row, F, played, ids, { animatic }) {
  const { writeStoryboard, frameAligned } = await import('@/lib/mcp/tools/scene-film.js');
  const run = await runFolder(row, animatic ? 'animatic' : 'storyboard'), title = F.title ?? row.title ?? 'film', fps = 24;
  const boards = {}, made = { motion_ref: run.ref, at: new Date().toISOString(), scenes: {} }, out = { scenes: {} };
  const cut = [];
  for (const id of ids) {
    const P = played[id];
    if (P.error) { out.scenes[id] = { error: P.error }; continue; }
    const dir = path.join(run.dir, 'scenes', id);
    const W = await writeStoryboard({ dir, plan: P.plan, title: `${title} · ${id}`, fps, screenplay: P.prep.screenplay, set: P.prep.set, panels: true });
    boards[id] = { page: `${run.url}scenes/${id}/index.html`, panels: W.board.panels.map((p) => `${run.url}scenes/${id}/panels/${String(p.n).padStart(2, '0')}.svg`) };
    made.scenes[id] = { stamp: sceneStamp(F, id), panels: W.board.panels.length };
    out.scenes[id] = { panels: W.board.panels.length, page: boards[id].page };
    cut.push({ id, board: W.board, sound: W.sound, dir, plan: P.plan, prep: P.prep });
  }
  if (animatic && cut.length) out.cut = await writeCut(run, cut, { title, fps, frameAligned });
  await fileRun(row, run, title, { scenes: cut.map((c) => c.id), ...(out.cut ? { durationSec: out.cut.seconds, fps } : {}) });
  return { run, made, boards, out };
}

/** The cut: every scene's panels on one clock, its sound laid end to end (see the header) */
async function writeCut(run, cut, { title, fps, frameAligned }) {
  const { animaticSegments, animaticFrameSvg } = await import('@/lib/graph/actor/storyboard.js');
  const { encodeStitchMp4 } = await import('@/lib/motion/encode-mp4');
  const clips = [], placed = [];
  const selectable = cut.some(c => c.sound?.audio || Object.keys(c.sound?.dubs ?? {}).length);
  let at = 0;
  for (const c of cut) {
    const segs = frameAligned(animaticSegments(c.board), fps), len = segs.reduce((a, g) => a + g.seconds, 0);
    for (const g of segs) clips.push({ frameSvgs: [animaticFrameSvg(c.board, selectable ? { ...g, caption: '' } : g, { width: 640, height: 360 })], fps: 1 / g.seconds, title });
    placed.push({ ...c, at, len });
    at += len;
  }
  const mp4 = path.join(run.dir, 'motion.mp4'), enc = await encodeStitchMp4(clips, mp4, { fps, width: 960, bg: '#000000' });
  const tracks = await cutSound(run, placed, at, mp4, { title, fps, seconds: enc.durationSec });
  return { mp4: `${run.url}motion.mp4`, seconds: r3(at), bytes: tracks ? statSync(mp4).size : enc.bytes, scenes: placed.map((p) => ({ id: p.id, at: r3(p.at), seconds: r3(p.len) })), ...(tracks ? { tracks } : {}) };
}

/** A cut's sound: each scene's track at its place (`placed`: [{ id, at, len, dir, sound, plan, prep }]), a dub's falling
 * back to the scene's own voice, then silence; the captions joined the same way; muxed into `mp4` as tagged tracks */
async function cutSound(run, placed, at, mp4, { title, fps, seconds }) {
  const { voiceCaptions, screenClock, VOICE_RATE, muxSound } = await import('@/lib/mcp/tools/scene-voice.js');
  const { decodeWav } = await import('@/lib/graph/face-acting/recordings.js');
  const { writeWavMono } = await import('@/lib/graph/beats/beats-song-dsp.js');
  const { srt, vtt } = await import('@/lib/graph/persona/captions.js');
  const locales = [...new Set(placed.flatMap((p) => Object.keys(p.sound?.dubs ?? {})))];
  const anyVoice = placed.some((p) => p.sound?.audio);
  const track = (pick) => {
    const out = new Float32Array(Math.ceil(at * VOICE_RATE));
    for (const p of placed) {
      const file = pick(p);
      if (!file) continue;
      const W = decodeWav(readFileSync(path.join(p.dir, file))), o = Math.round(p.at * VOICE_RATE);
      for (let i = 0; i < W.samples.length && o + i < out.length && i < Math.round(p.len * VOICE_RATE); i++) out[o + i] += W.samples[i];
    }
    return writeWavMono(out, VOICE_RATE);
  };
  const languages = {};
  const captions = (locale) => {
    const cues = placed.flatMap((p) => voiceCaptions(p.plan.S, p.plan.coverage, { fps, dub: locale ? p.prep.screenplay.dub?.[locale] ?? null : null, screen: screenClock(p.plan.S, p.plan.coverage, fps) }).cues.map((q) => ({ ...q, start: r3(q.start + p.at), end: r3(Math.min(q.end, p.len) + p.at) })));
    languages[locale ?? 'en'] = cues;
    return { srt: srt(cues), vtt: vtt(cues) };
  };
  const sound = {};
  if (anyVoice || locales.length) {
    if (anyVoice) { writeFileSync(path.join(run.dir, 'voice.wav'), track((p) => p.sound?.audio ?? null)); sound.audio = 'voice.wav'; }
    const C = captions(null); writeFileSync(path.join(run.dir, 'captions.srt'), C.srt); writeFileSync(path.join(run.dir, 'captions.vtt'), C.vtt); sound.captions = 'captions.srt';
    sound.dubs = {};
    for (const L of locales) {
      writeFileSync(path.join(run.dir, `voice.${L}.wav`), track((p) => p.sound?.dubs?.[L]?.audio ?? p.sound?.audio ?? null));
      const D = captions(L); writeFileSync(path.join(run.dir, `captions.${L}.srt`), D.srt); writeFileSync(path.join(run.dir, `captions.${L}.vtt`), D.vtt);
      sound.dubs[L] = { audio: `voice.${L}.wav`, captions: `captions.${L}.srt` };
    }
    if (!locales.length) delete sound.dubs;
    const chapters = placed.map(p => ({ start:r3(p.at), end:r3(p.at+p.len), text:p.id }));
    writeFileSync(path.join(run.dir, 'chapters.vtt'), vtt(chapters));
    writeFileSync(path.join(run.dir, 'transcript.json'), JSON.stringify({seconds, fps, chapters, languages}, null, 2));
  }
  if (!Object.keys(sound).length) return null;
  const tracks = await muxSound(mp4, sound, { dir: run.dir, seconds });
  const { narrationPlayer } = await import('@/lib/graph/film/narration-player.js');
  const audio = { ...(sound.audio ? { en:{audio:sound.audio,captions:sound.captions} } : {}), ...sound.dubs };
  writeFileSync(path.join(run.dir, 'listen.html'), narrationPlayer({title, languages, audio}));
  return { ...tracks, player:run.url+'listen.html', transcript: run.url+'transcript.json', chapters: run.url+'chapters.vtt' };
}

/** cut.py — constant text: the scenes' renders joined in the film's order in Blender's sequencer, their sound with them */
export function cutPy() {
  return String.raw`"""
cut.py - a mojulo film's scenes joined into one cut (mojulo film).

Each scene's own film (scenes/<id>/blender/film/film-<preset>.mp4, made by its pack's film_render.py) laid end to end in
film.json's order on Blender's sequencer, picture and sound, then encoded as cut-<preset>.mp4. A scene not rendered yet
is said and left out.

  blender -b --python cut.py -- [--preset draft|final] [--locale fr]
"""
import bpy
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))


def _opt(name, default=None):
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    return a[a.index(name) + 1] if name in a and a.index(name) + 1 < len(a) else default


def main():
    with open(os.path.join(HERE, 'film.json')) as f:
        F = json.load(f)
    preset, locale = _opt('--preset', 'draft'), _opt('--locale')
    sc = bpy.context.scene
    sc.render.fps = int(F['fps'])
    seq = sc.sequence_editor_create()
    strips = seq.strips if hasattr(seq, 'strips') else seq.sequences
    frame, w, h = 1, None, None
    for sid in F['order']:
        clip = os.path.join(HERE, 'scenes', sid, 'blender', 'film', 'film-%s%s.mp4' % (preset, '-' + locale if locale else ''))
        if not os.path.exists(clip):
            print('[mojulo cut] scene %s has no %s render yet (%s): left out' % (sid, preset, clip))
            continue
        movie = strips.new_movie(sid, clip, channel=1, frame_start=frame)
        try:
            strips.new_sound(sid + ':sound', clip, channel=2, frame_start=frame)
        except Exception as e:
            print('[mojulo cut] %s: no sound (%s)' % (sid, e))
        if w is None and hasattr(movie, 'elements') and movie.elements:
            w, h = movie.elements[0].orig_width, movie.elements[0].orig_height
        frame += movie.frame_final_duration
    if frame == 1:
        raise SystemExit('[mojulo cut] nothing to cut: render the scenes first (each pack\'s film_render.py)')
    sc.frame_start, sc.frame_end = 1, frame - 1
    if w:
        sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
    if hasattr(sc.render.image_settings, 'media_type'):
        sc.render.image_settings.media_type = 'VIDEO'
    sc.render.image_settings.file_format = 'FFMPEG'
    sc.render.ffmpeg.format = 'MPEG4'
    sc.render.ffmpeg.codec = 'H264'
    sc.render.ffmpeg.audio_codec = 'AAC'
    sc.render.filepath = os.path.join(HERE, 'cut-%s%s.mp4' % (preset, '-' + locale if locale else ''))
    bpy.ops.render.render(animation=True)
    print('MOJ_FILM_CUT_DONE', sc.render.filepath)


main()
`;
}

/** The Blender run: each scene's pack, within a budget, resumable (see the header) */
async function runBlender(row, F, played, ids) {
  const { writeSceneFilm, packTitle } = await import('@/lib/mcp/tools/scene-film.js');
  const { SCENE_PACK_REV } = await import('@/lib/graph/actor/scene-film.js');
  const { getRow } = await store();
  const prev = row.manifest.made?.blender ?? null;
  const run = await runFolder(row, 'blender', prev?.motion_ref ?? null), title = F.title ?? row.title ?? 'film', fps = 24;
  const budget = Number(process.env.MOJULO_RUN_BUDGET_MS) || FILM_BUDGET_MS, t0 = Date.now(), cache = new Map();
  const scenes = { ...(prev?.scenes ?? {}) }, pending = [], out = {};
  for (const id of ids) {
    const P = played[id], stamp = sceneStamp(F, id), dir = path.join(run.dir, 'scenes', id, 'blender');
    if (P.error) { out[id] = { error: P.error }; continue; }
    // (kept: the same scene, made by this pack's scripts; a pack of an older revision is made again)
    if (scenes[id]?.stamp === stamp && scenes[id]?.pack === SCENE_PACK_REV && existsSync(path.join(dir, 'scene.json'))) { out[id] = { kept: true }; continue; }
    if (Date.now() - t0 > budget) { pending.push(id); continue; }
    const film = await writeSceneFilm({ outDir: dir, screenplay: sceneScreenplay(F, id), getRow, title: packTitle(`${title} ${id}`), style: F.style ?? null, grain: F.grain ?? null, grade: F.grade ?? null, fps, prepared: P.prep, cache, render: F.render ?? null });
    // Include direction in the pack hash so a changed look expires rendered frames.
    writeFileSync(path.join(dir, 'studio-look.json'), JSON.stringify({ look: sceneLook(F, F.scenes.find(s => s.id === id)) }));
    scenes[id] = { stamp, pack: SCENE_PACK_REV, at: new Date().toISOString() };
    out[id] = { actors: Object.fromEntries(Object.entries(film.actors).map(([w, A]) => [w, { seconds: A.seconds, plays: A.plays }])), files: film.files.length };
  }
  const order = sceneOrder(F);
  writeFileSync(path.join(run.dir, 'film.json'), `${JSON.stringify({ source: 'mojulo', title, fps, look: F.look ?? 'film', sceneLooks: Object.fromEntries(F.scenes.map(s => [s.id, sceneLook(F,s)])), order }, null, 2)}\n`);
  writeFileSync(path.join(run.dir, 'cut.py'), cutPy());
  writeFileSync(path.join(run.dir, 'FILM.md'), `# ${title} — a mojulo film for Blender\n\n${order.length} scenes, each its own Blender film pack under \`scenes/<id>/blender/\` (its SCENE.md says how to build and render it). Build each, render each (\`film_render.py -- --preset draft\` or \`final\`), then join them:\n\n    <blender> -b --python cut.py -- --preset draft\n\n${order.map((id) => `- ${id}: ${scenes[id] ? `made ${scenes[id].at}` : pending.includes(id) ? 'pending (the next run makes it)' : 'not made'}`).join('\n')}\n\nThe look is ${F.look ?? 'film'}: \`look.py -- --look ${F.look ?? 'film'}\` in each scene.\n`);
  await fileRun(row, run, title, { scenes: order, pending });
  return { run, made: { motion_ref: run.ref, scenes, ...(pending.length ? { pending } : {}) }, out, pending };
}

/** The film shot in mojulo: each scene on its set's page, within a budget, resumable; then the cut (see the header) */
async function runNative(row, F, played, ids) {
  const { writeNativeFilm, packTitle, NATIVE_REV } = await import('@/lib/mcp/tools/scene-film.js');
  const { getRow } = await store();
  const prev = row.manifest.made?.native ?? null;
  const run = await runFolder(row, 'film', prev?.motion_ref ?? null), title = F.title ?? row.title ?? 'film', fps = 24;
  const budget = Number(process.env.MOJULO_RUN_BUDGET_MS) || FILM_BUDGET_MS, t0 = Date.now();
  const scenes = { ...(prev?.scenes ?? {}) }, pending = [], out = {}, advice = [];
  const record = (id) => path.join(run.dir, 'scenes', id, 'film.json');
  for (const id of ids) {
    const P = played[id], stamp = sceneStamp(F, id), dir = path.join(run.dir, 'scenes', id);
    if (P.error) { out[id] = { error: P.error }; continue; }
    // (kept: the same scene, shot by this revision, its video still there)
    if (scenes[id]?.stamp === stamp && scenes[id]?.rev === NATIVE_REV && existsSync(path.join(dir, 'film.mp4')) && existsSync(record(id))) { out[id] = { kept: true }; continue; }
    if (Date.now() - t0 > budget) { pending.push(id); continue; }
    mkdirSync(dir, { recursive: true });
    // (each scene's video is silent: the cut lays the film's sound, scene by scene, as the animatic's is laid)
    // (a take too long for what is left of the budget is shot as far as it goes: its frames stay, the next call goes on)
    const N = await writeNativeFilm({ dir, look: sceneLook(F, F.scenes.find(s => s.id === id)), prepared: P.prep, plan: P.plan, getRow, title: packTitle(`${title} ${id}`), fps, mux: false, stamp, budgetMs: Math.max(NATIVE_FLOOR_MS, budget - (Date.now() - t0)) });
    for (const a of N.advice) advice.push({ ...a, scene: id });
    if (N.pending) { pending.push(id); out[id] = { pending: N.pending, took: N.took }; continue; }
    writeFileSync(record(id), `${JSON.stringify({ stamp, rev: NATIVE_REV, seconds: N.seconds, frames: N.frames, fps, shots: N.shots, ...(N.sound ? { sound: N.sound } : {}) }, null, 2)}\n`);
    scenes[id] = { stamp, rev: NATIVE_REV, at: new Date().toISOString(), seconds: N.seconds };
    out[id] = { video: `${run.url}scenes/${id}/film.mp4`, seconds: N.seconds, frames: N.frames, shots: N.shots.map((s) => ({ n: s.n, name: s.name, still: `${run.url}scenes/${id}/${s.still}` })), cast: N.cast, took: N.took };
  }
  // THE CUT: every scene of the film, in its order, as it is now written; made once each is shot
  const order = sceneOrder(F), shot = (id) => scenes[id]?.stamp === sceneStamp(F, id) && scenes[id]?.rev === NATIVE_REV && existsSync(path.join(run.dir, 'scenes', id, 'film.mp4')) && existsSync(record(id));
  let cut = null;
  if (order.length && order.every(shot)) {
    const { resolveFfmpeg, runFfmpeg } = await import('@/lib/motion/ffmpeg');
    const placed = [];
    let at = 0;
    for (const id of order) { const R = JSON.parse(readFileSync(record(id), 'utf8')); placed.push({ id, at, len: R.seconds, dir: path.join(run.dir, 'scenes', id), sound: R.sound ?? null, plan: played[id].plan, prep: played[id].prep }); at += R.seconds; }
    const list = path.join(run.dir, 'cut.txt'), mp4 = path.join(run.dir, 'motion.mp4');
    writeFileSync(list, placed.map((p) => `file '${path.join('scenes', p.id, 'film.mp4')}'`).join('\n') + '\n');
    // (the scenes are one encode: joined without another)
    await runFfmpeg(await resolveFfmpeg(), ['-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', mp4]);
    const tracks = await cutSound(run, placed, at, mp4, { title, fps, seconds: at });
    cut = { mp4: `${run.url}motion.mp4`, file: mp4, seconds: r3(at), scenes: placed.map((p) => ({ id: p.id, at: r3(p.at), seconds: r3(p.len) })), ...(tracks ? { tracks } : {}) };
  }
  await fileRun(row, run, title, { scenes: order, pending, ...(cut ? { durationSec: cut.seconds, fps } : {}) });
  return { run, made: { motion_ref: run.ref, scenes, ...(pending.length ? { pending } : {}), ...(cut ? { cut: { at: new Date().toISOString(), stamp: orderStamp(F), seconds: cut.seconds } } : {}) }, out, pending, cut, advice };
}

/** forge_motion's `film` argument (see the header) */
export async function filmHandler(arg) {
  if (!isPlain(arg)) throw new Error(`film: { write } | { order } | { ref, patch } | { ref, approve } | { ref, run } | { ref, deliver } | { ordered_by } | { ref } (${FILM_MANUAL})`);
  if (isPlain(arg.narration) && arg.narration.timeline !== undefined) {
    if (Object.keys(arg).length !== 1) throw Error('A timed narration takes no other film arguments');
    const { narrateTimeline } = await import('@/lib/mcp/tools/film-narration.js');
    return narrateTimeline(arg.narration);
  }
  const { SketchRepository, getRow, outcomeUrlFor, outcomeDirFor } = await store();
  if (arg.narration !== undefined && (!arg.ref || Object.keys(arg).some(k => !['ref','narration','run'].includes(k)) ||
      (arg.run !== undefined && (!FILM_RUNS.includes(arg.run) || arg.narration?.mode !== 'render'))))
    throw Error('film.narration requires a saved film ref. Only render may include a run.');
  // ── a client asking what it has ordered: every film made to its order, and how far each has got ──
  if (arg.ordered_by !== undefined) {
    if (typeof arg.ordered_by !== 'string' || !arg.ordered_by) throw new Error('film: ordered_by is the client\'s ref (the game or gameworld that ordered)');
    const films = [];
    for (const R of SketchRepository.listByKinds({ kinds: [FILM_KIND] }).filter((x) => x.manifest?.film?.order?.from === arg.ordered_by)) {
      const F = R.manifest.film, made = R.manifest.made ?? {}, read = filmReadout(F, await playFilm(F, { getRow }), { sets: setsOf(F, getRow), approvals: R.manifest.approvals ?? {}, made, ref: R.ref, progress: await renderProgressOf(made) });
      films.push({ ref: R.ref, title: F.title ?? R.title, ...read.order, ...(made.delivered ? { returned: made.delivered } : {}) });
    }
    return { ok: true, ordered_by: arg.ordered_by, films, message: films.length ? `${films.length} film(s) ordered by ${arg.ordered_by}: ${films.map((f) => `${f.ref} (${f.ready ? (f.returned ? 'handed back' : 'ready') : `${f.waiting.length} event(s) to go`})`).join(', ')}.` : `No film was ordered by ${arg.ordered_by}.` };
  }
  // ── an order: a client's characters, places and events, written as a film (film/order.js) ──
  if (arg.order !== undefined) {
    if (arg.write !== undefined || arg.patch !== undefined) throw new Error('film: an order writes the film: order, not with write or patch');
    arg = { ...arg, write: filmOfOrder(arg.order, { kindOf: (ref) => (getRow(ref)?.manifest?.kind === 'persona' ? 'persona' : 'hero') }) };
    delete arg.order;
  }
  const { applyManifestPatch } = await import('@/lib/mcp/tools/manifest-patch.js');
  const extra = Object.keys(arg).filter((k) => !['ref', 'write', 'patch', 'approve', 'run', 'scenes', 'title', 'deliver', 'narration', 'read'].includes(k));
  if (extra.length) throw new Error(`film takes ref, write, order, patch, approve, run, deliver, read, ordered_by, scenes, title (not ${extra.join(', ')}; ${FILM_MANUAL})`);
  if (arg.read !== undefined && arg.read !== 'scripts') throw new Error("film: read is 'scripts' (each scene's script in the cut's order and each part's sheet, beside the readout)");
  if (arg.write !== undefined && arg.patch !== undefined) throw new Error('film: write or patch, not both');
  let row = arg.ref ? getRow(arg.ref) : null;
  if (arg.ref && (!row || !isFilmKind(row.manifest?.kind))) throw new Error(`film: '${arg.ref}' is ${row ? `a ${row.manifest?.kind ?? 'sketch'}` : 'no sketch'}, not a film (film: { write } makes one)`);
  if (!row && arg.write === undefined) throw new Error(`film: a new film is { write: { cast, scenes } }; an existing one is { ref } (${FILM_MANUAL})`);
  const did = [];
  // ── write ──
  if (arg.write !== undefined || arg.patch !== undefined) {
    let F = arg.write !== undefined ? arg.write : applyManifestPatch(row.manifest.film, arg.patch).manifest;
    if (F.order?.dramaturgy && arg.patch?.some(op => /^\/order(\/|$)/.test(op.path))) F = reflowFilm(F, row.manifest.film);
    readFilm(F);
    // A LOCATION IN WORDS: a set asked for (a sentence, or a geocube preset and how it is laid) is made into a geocube
    // here, once, and its ref kept beside the words; asked for differently later, the same world is changed in place
    for (const [id, V] of Object.entries(F.sets ?? {})) {
      if (typeof V === 'string') { if (!getRow(V)?.manifest) throw new Error(`film: set ${id} names '${V}', which is no stored world`); continue; }
      const { createSketchHandler, updateSketchHandler } = await import('@/lib/mcp/tools/sketch-mint.js');
      // (asked for as it was when the film was last written: the place it made then is the place)
      const ask = setAsk(V), before = row?.manifest?.film?.sets?.[id], was = before && typeof before === 'object' ? before : null;
      const ref = V.ref ?? was?.ref ?? null, had = ref ? getRow(ref) : null;
      if (had?.manifest && was && JSON.stringify(setAsk(was)) === JSON.stringify(ask)) { F = { ...F, sets: { ...F.sets, [id]: { ...ask, ref } } }; continue; }
      // INDOORS: a room asked for is drafted and decorated by the interior designer (tools/interior.js): its house
      // section first, then the room fitted out. Asked for in another style or brief, the same room is redecorated;
      // another room, size or openings is another room
      if (isRoomAsk(V)) {
        const { designInteriorHandler } = await import('@/lib/mcp/tools/interior.js');
        const shell = (a) => JSON.stringify([a.room, a.size ?? null, a.windows ?? null, a.doors ?? null]);
        const redo = had?.manifest?.kind === 'interior' && was && shell(setAsk(was)) === shell(ask);
        try {
          const out = redo
            ? await designInteriorHandler({ ref: had.ref, ...(ask.style ? { style: ask.style } : {}), ...(ask.brief ? { brief: ask.brief } : {}) })
            : await designInteriorHandler({ title: `${F.title ?? arg.title ?? 'film'} · ${id}`, section: { room: ask.room, size: ask.size ?? ROOM_SIZE, windows: ask.windows ?? ['S'], doors: ask.doors ?? [{ wall: 'N', to: 'hall' }] }, ...(ask.style ? { style: ask.style } : {}), ...(ask.brief ? { brief: ask.brief } : {}) });
          F = { ...F, sets: { ...F.sets, [id]: { ...ask, ref: out.ref } } };
          did.push(`${redo ? 'redecorated' : 'made'} the set ${id}`);
        } catch (e) { throw new Error(`film: set ${id}: ${e.message}`); }
        continue;
      }
      try {
        const out = had?.manifest?.kind === 'geocube'
          ? await updateSketchHandler({ ref: had.ref, manifest: { kind: 'geocube', ...ask } })
          : await createSketchHandler({ title: `${F.title ?? arg.title ?? 'film'} · ${id}`, manifest: { kind: 'geocube', ...ask } });
        F = { ...F, sets: { ...F.sets, [id]: { ...ask, ref: out.ref ?? had.ref } } };
        did.push(`${had?.manifest?.kind === 'geocube' ? 'remade' : 'made'} the set ${id}`);
      } catch (e) { throw new Error(`film: set ${id}: ${e.message}`); }
    }
    for (const [w, C] of Object.entries(F.cast)) {
      if (typeof C.persona === 'string' && getRow(C.persona)?.manifest?.kind !== 'persona') throw new Error(`film: cast.${w}.persona '${C.persona}' is not a persona (create_character as 'persona')`);
      if (typeof C.hero === 'string' && !getRow(C.hero)?.manifest?.hero) throw new Error(`film: cast.${w}.hero '${C.hero}' is not a hero (create_character as 'hero')`);
    }
    F = await bindFilmVoices(F);
    const manifest = { kind: FILM_KIND, film: F, ...(row?.manifest.approvals ? { approvals: row.manifest.approvals } : {}), ...(row?.manifest.made ? { made: row.manifest.made } : {}) };
    const title = arg.title ?? F.title ?? row?.title ?? 'film';
    if (row) { SketchRepository.update({ ref: row.ref, manifest, ...(arg.title ? { title } : {}) }); did.push(arg.write !== undefined ? 'rewritten' : 'patched'); }
    else { row = SketchRepository.create({ title, manifest }); did.push('written'); }
    row = getRow(row.ref);
  }
  let narration;
  if (arg.narration !== undefined) {
    const { narrateFilm } = await import('@/lib/mcp/tools/film-narration.js');
    const { film, report } = await narrateFilm(row.manifest.film, arg.narration);
    narration = report;
    if (report.mode === 'preview') return { ok:true, ref:row.ref, narration };
    if (JSON.stringify(getRow(row.ref)?.manifest) !== JSON.stringify(row.manifest))
      throw Error('Film changed during synthesis. Read it again before applying narration.');
    if (report.cues.some(c => c.action === 'synthesize')) {
      SketchRepository.update({ ref:row.ref, manifest:{ ...row.manifest, film } });
      row = getRow(row.ref);
      did.push('narrated');
    }
  }
  const F = row.manifest.film;
  // ── approve ──
  if (arg.approve !== undefined) {
    if (!isPlain(arg.approve)) throw new Error("film: approve is { <scene id>: 'board' | null }");
    const approvals = { ...(row.manifest.approvals ?? {}) };
    for (const [id, v] of Object.entries(arg.approve)) {
      if (!F.scenes.some((S) => S.id === id)) throw new Error(`film: approve: no scene '${id}' (${F.scenes.map((S) => S.id).join(', ')})`);
      if (v === null) delete approvals[id];
      else if (v === 'board') approvals[id] = { board: sceneStamp(F, id), at: new Date().toISOString() };
      else throw new Error(`film: approve.${id} is 'board' (the person has looked at its board) or null (withdrawn)`);
    }
    SketchRepository.update({ ref: row.ref, manifest: { ...row.manifest, approvals } });
    row = getRow(row.ref);
    did.push('approved');
  }
  // ── play, and run ──
  const played = await playFilm(F, { getRow });
  let ran = null;
  if (arg.run !== undefined) {
    if (!FILM_RUNS.includes(arg.run)) throw new Error(`film: run is ${FILM_RUNS.join(' | ')}`);
    const ids = arg.scenes === undefined ? sceneOrder(F) : arg.scenes;
    if (!Array.isArray(ids) || !ids.every((id) => F.scenes.some((S) => S.id === id))) throw new Error(`film: scenes is a list of the film's scene ids (${F.scenes.map((S) => S.id).join(', ')})`);
    const made = { ...(row.manifest.made ?? {}) };
    if (arg.run === 'film') {
      const R = await runNative(row, F, played, ids);
      made.native = R.made;
      ran = { run: 'film', motion_ref: R.run.ref, scenes: R.out, ...(R.cut ? { cut: R.cut } : {}), ...(R.advice.length ? { advice: R.advice } : {}), ...(R.pending.length ? { pending: R.pending, resume: "film: { ref, run: 'film' } again: scenes already shot are kept" } : {}), note: 'Shot on each set\'s own World page: the cast acting on it, what the world moves in the picture. Looked at by no one yet: each shot\'s still is a frame of it.' };
    } else if (arg.run === 'blender') {
      const R = await runBlender(row, F, played, ids);
      made.blender = R.made;
      ran = { run: 'blender', motion_ref: R.run.ref, dir: R.run.dir, film_md: `${R.run.url}FILM.md`, scenes: R.out, ...(R.pending.length ? { pending: R.pending, resume: "film: { ref, run: 'blender' } again: made scenes are kept" } : {}), note: 'Blender runs on the operator\'s machine; mojulo did not launch it. Build and render each scene as its SCENE.md says, then cut.py joins them.' };
    } else {
      const R = await runBoards(row, F, played, ids, { animatic: arg.run === 'animatic' });
      made.storyboard = R.made;
      if (arg.run === 'animatic') made.animatic = { motion_ref: R.run.ref, at: R.made.at };
      const readoutNow = filmReadout(F, played, { sets: setsOf(F, getRow), approvals: row.manifest.approvals ?? {}, made, ref: row.ref });
      writeFileSync(path.join(R.run.dir, 'index.html'), filmBookHtml({ film: { ...F, title: F.title ?? row.title }, readout: readoutNow, boards: R.boards }));
      ran = { run: arg.run, motion_ref: R.run.ref, page: `${R.run.url}index.html`, scenes: R.out.scenes, ...(R.out.cut ? { cut: R.out.cut } : {}) };
    }
    SketchRepository.update({ ref: row.ref, manifest: { ...row.manifest, made } });
    row = getRow(row.ref);
  }
  let progress = await renderProgressOf(row.manifest.made);
  // ── deliver: the cutscene handed back to who ordered it ──
  let delivery = null;
  if (arg.deliver !== undefined) {
    if (arg.deliver !== true) throw new Error('film: deliver is true (hand the cutscene back to who ordered it)');
    if (!F.order) throw new Error('film: this film was not made to an order (film: { order } makes one); its runs are its own');
    const made = row.manifest.made ?? {}, now = filmReadout(F, played, { sets: setsOf(F, getRow), approvals: row.manifest.approvals ?? {}, made, ref: row.ref, progress });
    const cutUrl = made.animatic?.motion_ref ? `${outcomeUrlFor(made.animatic.motion_ref)}motion.mp4` : null;
    const rendered = progress?.cut ? path.join(progress.dir, progress.cut) : null;
    const shotRef = made.native?.cut?.stamp === orderStamp(F) ? made.native.motion_ref : null;
    delivery = {
      to: F.order.from ?? null, ...(F.order.for ? { for: F.order.for } : {}), asked: F.order.deliver, film: row.ref, book: now.book,
      // (the video as a page reads it, and as a file the client copies into its own build)
      ...(cutUrl ? { animatic: cutUrl, animatic_file: path.join(outcomeDirFor(made.animatic.motion_ref), 'motion.mp4') } : {}), ...(rendered ? { rendered } : {}),
      // (the film shot in mojulo, where its cut is of the film as it is now written)
      ...(shotRef ? { filmed: `${outcomeUrlFor(shotRef)}motion.mp4`, filmed_file: path.join(outcomeDirFor(shotRef), 'motion.mp4') } : {}),
      events: now.order.events.map((E) => ({ id: E.id, state: E.state, ...(boardsOf(made, outcomeUrlFor)[E.id] ? { board: boardsOf(made, outcomeUrlFor)[E.id].page } : {}) })),
      ready: now.order.ready, ...(now.order.waiting.length ? { waiting: now.order.waiting } : {}),
      at: new Date().toISOString(), stamp: orderStamp(F),
    };
    // (handed back as it stands: an order not ready yet is said so, never refused)
    SketchRepository.update({ ref: row.ref, manifest: { ...row.manifest, made: { ...made, delivered: delivery } } });
    row = getRow(row.ref);
    did.push(delivery.ready ? 'delivered' : 'delivered as it stands');
    progress = await renderProgressOf(row.manifest.made);
  }
  const readout = filmReadout(F, played, { sets: setsOf(F, getRow), approvals: row.manifest.approvals ?? {}, made: row.manifest.made ?? {}, ref: row.ref, progress });
  return {
    ...(narration ? { narration } : {}),
    ...(progress ? { render: progress } : {}),
    ok: true, ref: row.ref, url: `/sketches/${encodeURIComponent(row.ref)}`, ...(did.length ? { did } : {}), ...(ran ? { ran } : {}), ...(delivery ? { delivery } : {}),
    ...readout,
    ...(arg.read === 'scripts' ? filmWords(F) : {}),
    message: `Film ${row.ref}${did.length ? ` (${did.join(', ')})` : ''}: ${readout.scenes.length} scenes, ${readout.departments.filter((D) => D.state === 'advised').length} departments with advice.`
      + (ran ? ` Ran ${ran.run}${ran.cut ? `: the cut ${ran.cut.mp4} (${ran.cut.seconds} s)` : ran.page ? `: ${ran.page}` : ran.film_md ? `: ${ran.film_md}` : ''}${ran.pending ? `; ${ran.pending.length} scene(s) pending (run again)` : ''}.` : '')
      + ` The book: ${readout.book}.${readout.next[0] ? ` Next: ${readout.next[0].try}` : ''}`,
  };
}
