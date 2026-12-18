/** An explicit, host-enabled narration pass. The recipe chooses readings, never executables. */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash, randomUUID } from 'node:crypto';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { actScene } from '@/lib/graph/actor/scene.js';
import { sceneOrder, sceneScreenplay } from '@/lib/graph/film/film.js';
import { bindLine, readRecording, decodeWav } from '@/lib/graph/face-acting/recordings.js';
import { LOCALE, spokenText } from './scene-voice.js';

const invoke = promisify(execFile);
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const object = x => x && typeof x === 'object' && !Array.isArray(x);
function keys(x, allowed, label) {
  if (!object(x) || Object.keys(x).some(k => !allowed.includes(k))) throw Error(label + ' accepts ' + allowed.join(', '));
}
function preset(name) {
  if (typeof name !== 'string' || !/^[a-zA-Z0-9_]{1,64}$/.test(name)) throw Error('Supply a stock voice id, for example af_heart');
  return name;
}

async function speak(job, dir, worker) {
  const python = worker.endsWith('.py');
  if (!path.isAbsolute(worker) || !(python || worker.endsWith('.mjs'))) throw Error('MOJULO_VOICE_WORKER must be an absolute speak.py or speak.mjs path');
  const command = python ? process.env.MOJULO_VOICE_PYTHON || 'python3' : process.execPath;
  const file = path.join(dir, job.key + '.wav');
  const args = [worker, '--text', job.text, '--voice', job.voice, '--speed', String(job.speed), '--out', file];
  if (job.timings) args.push('--timings');
  let info;
  try {
    const { stdout } = await invoke(command, args, { timeout: 180000, maxBuffer: 1048576 });
    info = JSON.parse(stdout.trim().split('\n').at(-1));
  } catch (e) {
    throw Error('Voice worker failed for ' + job.id + ' (' + (e.code ?? 'invalid response') + '). Check the local worker and voice installation.');
  }
  if (!info?.ok || info.path !== file || info.voice !== job.voice || statSync(file).size > 32000000) throw Error('Invalid worker response for ' + job.id);
  const { samples, sampleRate, channels } = decodeWav(readFileSync(file));
  const rms = Math.sqrt(samples.reduce((sum, s) => sum + s*s, 0) / samples.length);
  if (channels !== 1 || sampleRate < 8000 || !Number.isFinite(rms) || rms < .001 || !Number.isFinite(info.seconds) || Math.abs(info.seconds - samples.length/sampleRate) > .02)
    throw Error('Silent or mistimed worker recording for ' + job.id);
  let audio = file;
  if (job.end && samples.length/sampleRate > job.end-job.start) {
    const { resolveFfmpeg, runFfmpeg } = await import('@/lib/motion/ffmpeg');
    const tempo = samples.length/sampleRate/(job.end-job.start)+.02;
    if (tempo > 1.32) throw Error(job.id+' exceeds the cue window. Shorten the text or increase speed.');
    audio = file+'.fit.wav';
    await runFfmpeg(await resolveFfmpeg(), ['-i', file, '-af', 'atempo='+tempo, audio]);
    const fitted = decodeWav(readFileSync(audio));
    if (!fitted.samples.length || fitted.samples.length/fitted.sampleRate > job.end-job.start) throw Error('Cannot fit '+job.id);
  }
  const line = bindLine({ text: job.text, audio });
  if (job.timings && line.timing !== 'engine') throw Error('Missing phoneme timings for ' + job.id);
  return { ...line, synthesis: { key: job.key, voice: job.voice, speed: job.speed, model: info.model } };
}

