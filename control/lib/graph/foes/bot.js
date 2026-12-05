/**
 * A BOT'S BODY: a foe skinned as one of the run and gun's machines (gameworld/bots.js): a humanoid bot on the hero's own
 * body (`{ bot: <id> }`), or a drone (`{ drone: <id> }`, a groundforce card brought down to a side map's size). The class
 * asks it as it asks any body (./fit.js): a bot answers on two legs at the hero's height, walking, running and hopping
 * (its legs are the hero's, which jump); a drone flies, on no legs, at its span.
 *
 *   isBotSkin(skin)   → the skin names a bot or a drone
 *   readBotSkin(skin, at) → { bot } | { drone } checked (throws teaching the words)
 *   botBody(skin)     → the body ./fit.js measures (a drone's height its hit ball's, near its span): { support, wings, swimmer, size, extent, height, scale: 1, gaits, bot | drone }
 *
 * Pure.
 */
import { classOfExtent } from '../fauna/size-class.js';
import { BOTS, BOT_IDS, BOT_HEIGHT, DRONES, DRONE_IDS } from '../gameworld/bots.js';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
export const isBotSkin = (skin) => isObj(skin) && (skin.bot !== undefined || skin.drone !== undefined);

export function readBotSkin(skin, at = 'foe: .skin') {
  if (!isObj(skin)) throw new Error(`${at} is { bot } or { drone }`);
  const keys = Object.keys(skin);
  if (keys.length !== 1) throw new Error(`${at} is { bot } or { drone }, alone (not ${keys.join(', ')})`);
  if (skin.bot !== undefined) { if (!BOTS[skin.bot]) throw new Error(`${at}.bot: no bot '${skin.bot}' (${BOT_IDS.join(', ')})`); return { bot: skin.bot }; }
  if (!DRONES[skin.drone]) throw new Error(`${at}.drone: no drone '${skin.drone}' (${DRONE_IDS.join(', ')})`);
  return { drone: skin.drone };
}

export function botBody(skin) {
  const S = readBotSkin(skin);
  if (S.drone) { const s = DRONES[S.drone].span; return { support: 'none', wings: true, swimmer: false, size: classOfExtent(s, s * 0.85), extent: s, height: Math.round(s * 850) / 1000, scale: 1, gaits: ['fly'], drone: S.drone }; }
  const h = BOT_HEIGHT;
  return { support: 'two', wings: false, swimmer: false, size: classOfExtent(h, h), extent: h, height: h, scale: 1, gaits: ['walk', 'jog', 'run', 'hop'], bot: S.bot };
}
