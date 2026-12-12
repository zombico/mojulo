/**
 * THE INTERFACE'S LOOK — how a game's menus, front and HUD are dressed, worked by the interface department with the art
 * director and the colour theorist (a gameworld's `ui`, the interface chapter's: gameworld/chapters.js):
 *
 *   ui: {
 *     theme?:     '<preset>' | '<theme card>' | 'world' | { from?: <the same>, …the theme's words }
 *                 the look: a preset (mana-ui/theme.js), a card from the shelf (theme-cards/), the world's own look
 *                 (the default), or a theme written here over any of them (a child theme)
 *     colour?:    'world' | 'theme'     whose colours: the world's palette, solved by the colour theorist (the default
 *                 when the world has one), or the theme's own
 *     languages?: { <code>: { <key>: word } }, language?: '<code>'   the game's languages (mana-ui's words.test.js)
 *     map?:       false | { corner?, views?, radius?, shops?, cars?, icons? }   a played city's map: its radar, the
 *                 views it turns through, what it marks and with which pictograms (gameworld/city-map.js)
 *     inventory?: false | { title?, icons?: { <item>: '<pictogram>' } }   the screen of what is carried: what it is
 *                 called and each item's pictogram (gameworld/bag-ui.js)
 *     phone?:     false | { title? }   the hero's phone: the givers met, as contacts, and what they say (gameworld/phone-ui.js)
 *   }
 *
 * THE WORLD'S LOOK, absent a theme, is the art director's: the register the game's intent sets (a souls-like grave, a
 * tactics game calm on paper, a fighter in the party language: INTENT_LOOKS), in the colours the colour theorist solves
 * for the world (its palette's `ui`: ink, panel, line, accent, accent2), moving as its juice register moves (an anime
 * game snaps where its look would only ease).
 *
 *   INTENT_LOOKS                       the intent's genre → the preset or the card its look starts from (console when none)
 *   POLE_LOOKS                         a rail's own look over its genre's (its feel's pole → a card): a house title's
 *                                        menus in its own colours, kept over the world's palette unless `colour: 'world'`
 *   railLook(G)                        → the rail's own look as a theme, or null (its HUD's, where the world says no `hud`)
 *   readUi(ui, where?)                 → errors[] (teaching); shape and words only
 *   worldLook(G)                       → the world's look as a theme ({ from, …}): the art director's words
 *   interfaceLook(G)                   → { theme, from: { look, colour }, advice }: the theme mana-ui draws the game in,
 *                                        where its words and colours came from, and what its colours read like
 */
import { readTheme, themeAdvice, THEMES } from '../../../mana-ui/theme.js';
import { readArtwork } from '../../../mana-ui/artwork.js';
import { manaUi } from '../../../mana-ui/kernel.js';
import { THEME_CARDS, THEME_CARD_IDS, cardTheme } from './theme-cards/loader.js';
import { solvePalette } from '../../color-theorist/solve.js';
import { juiceOfGame, juiceSuggestion } from '../../gameworld/juice.js';
import { readRadarLook } from '../../game/hud-mana.js';
import { readMapUi } from '../../gameworld/city-map.js';
import { readBagUi } from '../../gameworld/bag-ui.js';
import { readPhoneUi } from '../../gameworld/phone-ui.js';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const KEYS = ['theme', 'colour', 'languages', 'language', 'radar', 'map', 'inventory', 'phone', 'art', 'menu'];

