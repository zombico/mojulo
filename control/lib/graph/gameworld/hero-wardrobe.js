/**
 * THE HERO'S WARDROBE — cosmetic outfits (skins) the player dresses the hero in from the title's options, each a look over the
 * hero's own body: the same body, face and rig, so every clip the hero plays (the library's, retargeted by bone) plays
 * on each skin as it does on the hero, and the skin changes nothing of play. Not the armour's looks (wardrobe.js: what a
 * party member looks like in the armour its slot holds); these are worn by choice.
 *
 *   characters.hero.wardrobe: { <id>: { name, unlock?, looks } }
 *     name      what the wardrobe calls it
 *     unlock    the store's gate that opens it (game/store-kernel.js evalGate: { has, slice? } an item carried,
 *               { flag, slice? } a flag set, { completed } a level won); absent, worn from the start
 *     opening   { level, until }: the story's outfit, worn on that level from its start (whatever the wardrobe holds) and
 *               cast off as the flag `until` is raised (a moment's `sets`, or a scene's `emit: 'flag:<until>'` mid-way):
 *               the hero's own clothes on, a puff of cloth, at once (the cast's `wear` op); carried in already set, the
 *               hero's own from the start
 *     looks     what it changes, in the hero door's words, over the hero's own (everything it leaves out is the hero's):
 *               underlayer  an outfit build (its clothes and pieces: the hero's looks.underlayer)
 *               colour      { palette } its colours over the hero's (the skin and the hair kept unless named)
 *               hair        the hair under it ('none' under a hood worn up)
 *               headgear    a headgear word (headgear/wear.js HEADGEAR_WORDS: a fur hat, a hat)
 *
 *   readHeroWardrobe(W, err)      → the wardrobe read (throws teaching)
 *   skinSpec(spec, skin)          → a hero figure's spec in the skin: its outfit, colours, hair and headgear the skin's,
 *                                   everything else (the body, the face, its gear, its motion) the figure's own
 *   skinStepKey(key, id)          → a skin's copy of a hero step (`hero-sheathed` → `hero-sheathed-skin-<id>`)
 *   SKINNED_STEP                  the hero steps a skin is made for: the hero the levels play (drawn, sheathed, each
 *                                   weapon held)
 *   wearSkins(manifest, refs)     → the level's manifest with the skins laid on the hero's figures: `refs` { <skin>:
 *                                   { <hero ref>: <the skin's ref> } }; each figure made from a hero ref copied once a
 *                                   skin (`<figure>~<skin>`, the clips and library its own), and the pilot entity's
 *                                   `skins: { <skin>: { <figure>: <the skin's figure> } }`: the recipe of every skin
 *   wornSkin(manifest, skin)      → the level as a page is made of it: the worn skin's figures under the hero's own
 *                                   names (so the page plays its hero as ever, in the skin's clothes) and every other
 *                                   skin left out; null, the hero's own. A level is worn before it plays, never changed
 *                                   in it: the shell asks for its level in the skin (`?skin=`), the page carries one
 *   skinBakes(manifest)           → { manifest, alts } for an export: every skin's figure kept to be baked to its own
 *                                   file, the pilot's map off it, and `alts` { <skin>: { <figure>: <the skin's figure> } }
 *                                   the page's loader reads to fetch the worn skin's file in place of the hero's
 *   wearOpening(manifest, id, until)  → the level with its pilot in skin `id` from its start (that skin's figures copied
 *                                   under names of their own, `<figure>-in-<id>`, its body and combat on them, the hero's
 *                                   own built beside them: `wears`) and cast off on `flag:<until>` (the cast's `wear` op,
 *                                   and a puff; on `flag-carried:<until>`, the wear alone); a level whose pilot has
 *                                   no such skin as it is
 *   dressedLater(entities, reactions) → each body that wears figures to come, as it will be dressed (world-scene.js bakes
 *                                   a swing for a figure it wears later as for the one it replaces)
 *   wardrobeOf(G)                 → the wardrobe the game is made with: every skin but one a megaworld's slice
 *                                   puts out of reach (its `has` a way's key found only in zones it leaves unbuilt,
 *                                   megaworld.js `slice`); the world's own wardrobe where nothing is cut
 *   wardrobeMenu(G)               → [{ id, name, unlock? }] the game's wardrobe for its shell's level list, or null
 *
 * Pure. A world whose hero has no wardrobe adds nothing.
 */