export async function narrateFilm(F, spec, timeline = null) {
  keys(spec, ['mode','voice','cast','speed','dubs','replace','timings'], 'film.narration');
  const { mode = 'preview', speed = 1, cast = {}, dubs = {}, replace = false, timings = false } = spec;
  if (!['preview','render'].includes(mode) || !Number.isFinite(speed) || speed < .5 || speed > 2 || typeof replace !== 'boolean' || typeof timings !== 'boolean')
    throw Error('Use narration mode preview or render, speed 0.5–2 and boolean replace/timings');
  keys(cast, Object.keys(F.cast), 'narration.cast');
  const voice = preset(spec.voice ?? 'af_heart');
  Object.values(cast).forEach(preset);
  const film = structuredClone(F), order = sceneOrder(film);
  const worker = process.env.MOJULO_VOICE_WORKER;
  if (!object(dubs)) throw Error('dubs takes a map of languages');
  for (const [locale, dub] of Object.entries(dubs)) {
    if (!LOCALE.test(locale) || locale.split('-')[0] === 'en') throw Error('Expected a non-English dub language tag');
    keys(dub, ['voice','cast','lines'], 'dub ' + locale);
    preset(dub.voice);
    keys(dub.cast ?? {}, Object.keys(F.cast), 'dub cast');
    Object.values(dub.cast ?? {}).forEach(preset);
    keys(dub.lines, order, 'dub lines by scene');
  }
  const jobs = [];
  for (const id of order) {
    const scene = film.scenes.find(s => s.id === id);
    const sp = sceneScreenplay(film, id);
    delete sp.voice; delete sp.dub;
    const turns = timeline?.cues ?? actScene(sp).turns;
    for (const [locale, dub] of [['en', null], ...Object.entries(dubs)]) {
      const lines = dub ? dub.lines[id] ?? [] : turns.map(t => timeline ? t.text : spokenText(t.text));
      if (!Array.isArray(lines) || lines.length !== turns.length) throw Error(locale + ' needs ' + turns.length + ' lines for ' + id);
      if (!turns.length) continue;
      const map = dub ? ((scene.dub ??= {})[locale] ??= {}) : (scene.voice ??= {});
      turns.forEach(({who}, i) => {
        const text = lines[i], line = i+1, old = map[line];
        if (typeof text !== 'string' || !text.trim() || text.length > 2000 || text.includes('\0')) throw Error('Invalid narration text for ' + id + ' line ' + line);
        const name = dub ? dub.cast?.[who] ?? dub.voice : cast[who] ?? voice;
        const window = timeline ? [turns[i].start,turns[i].end] : null;
        const key = hash([locale,text,name,speed,timings,worker,process.env.MOJULO_VOICE_REV,window]);
        const keep = !replace && old && !old.synthesis;
        if (keep && old.text && old.text !== text) throw Error('Recording text changed at ' + id + ' line ' + line + '. Supply a new recording or set replace explicitly.');
        const cached = !replace && old?.synthesis?.key === key && readRecording(old.recording);
        jobs.push({map, line, id:id+'/'+locale+'/'+line, scene:id, locale, who, voice:name, speed, text, timings, key, ...(window ? {start:window[0], end:window[1]} : {}), action:keep?'preserve':cached?'reuse':'synthesize'});
      });
    }
  }
  const pending = jobs.filter(j => j.action === 'synthesize');
  if (mode === 'render' && pending.length) {
    if (!worker) throw Error('Set MOJULO_VOICE_WORKER on the host or supply recorded scene voice/dub WAVs. Preview works offline.');
    if (worker.endsWith('.mjs') && pending.some(j => j.locale !== 'en' || timings)) throw Error('Dubs and phoneme timing require speak.py');
    const dir = mkdtempSync(path.join(tmpdir(),'mojulo-narrate-'));
    try {
      const done = new Map();
      for (const job of pending) {
        if (!done.has(job.key)) done.set(job.key, await speak(job, dir, worker));
        job.map[job.line] = done.get(job.key);
      }
    } finally { rmSync(dir, {recursive:true,force:true}); }
  }
  const cues = jobs.map(({map,key,...job}) => {
    const take = job.action === 'synthesize' && mode === 'preview' ? null : map[job.line];
    return {...job, ...(take ? { recording:take.recording, seconds:take.seconds, timing:take.timing } : {})};
  });
  return { film, report:{mode, configured:!!worker, pending:mode === 'preview'?pending.length:0, cues} };
}

/** Off-screen narration for already timed animation, without inventing actors or changing the cut. */
export async function narrateTimeline({ timeline, ...spec }) {
  keys(timeline, ['seconds','cues'], 'timeline');
  const { seconds, cues } = timeline;
  if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 1800 || !Array.isArray(cues) || !cues.length)
    throw Error('Expected a timeline up to 1800 seconds and at least one cue');
  if (spec.timings) throw Error('Engine phoneme timing requires a scene. Timed narration fits the audio to the picture.');
  let last = 0;
  const turns = cues.map(c => {
    keys(c, ['start','end','text','who'], 'cue');
    const { start,end,who='narrator' } = c;
    if (![start,end].every(Number.isFinite) || start < last || end-start < .1 || end > seconds ||
        typeof who !== 'string' || !/^[a-z][a-z0-9_]{0,39}$/.test(who)) throw Error('Invalid speaker or overlapping/out-of-range cue');
    last = end;
    return {...c,who};
  });
  const cast = Object.fromEntries(turns.map(t => [t.who,{}]));
  const {film,report} = await narrateFilm({cast,scenes:[{id:'track',cast}]},spec,{cues:turns});
  if (report.mode === 'preview') return {ok:true,narration:report};
  const { outcomeDirFor, outcomeUrlFor } = await import('@/lib/outcomes-paths');
  const { voiceTrack, wavOf } = await import('./scene-voice.js');
  const { srt, vtt } = await import('@/lib/graph/persona/captions.js');
  const ref = 'mo_'+randomUUID().replaceAll('-','').slice(0,12), dir = outcomeDirFor(ref);
  const files = {};
  mkdirSync(dir,{recursive:true});
  try {
    const scene = film.scenes[0];
    for (const [locale,voice] of Object.entries({en:scene.voice,...scene.dub})) {
      const track = voiceTrack({seconds,turns:turns.map(t=>({at:t.start}))}, {}, {voice,screen:t=>t});
      const lines = report.cues.filter(q=>q.locale===locale);
      const audio = locale+'.wav';
      writeFileSync(path.join(dir,audio),wavOf(track));
      writeFileSync(path.join(dir,locale+'.vtt'),vtt(lines));
      writeFileSync(path.join(dir,locale+'.srt'),srt(lines));
      files[locale] = {audio, vtt:locale+'.vtt', srt:locale+'.srt'};
    }
    writeFileSync(path.join(dir,'transcript.json'),JSON.stringify({seconds,files,cues:report.cues},null,2));
    writeFileSync(path.join(dir,'recipe.json'),JSON.stringify({film:{narration:{timeline,...spec}}},null,2));
  } catch (e) { rmSync(dir,{recursive:true,force:true}); throw e; }
  return {ok:true,motion_ref:ref,outcome_dir:dir,url:outcomeUrlFor(ref),files,narration:report};
}
