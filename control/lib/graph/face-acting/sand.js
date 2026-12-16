// Offline Sand portrait. Only the selected track and geometry travel with the shared colour atlas.
import { readFileSync } from 'node:fs';
import { personaReads, personaTakes } from '../persona/persona.js';
import { captionCues } from '../persona/captions.js';
import { perform } from './perform.js';
import { emoteClips, emoteTake } from './emotes.js';

const portraits = ['jonah', 'lin', 'mira']; // Shader profile and atlas order.
const asset = name => readFileSync(new URL('./sand/' + name, import.meta.url), 'utf8');

export function sandPage(manifest, options) {
  const subject = portraits.indexOf(options?.portrait);
  if (subject < 0) throw new Error('sand.portrait must be jonah, lin or mira');
  const { portrait } = options;
  const {take,source,track,cues}=sandPerformance(manifest,options);
  const {fps,seconds,frames}=track;
  const mesh = JSON.parse(asset(portrait + '.json'));
  const data = JSON.stringify({ subject, portrait, take, source, track, cues, mesh }).replaceAll('<', '\\u003c');
  const html = asset('player.html').replace('/*ATLAS*/', asset('atlas.txt').trim()).replace('/*DATA*/', () => data);
  return { html, sand: { portrait, take, source, seconds, fps, frames, captions: cues.length, silent: true } };
}

export function sandPerformance(manifest,options){
  let read;
  const persona = manifest.persona, hero = manifest.hero;
  const emotes = hero?.emote ? emoteClips(hero.emote) : {};
  const takes = persona ? persona.reads : hero?.perform;
  const names = [...Object.keys(takes ?? {}), ...Object.keys(emotes)];
  if (!names.length) throw new Error('Sand needs a persona read, hero performance or emote');
  const take = options.take === undefined && names.length === 1 ? names[0] : options.take;
  if (!names.includes(take) || !/^[a-zA-Z0-9_-]+$/.test(take))
    throw new Error('Choose sand.take from ' + names.join(', '));
  if (Object.hasOwn(emotes, take) && Object.hasOwn(takes ?? {}, take))
    throw new Error('Ambiguous sand.take, rename the duplicate performance or emote');
  const source = persona ? 'read' : Object.hasOwn(emotes, take) ? 'emote' : 'perform';
  let result, cues = [];
  if (persona) {
    const selected = { ...persona, reads: { [take]: takes[take] } };
    const reads = personaReads(selected);
    cues = captionCues(reads[take]);
    read=reads[take];
    result = perform(personaTakes(selected, reads)[take]);
  } else {
    result = source === 'emote' ? emoteTake(emotes[take]) : perform(takes[take]);
  }
  const { fps, seconds, frames, curves, gaze, head } = result;
  const track = { fps, seconds, frames, curves, gaze: { yaw: gaze.yaw, pitch: gaze.pitch }, head };
  return {track,cues,take,source,read};
}
