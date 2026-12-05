/**
 * THE BOT AS MADE: a bot of ./bots.js as the hero door's spec, and a drone as the figure's words. The hero's body and
 * its toy suit simplified; the hero's helm SHUT (no window, no gem, no ear domes), the bot's face and gimmick over it;
 * the livery every bot shares, its role colour on its plates.
 *
 *   botHelm(id)      → the helm adornment
 *   botSpec(id)      → the hero door's spec (the herobot body, a heavy's in a brute's build)
 *   botFaceFaults(spec) → [says]   a face that shows a person's (a window), or whose eyes are not one or two lenses in
 *                     the signal
 *   droneUnit(id)    → the figure's `unit` words: { kind, cel: true, span, palette } (groundforce/ unitFigure)
 *
 * Pure.
 */
import { gameBody } from './game-bodies.js';
import { HEROBOT_HELM } from '../headgear/cards.js';
import { BOTS, BOT_IDS, BOT_FACES, BOT_SIGNAL, BOT_LIVERY, DRONES, DRONE_IDS } from './bots.js';

const mix = (hex, to, k) => { const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16), ch = (n, s) => (n >> s) & 255;
  return `#${[16, 8, 0].map((s) => Math.round(ch(a, s) + (ch(b, s) - ch(a, s)) * k).toString(16).padStart(2, '0')).join('')}`; };

/** A bot's helm: the hero's own, shut (its window, gem and ear domes off), its face and its gimmick's words over it. */
export function botHelm(id) {
  const B = BOTS[id];
  if (!B) throw new Error(`bots: no bot '${id}' (${BOT_IDS.join(', ')})`);
  const { window: _w, gem: _g, ears: _e, ...keep } = HEROBOT_HELM.signature;
  return { ...structuredClone(HEROBOT_HELM), signature: { ...structuredClone(keep), ...structuredClone(BOT_FACES[B.face].helm), ...structuredClone(B.helm ?? {}) } };
}

// the suit's pieces a bot keeps: the barrel, the balls, the forearms and the boots; the rest off (fewer, cleaner shapes)
const SIMPLE = Object.freeze({ knees: 'none', collar: 'none', brief: 'none' });

/** A bot as the hero door makes it. */
export function botSpec(id) {
  const B = BOTS[id];
  if (!B) throw new Error(`bots: no bot '${id}' (${BOT_IDS.join(', ')})`);
  // (the ROLE colour on its plates, the helm and the balls, the forearms and the boots, where a night's dark does not
  // swallow it; its chest pale steel (a darker steel goes black in the cel's shade); a heavy the other way round, plated in pale steel over its role colour's chest)
  const { spec } = gameBody('herobot', 'hero'), L = BOT_LIVERY, armor = B.heavy ? L.plate : B.hue, chest = B.heavy ? B.hue : L.plate;
  const palette = {
    Armor: armor, Shoes: armor, ArmorHighlight: mix(armor, '#ffffff', 0.35),
    Chest: chest, ChestHighlight: mix(chest, '#ffffff', 0.3), Pec: chest, PecHighlight: mix(chest, '#ffffff', 0.3), Plaque: mix(chest, '#ffffff', 0.3),
    Top: B.heavy ? L.heavySuit : L.suit, Bottom: B.heavy ? L.heavySuit : L.suit, Cuff: L.trim, CuffHighlight: '#ffffff', Face: L.face, Track: L.track, Bore: B.signal, [BOT_SIGNAL]: B.signal,
  };
  return {
    ...spec, ...(B.heavy ? { cast: { pole: 'male', build: 'brute' } } : {}), hair: 'none',
    adorn: { type: 'armor', style: 'herobot', dials: { ornament: 1 }, language: { ...SIMPLE, ...(B.language ?? {}) }, with: [botHelm(id)] }, palette,
  };
}

/** Where a bot's face breaks the language: a window (a person's face shows), or eyes that are not one or two lenses in
 * the signal. */
export function botFaceFaults(spec) {
  const out = [], kit = Array.isArray(spec?.adorn) ? spec.adorn : spec?.adorn?.with ?? [];
  const helm = kit.find((a) => a?.signature?.kind === 'helm');
  if (!helm) return ['no helm: a bot\'s face is its helm'];
  const S = helm.signature;
  if (S.window) out.push('a face window: a person\'s face shows');
  if (!['mono', 'lenses'].includes(S.visor) || S.visorGroup !== BOT_SIGNAL) out.push(`its eyes are not one or two lenses in the signal (${BOT_SIGNAL})`);
  if (!S.faceplate) out.push('no faceplate: a bot\'s face is metal');
  return out;
}

/** A drone's figure words (groundforce/index.js unitFigure): its card, drawn in the cel at `span` metres across, in the
 * bots' livery (its role colour on its hull, steel on its second plate, the pale trim), its sensor the signal. */
export function droneUnit(id) {
  const D = DRONES[id];
  if (!D) throw new Error(`bots: no drone '${id}' (${DRONE_IDS.join(', ')})`);
  const L = BOT_LIVERY;
  return { kind: D.unit, cel: true, span: D.span, palette: { hull: D.hue, hull2: L.steel, accent: L.trim, dark: L.dark } };
}