// the art director's register by the game's intent (gameworld/intent.js GENRES): where its look starts
export const INTENT_LOOKS = Object.freeze({
  'dungeon-crawler': 'grim', 'survival-horror': 'grim', roguelike: 'grim',
  tactics: 'tactician', rts: 'tactician', 'tower-defense': 'tactician',
  // (a party RPG wears the console RPG's plain windows, the classic-rpg card: a party game's layers are a party game's)
  jrpg: 'classic-rpg', 'long-rpg': 'rebel', 'story-adventure': 'rebel', 'cinematic-action': 'rebel', 'cinematic-adventure': 'rebel', 'bullet-time-action': 'rebel',
  'arena-brawler': 'arcade', 'versus-fighter': 'arcade', 'arena-shooter': 'arcade', 'space-shooter': 'arcade', 'pixel-puzzle': 'arcade', 'block-puzzle': 'arcade', 'endless-runner': 'arcade', rhythm: 'arcade',
  'co-op-brawler': 'street', 'co-op-scroller': 'street',
  // (a look may be a card: a city's open world at night, theme-cards/downtown.json)
  'city-stalker': 'downtown', 'open-city-crime': 'downtown',
  shooter: 'mecha', 'air-combat': 'mecha', 'flight-sim': 'mecha', 'driver-and-gunner': 'mecha', 'split-deathmatch': 'mecha', stealth: 'terminal',
  'party-mash': 'idol', 'co-op-kitchen': 'idol', 'match-3-saga': 'idol', collectathon: 'idol', 'co-op-platformer': 'idol', 'kart-racer': 'idol',
  farming: 'storybook', 'top-down-adventure': 'storybook', 'action-rpg': 'storybook', metroidvania: 'console',
  racing: 'modern', 'athletics-meet': 'modern', 'net-game': 'modern', 'turn-sport': 'modern', 'team-goal-game': 'modern',
});
// a RAIL'S OWN LOOK (its feel's pole → a theme card), over the look its genre would give it: Ebon Spirits' menus are
// the fallen keep's (theme-cards/ebon.json), not every grave game's grim
export const POLE_LOOKS = Object.freeze({ 'ebon-spirits': 'ebon' });
const poleOf = (G) => { const F = G && G.feel; return typeof F === 'string' ? F : F && typeof F === 'object' ? F.pole : null; };
const poleLook = (G) => POLE_LOOKS[poleOf(G)] || null;
/** A rail's own look as a theme (its pole's card, POLE_LOOKS), or null: what its HUD wears where the world says no `hud`. */
export function railLook(G) {
  const id = poleLook(G);
  return id ? (THEMES[id] ? id : cardTheme(id)) : null;
}
const lookOf = (G) => poleLook(G) || INTENT_LOOKS[G && G.intent && G.intent.from] || 'console';
// the MENUS' SOUND (the game UI runtime's sound set, beats/ui-sounds.js) a rail or a genre asks for over its look's: a
// gothic game's crypt (stone, iron, heavy doors), a robot hero's robot, a stealth game's glass (subtle, app-like); the
// recorded library pins its menu recordings to these sets (sound-library: a card's `uiSets`)
export const MENU_SOUNDS = Object.freeze({
  pole: Object.freeze({ 'fallen-angel': 'crypt', 'galaxy-boy': 'robot', 'steel-serpents': 'glass' }),
  intent: Object.freeze({ 'stylish-action': 'crypt', metroidvania: 'robot', stealth: 'glass', 'tactical-espionage': 'glass' }),
});
/** The sound set a game's menus play: its rail's (its feel's pole), else its genre's, else its look's (`theme`'s sounds). */
export function menuSoundSet(G, theme) {
  const pole = poleOf(G);
  // (the game's own, `sound.menus`, a box variant's: Vampire Sonata's castle on the crypt, not its rail's robot)
  const said = G && G.sound && typeof G.sound === 'object' && typeof G.sound.menus === 'string' ? G.sound.menus : null;
  const own = said || (pole && MENU_SOUNDS.pole[pole]) || MENU_SOUNDS.intent[G && G.intent && G.intent.from];
  if (own) return own;
  try { return readTheme(theme === undefined ? 'greybox' : theme).sounds; } catch { return null; }
}
// looks that keep still on purpose: an anime register does not make them snap
const CALM = new Set(['grim', 'tactician', 'storybook', 'terminal']);

/** The world's palette as the colour theorist solves it, or null (a world with none). */
function paletteOf(G) {
  const p = G && G.style && G.style.palette;
  if (!p) return null;
  try { return solvePalette(p === 'auto' ? {} : p); } catch { return null; }
}
const registerOf = (G) => { try { const J = juiceOfGame(G) || juiceSuggestion(G); return J ? J.fxStyle.register : null; } catch { return null; } };

/** The world's look: the intent's register and the juice's motion (its colours are the colour theorist's: interfaceLook). */
export function worldLook(G) {
  const base = lookOf(G), anime = registerOf(G) === 'anime';
  // (a card's words over its own preset: the anime register reads what the card draws)
  const B = THEMES[base] || readTheme(cardTheme(base));
  return {
    name: `${(G && G.name) || 'The world'}'s look`, from: THEMES[base] ? base : cardTheme(base),
    ...(anime && !CALM.has(base) && B.motion === 'ease' ? { motion: 'snap' } : {}),
    ...(anime && !CALM.has(base) && B.slant === 'none' ? { slant: 'light' } : {}),
  };
}

