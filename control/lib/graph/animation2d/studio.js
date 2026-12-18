import { rigRegister, rigTracks } from './rig-track.js';
import { actingTracks } from './acting.js';
import { coverage, shotView } from './coverage.js';
// The order is the client's brief. The bible keeps approved design decisions and inventory.
// Recompute the plan on every read. Time and event ids never become part of a drawing's key.
const object = (v) => v && typeof v === 'object' && !Array.isArray(v);
const nonempty = (s) => typeof s === 'string' && s.trim().length > 0;
const id = (s) => nonempty(s) && /^[a-zA-Z0-9_-]+$/.test(s);
function check(ok, message) {
  if (!ok) throw new TypeError(message);
}

import { studioLook, studioDirection } from '../scene/studio-looks.js';
export function plan2D(input) {
  const { order, bible } = input ?? {};
  check(input?.version === 1 && object(order) && object(bible), 'Expected version 1, order and bible');
  check(
    nonempty(order.title) && Number.isInteger(order.fps) && order.fps > 0,
    'Expected title and positive integer fps',
  );
  check(Array.isArray(order.events) && order.events.length, 'Expected events');
  check(
    object(bible.cast) && object(bible.places) && object(bible.inventory) && nonempty(bible.finish),
    'Incomplete bible',
  );
  const jobs = new Map(),
    seen = new Set();
  function need(key, kind, brief, event, dependency = null) {
    if (!jobs.has(key)) {
      const entry = Object.hasOwn(bible.inventory, key) ? bible.inventory[key] : null;
      if (entry != null)
        check(
          object(entry) && nonempty(entry.ref) && ['approved', 'review'].includes(entry.status),
          'Bad inventory entry ' + key,
        );
      const action = !entry
        ? kind === 'pass'
          ? 'render'
          : 'generate'
        : entry.status === 'review'
          ? 'review'
          : 'reuse';
      jobs.set(key, { key, kind, action, brief, dependency, ref: entry?.ref ?? null, events: [] });
    }
    const job = jobs.get(key);
    if (!job.events.includes(event)) job.events.push(event);
    return job;
  }

  if (order.look !== undefined) studioLook(order.look);
  if (order.rigRegister !== undefined) rigRegister(order.rigRegister);
  const events = order.events.map((e) => {
    check(id(e?.id) && !seen.has(e.id) && nonempty(e.notes), 'Expected unique event id and notes');
    seen.add(e.id);
    check(Number.isSafeInteger(e.frames) && e.frames > 0, 'Bad duration for ' + e.id);
    const keys = new Set(),
      waiting = [],
      exposures = [];
    if (e.look !== undefined) studioLook(e.look);
    const rigs = rigTracks(e, bible);
    const register = e.rigRegister === undefined ? order.rigRegister : rigRegister(e.rigRegister);
    const shots = coverage(e);
    const acting = actingTracks(e);
    for (const [index, shot] of shots.entries()) {
      const cut = e.shots?.[index];
      if (cut?.rigRegister !== undefined) shot.rigRegister = rigRegister(cut.rigRegister);
      const look = cut?.look !== undefined ? cut.look : (e.look ?? order.look);
      if (look !== undefined) {
        shot.look = studioLook(look);
        const direction = studioDirection(shot.look, bible.places?.[shot.place]?.vexar);
        if (direction?.depiction) shot.vexar = direction;
      }
      if (shot.place != null) {
        check(id(shot.place) && Object.hasOwn(bible.places, shot.place), 'Unknown place ' + shot.place);
        const p = bible.places[shot.place];
        check(
          nonempty(p?.brief) && ['paint', '3d'].includes(p.mode) && id(p.revision),
          'Invalid place ' + shot.place,
        );
        if (p.mode === '3d') check(nonempty(p.ref) && id(shot.camera), '3D pass needs a set ref and camera id');
        const pass = p.mode === '3d';
        const key = ['place', shot.place, p.revision, p.mode, ...(pass ? [shot.camera] : [])].join('/');
        shot.plate = key;
        keys.add(
          need(
            key,
            pass ? 'pass' : 'background',
            pass ? p.ref + ' / ' + shot.camera + ' / ' + p.brief : p.brief,
            e.id,
          ).key,
        );
      }
    }
    if (e.tracks != null) check(object(e.tracks), 'Expected tracks by actor');
    for (const [who, cues] of Object.entries(e.tracks ?? {})) {
      check(id(who) && Object.hasOwn(bible.cast, who), 'Unknown actor ' + who);
      const c = bible.cast[who];
      check(id(c?.revision) && nonempty(c.identity) && object(c.views), 'Invalid model ' + who);
      check(Array.isArray(cues) && cues.length && cues[0]?.[0] === 0, 'Start track at zero for ' + who);
      for (const [i, cue] of cues.entries()) {
        check(Array.isArray(cue) && cue.length >= 2 && cue.length <= 4, 'Expected [frame, view, eyes?, mouth?]');
        const [f, source, eyes = 'base', mouth = 'rest'] = cue;
        check(
          Number.isSafeInteger(f) && f < e.frames && (!i || f > cues[i - 1][0]),
          'Invalid cue time in ' + e.id,
        );
        check(id(source), 'Bad view id');
        for (const shot of shots) {
          const start = Math.max(f, shot.start),
            end = Math.min(cues[i + 1]?.[0] ?? e.frames, shot.end);
          if (start >= end) continue;
          const view = shotView(shot, who, source);
          check(id(view) && Object.hasOwn(c.views, view), 'Unknown view ' + view);
          const v = c.views[view],
            root = [who, c.revision, view].join('/');
          check(nonempty(v?.brief), 'Missing drawing brief for ' + root);
          const style = [c.identity, bible.finish, v.brief].join(' ');
          need(root, 'pose', style, e.id);
          const layers = [root];
          for (const [part, value, base] of [
            ['eyes', eyes, 'base'],
            ['mouth', mouth, 'rest'],
          ]) {
            if (value === base) continue;
            check(
              id(value) && object(v[part]) && Object.hasOwn(v[part], value) && nonempty(v[part][value]),
              'Unsupported ' + view + ' ' + part + ' ' + value,
            );
            const key = root + '/' + part + '/' + value;
            const patch = need(
              key,
              part,
              style + ' Match the registered pose. Change only the ' + part + '. ' + v[part][value],
              e.id,
              root,
            );
            layers.push(patch.key);
          }
          for (const key of layers) keys.add(key);
          exposures.push({ who, start, end, layers });
        }
      }
    }
    if (!exposures.length && !rigs.length && !(e.backgroundOnly === true && shots.every((s) => s.plate)))
      waiting.push('layout');
    for (const k of keys) if (jobs.get(k).action !== 'reuse') waiting.push(k);
    return {
      id: e.id,
      frames: e.frames,
      ...(rigs.length ? { rigs, ...(register ? { rigRegister: register } : {}) } : {}),
      ...(e.acting ? { acting } : {}),
      ...(e.shots
        ? { shots }
        : shots[0].look
          ? { look: shots[0].look, ...(shots[0].vexar ? { vexar: shots[0].vexar } : {}) }
          : {}),
      keys: [...keys],
      waiting,
      exposures,
      assetsReady: !waiting.length,
    };
  });
  const assets = [...jobs.values()];
  const counts = Object.fromEntries(
    ['reuse', 'review', 'generate', 'render'].map((a) => [a, assets.filter((j) => j.action === a).length]),
  );
  // Commission related expression drawings as one sheet, but approve each extracted cel separately.
  const sheets = new Map();
  for (const job of assets) {
    if (job.action !== 'generate') continue;
    const target = job.dependency || job.key;
    const key = (job.dependency ? 'expressions/' : 'drawing/') + target;
    if (!sheets.has(key)) {
      const pose = jobs.get(target);
      const waitingFor = job.dependency && pose.action !== 'reuse' ? target : null;
      sheets.set(key, {
        key,
        waitingFor,
        reference: job.dependency && !waitingFor ? pose.ref : null,
        brief: job.dependency
          ? pose.brief +
            ' Use the approved pose as reference. One aligned panel per item in order. Keep all other forms fixed.'
          : job.brief,
        items: [],
      });
    }
    const [who, , view, part, value] = job.key.split('/');
    const instruction = job.dependency ? part + ' — ' + bible.cast[who].views[view][part][value] : job.kind;
    sheets.get(key).items.push({ key: job.key, instruction });
  }
  return {
    ...(input.direction ? { direction: input.direction } : {}),
    events,
    assets,
    counts,
    commissions: [...sheets.values()],
    assetsReady: events.every((e) => e.assetsReady),
  };
}