import { HEADGEAR_WORDS } from '../headgear/wear.js';
// (a flag set raises `flag:<name>` on the bus: playscape/ui/scenes.js flagEvent, written here, the reader not importing
// the play's modules)
const flagEvent = (name) => `flag:${name}`, flagCarried = (name) => `flag-carried:${name}`;

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const SKIN_KEYS = ['name', 'unlock', 'looks', 'opening'], LOOK_KEYS = ['underlayer', 'colour', 'hair', 'headgear'];
const SKIN_ID = /^[a-z][a-z0-9-]{0,23}$/;
const HEX = /^#[0-9a-fA-F]{6}$/;

function readGate(g, at, err) {
  if (!isObj(g)) throw err(`${at}: a gate { has, slice? } (an item carried), { flag, slice? } (a flag set) or { completed } (a level won)`);
  const kinds = ['has', 'flag', 'completed'].filter((k) => g[k] !== undefined);
  if (kinds.length !== 1 || typeof g[kinds[0]] !== 'string' || !g[kinds[0]]) throw err(`${at}: one of has, flag or completed, a name`);
  for (const k of Object.keys(g)) if (![...kinds, 'slice', 'count', 'equals'].includes(k)) throw err(`${at}.${k} is not part of a gate (has, flag, completed, slice, count, equals)`);
  if (g.slice !== undefined && !(typeof g.slice === 'string' && g.slice)) throw err(`${at}.slice is the store slice it is read in`);
}

/** The hero's wardrobe read: every fault taught. */
export function readHeroWardrobe(W, err = (m) => new Error(`characters: hero.${m}`)) {
  if (!isObj(W) || !Object.keys(W).length) throw err('wardrobe is { <id>: { name, unlock?, looks } }: the outfits the player may dress the hero in');
  for (const [id, S] of Object.entries(W)) {
    const at = `wardrobe.${id}`;
    if (!SKIN_ID.test(id)) throw err(`${at}: an id is lower case letters, digits and dashes`);
    if (!isObj(S)) throw err(`${at} is { name, unlock?, looks }`);
    for (const k of Object.keys(S)) if (!SKIN_KEYS.includes(k)) throw err(`${at}.${k} is not part of a skin (${SKIN_KEYS.join(', ')})`);
    if (typeof S.name !== 'string' || !S.name.trim() || S.name.length > 32) throw err(`${at}.name is what the wardrobe calls it (up to 32 letters)`);
    if (S.unlock !== undefined) readGate(S.unlock, `${at}.unlock`, err);
    if (S.opening !== undefined && !(isObj(S.opening) && Object.keys(S.opening).every((k) => k === 'level' || k === 'until') && typeof S.opening.level === 'string' && S.opening.level && typeof S.opening.until === 'string' && /^[a-z][a-z0-9-]*$/.test(S.opening.until))) throw err(`${at}.opening is { level, until }: the level it is worn on from its start, and the flag that casts it off`);
    if (!isObj(S.looks) || !Object.keys(S.looks).length) throw err(`${at}.looks is { ${LOOK_KEYS.join(', ')} }: what it changes over the hero's own`);
    for (const k of Object.keys(S.looks)) if (!LOOK_KEYS.includes(k)) throw err(`${at}.looks.${k} is not a skin's (${LOOK_KEYS.join(', ')}): a skin changes the clothes, never the body`);
    const L = S.looks;
    if (L.underlayer !== undefined && !(isObj(L.underlayer) && L.underlayer.type === 'outfit')) throw err(`${at}.looks.underlayer is an outfit build { type: 'outfit', style, pieces?, intent? }`);
    if (L.colour !== undefined && !(isObj(L.colour) && isObj(L.colour.palette) && Object.values(L.colour.palette).every((h) => HEX.test(h)))) throw err(`${at}.looks.colour is { palette: { <group>: '#rrggbb' } }`);
    if (L.headgear !== undefined && !HEADGEAR_WORDS.includes(L.headgear)) throw err(`${at}.looks.headgear: '${L.headgear}' is not a headgear word`);
    if (L.hair !== undefined && !(L.hair === 'none' || isObj(L.hair) || Array.isArray(L.hair) || typeof L.hair === 'string')) throw err(`${at}.looks.hair is the hair's words ('none' under a hood worn up)`);
  }
  return W;
}