// a theme as written in `ui.theme`, its `from` resolved (a preset stays a word, a card and the world become themes)
function resolveTheme(t, G) {
  const W = () => worldLook(G);
  if (t === undefined || t === 'world') return W();
  if (typeof t === 'string') return THEMES[t] ? { from: t } : cardTheme(t, { world: W() });
  const f = t.from;
  const from = f === undefined || THEMES[f] ? f : f === 'world' ? W() : cardTheme(f, { world: W() });
  return { ...t, ...(from !== undefined ? { from } : {}) };
}

/** A `ui` as written: every fault said. */
export function readUi(ui, where = 'ui') {
  if (!isObj(ui)) return [`${where} is { ${KEYS.join('?, ')}? }: the interface's look (a preset, a theme card, the world's, or a theme of its own), whose colours, and the game's languages`];
  const errors = ui.art === undefined ? [] : readArtwork(ui.art, where + '.art');
  if (ui.menu !== undefined && ui.menu !== 'dispatch') errors.push(where + '.menu must be dispatch');
  for (const k of Object.keys(ui)) if (!KEYS.includes(k)) errors.push(`${where}.${k}: not an interface setting (${KEYS.join(', ')})`);
  const t = ui.theme;
  if (typeof t === 'string' && t !== 'world' && !THEMES[t] && !THEME_CARDS[t]) errors.push(`${where}.theme '${t}' is a preset (${Object.keys(THEMES).join(', ')}), a theme card (${THEME_CARD_IDS.join(', ')}), world, or a theme of its own ({ from?, …words })`);
  else if (t !== undefined && typeof t !== 'string' && !isObj(t)) errors.push(`${where}.theme is a preset's or a card's name, world, or { from?, …the theme's words }`);
  else if (isObj(t) && typeof t.from === 'string' && t.from !== 'world' && !THEMES[t.from] && !THEME_CARDS[t.from]) errors.push(`${where}.theme.from '${t.from}' is a preset, a theme card or world`);
  else { try { readTheme(resolveTheme(t, {})); } catch (e) { errors.push(`${where}.theme: ${e.message}`); } }
  if (ui.colour !== undefined && !['world', 'theme'].includes(ui.colour)) errors.push(`${where}.colour is world (the world's palette, solved by the colour theorist) or theme (the theme's own)`);
  if (ui.languages !== undefined || ui.language !== undefined) {
    try { manaUi.readSpec({ screens: {}, languages: ui.languages, language: ui.language }); } catch (e) { errors.push(`${where}: ${e.message}`); }
  }
  // (its radar's look, game/hud-mana.js RADAR_LOOK: square, large, of the pilot's floor alone)
  if (ui.radar !== undefined) { try { readRadarLook(ui.radar); } catch (e) { errors.push(`${where}.${e.message}`); } }
  // (the map: what a played city's shows and how it is seen, gameworld/city-map.js)
  if (ui.map !== undefined) errors.push(...readMapUi(ui.map, `${where}.map`));
  // (the inventory: how what is carried is shown, gameworld/bag-ui.js)
  if (ui.inventory !== undefined) errors.push(...readBagUi(ui.inventory, `${where}.inventory`));
  // (the phone: the contacts met and what they say, gameworld/phone-ui.js)
  if (ui.phone !== undefined) errors.push(...readPhoneUi(ui.phone, `${where}.phone`));
  return errors;
}

/** The look a game's interface is drawn in: its theme, where it came from, and what its colours read like. */
export function interfaceLook(G) {
  const ui = (G && G.ui) || {}, K = paletteOf(G);
  // (a rail's own look keeps its own colours: they are its identity, the world's palette only when said)
  const world = ui.theme === undefined || ui.theme === 'world';
  const colour = ui.colour || (K && !(world && poleLook(G)) ? 'world' : 'theme');
  let theme = resolveTheme(ui.theme, G);
  // the colour theorist's colours over the look's (the world's palette, unless the look keeps its own)
  if (colour === 'world' && K) theme = { ...theme, tokens: { ink: K.ui.ink, panel: K.ui.panel, line: K.ui.line, accent: K.ui.accent, accent2: K.ui.accent2 } };
  const look = world ? (poleLook(G) ? `the world's: ${poleLook(G)}, its rail's own` : `the world's: ${lookOf(G)} by its intent`) : typeof ui.theme === 'string' ? (THEMES[ui.theme] ? `the preset ${ui.theme}` : `the card ${ui.theme}`) : 'its own';
  return { theme, from: { look, colour: colour === 'world' && K ? 'the world\'s palette' : 'the theme\'s own' }, advice: themeAdvice(theme) };
}