/** A hero figure's spec in the skin. */
export function skinSpec(spec, skin) {
  const L = skin.looks;
  return {
    ...spec,
    ...(L.underlayer ? { outfit: structuredClone(L.underlayer) } : {}),
    ...(L.colour ? { palette: { ...(spec.palette ?? {}), ...L.colour.palette } } : {}),
    ...(L.hair !== undefined ? { hair: structuredClone(L.hair) } : {}),
    ...(L.headgear ? { headgear: L.headgear } : {}),
  };
}

export const SKINNED_STEP = (key) => key === 'hero-equipped' || key === 'hero-sheathed' || key.startsWith('hero-held-');
export const skinStepKey = (key, id) => `${key}-skin-${id}`;

/** The level's manifest with the skins laid on the hero's figures (see the header). */
export function wearSkins(manifest, refs) {
  if (!manifest || !refs || !Array.isArray(manifest.entities) || !isObj(manifest.figures)) return manifest;
  const ids = Object.keys(refs);
  if (!ids.length) return manifest;
  const figures = { ...manifest.figures };
  const skinned = {};
  for (const [name, F] of Object.entries(manifest.figures)) {
    if (!F || typeof F.heroRef !== 'string') continue;
    for (const id of ids) {
      const r = refs[id][F.heroRef];
      if (!r) continue;
      const n = `${name}~${id}`;
      figures[n] = { ...F, heroRef: r };
      (skinned[id] ??= {})[name] = n;
    }
  }
  if (!Object.keys(skinned).length) return manifest;
  // (the pilot wears them: each skin's figure for each of its own, its body's, its combat's and its loadout's)
  const entities = manifest.entities.map((e) => {
    if (!e?.pilotable || !e.body?.figure || !Object.values(skinned).some((m) => m[e.body.figure])) return e;
    const skins = Object.fromEntries(Object.entries(skinned).filter(([, m]) => m[e.body.figure]));
    return { ...e, skins };
  });
  return { ...manifest, figures, entities };
}

/** The level as a page is made of it in the worn skin (see the header); a level with no skins as it is. */
export function wornSkin(manifest, skin = null) {
  if (!manifest || !Array.isArray(manifest.entities) || !manifest.entities.some((e) => e && e.skins)) return manifest;
  const figures = { ...(manifest.figures ?? {}) }, skinned = new Set();
  const entities = manifest.entities.map((e) => {
    if (!e || !e.skins) return e;
    for (const m of Object.values(e.skins)) for (const n of Object.values(m)) skinned.add(n);
    const M = skin && e.skins[skin];
    if (M) for (const [own, worn] of Object.entries(M)) if (figures[worn]) figures[own] = figures[worn];
    const { skins: _s, ...rest } = e;
    return rest;
  });
  for (const n of skinned) delete figures[n];
  return { ...manifest, figures, entities };
}

/** An export's page of the level: every skin's figure kept to bake, and the map its loader reads (see the header). */
export function skinBakes(manifest) {
  if (!manifest || !Array.isArray(manifest.entities) || !manifest.entities.some((e) => e && e.skins)) return { manifest, alts: null };
  const alts = {};
  const entities = manifest.entities.map((e) => {
    if (!e || !e.skins) return e;
    for (const [id, m] of Object.entries(e.skins)) alts[id] = { ...(alts[id] ?? {}), ...m };
    const { skins: _s, ...rest } = e;
    return rest;
  });
  return { manifest: { ...manifest, entities }, alts };
}

/** The level with its pilot in the story's outfit until the flag (see the header). */
export function wearOpening(manifest, id, until) {
  if (!manifest || !Array.isArray(manifest.entities)) return manifest;
  const k = manifest.entities.findIndex((e) => e && e.pilotable && e.skins && e.skins[id]);
  if (k < 0) return manifest;
  const e = manifest.entities[k], M = e.skins[id], figures = { ...manifest.figures }, robe = {};
  for (const [own, worn] of Object.entries(M)) { if (!figures[worn]) continue; const n = `${own}-in-${id}`; figures[n] = figures[worn]; robe[n] = own; }
  const to = (f) => (f && M[f] && figures[`${f}-in-${id}`] ? `${f}-in-${id}` : f);
  const C = e.rule?.combat, combat = C ? { ...C, ...(C.drawn ? { drawn: to(C.drawn) } : {}), ...(C.sheathed ? { sheathed: to(C.sheathed) } : {}), ...(C.held ? { held: Object.fromEntries(Object.entries(C.held).map(([w, f]) => [w, to(f)])) } : {}) } : null;
  const pilot = { ...e, body: { ...e.body, figure: to(e.body?.figure) }, ...(combat ? { rule: { ...e.rule, combat } } : {}), wears: Object.values(robe) };
  const entities = manifest.entities.map((x, i) => (i === k ? pilot : x));
  const on = flagEvent(until), events = manifest.events ?? {};
  // (cast off here with a puff; already cast off, carried in from an earlier level, worn so from the start)
  const reactions = [...(events.reactions ?? []), { on, do: 'ctrl', op: 'wear', who: e.id, figures: robe }, { on, do: 'ctrl', op: 'puff', who: e.id, is: 'smoke' }, { on: flagCarried(until), do: 'ctrl', op: 'wear', who: e.id, figures: robe }];
  return { ...manifest, figures, entities, events: { ...events, reactions } };
}

/** Each body that wears figures to come (`wears`, its `wear` reaction's map: wearOpening), as it will be dressed: its body
 * and its combat's figures through that map, so what is baked for the figures it wears now (a swing, a move) is baked for
 * the ones it is dressed in later. → [entity view]; none, []. */
export function dressedLater(entities, reactions) {
  return (entities || []).flatMap((e) => {
    const R = e && Array.isArray(e.wears) ? (reactions || []).find((r) => r && r.do === 'ctrl' && r.op === 'wear' && r.who === e.id && r.figures && typeof r.figures === 'object') : null;
    if (!R) return [];
    const to = (f) => (f && R.figures[f]) || f, C = e.rule && e.rule.combat;
    return [{ ...e, body: { ...e.body, figure: to(e.body?.figure) }, ...(C ? { rule: { ...e.rule, combat: { ...C, ...(C.drawn ? { drawn: to(C.drawn) } : {}), ...(C.sheathed ? { sheathed: to(C.sheathed) } : {}), ...(C.held ? { held: Object.fromEntries(Object.entries(C.held).map(([k, f]) => [k, to(f)])) } : {}) } } } : {}) }];
  });
}

/** The game's wardrobe for its shell's level list. */
export function wardrobeOf(G) {
  const W = G?.characters?.hero?.wardrobe, cut = Array.isArray(G?.megaworld?.slice) ? new Set(G.megaworld.slice) : null;
  if (!isObj(W) || !cut) return W;
  const lies = (key) => (G.links ?? []).filter((l) => l.key === key), out = (key) => { const L = lies(key); return L.length > 0 && L.every((l) => !cut.has(l.keyAt)); };
  const kept = Object.entries(W).filter(([, S]) => !(typeof S.unlock?.has === 'string' && out(S.unlock.has)));
  return kept.length === Object.keys(W).length ? W : Object.fromEntries(kept);
}

export function wardrobeMenu(G) {
  const W = wardrobeOf(G);
  if (!isObj(W)) return null;
  return Object.entries(W).map(([id, S]) => ({ id, name: S.name, ...(S.unlock ? { unlock: S.unlock } : {}) }));
}
