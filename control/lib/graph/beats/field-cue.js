/**
 * field-cue — the seam between the field-score generator and the tools that call it (worlds, create_beats, the
 * level-design suggestion). Pure except `mintFieldSpec`, which rolls fresh seeds at authoring time.
 *
 *   audio.soundtrack: 'field:plains'                                  // a world; the seed comes from its ref
 *   audio.soundtrack: 'club:drive'                                    // the electronic style (club-score.js)
 *   audio.soundtrack: { score: { mood: 'plains', seed: 81723, game: 4410 } }
 *   audio.soundtrack: { score: { mood: 'expedition', game: 4410, cast: { lead: ['erhu', 'flute-3'], ground: 'contrabass-3' } } }
 *   create_beats({ kind: 'beats-composition', title, score: { mood: 'highlands', game: 4410 } })
 *
 * `seed` picks the cue, `game` picks the identity (key, palette, hall, motif). Share one `game` across a game's
 * cues so they sound like one score; leave `seed` out and a fresh one is rolled, so no two games sound alike.
 * `cast` names who plays each job (casting.js): the agent's choice of instruments for the feeling wanted.
 * `role` is the cue's dramatic job. `battle` and `boss` are looped fights; `victory` and `defeat` are stingers that play
 * once at an outcome (a game's music.victory / music.defeat), never under a level.
 */
import { randomInt } from 'node:crypto';
import { SCORE_MOODS, fieldScore } from './field-score.js';
import { normalizeBeatsManifest } from './beats-manifest.js';
import { expandBeatsManifest } from './beats-authoring.js';
import { cueTuning } from './cue-tuning.js';
import { readCast } from './casting.js';
import { CLUB_MOODS, clubScore } from './club-score.js';

export const FIELD_ROLES = ['field', 'travel', 'town', 'interior', 'story', 'battle', 'stinger'];
const FIELD_RE = /^(field|club):([a-z-]+)$/;
const isSeed = (n) => Number.isInteger(n) && n >= 0;
const moodList = () => Object.keys(SCORE_MOODS).join(', ');
const clubList = () => Object.keys(CLUB_MOODS).join(', ');
export const SCORE_STYLES = ['field', 'club'];

/**
 * Read a field-score request: `'field:<mood>'`, `'club:<mood>'` or `{ score: { mood, style?, seed?, game?, role?,
 * cast?, loudness? } }` (the bare inner object is accepted too). `style` is 'field' (the orchestra) or 'club' (electronic);
 * a club mood implies it. Anything else → null, so callers fall through to their other soundtrack forms.
 * Throws a teaching error when it IS a field request but a field is wrong.
 */
/** the loudness a score may ask (LUFS): from barely there to the stock's level and a little over */
export const LOUDNESS = Object.freeze([-36, -14]);

export function parseFieldSpec(spec) {
  let s;
  if (typeof spec === 'string') {
    const m = FIELD_RE.exec(spec);
    if (!m) return null;
    s = { mood: m[2], style: m[1] };
  } else if (spec && typeof spec === 'object' && !Array.isArray(spec) && spec.score && typeof spec.score === 'object') {
    s = spec.score;
  } else if (spec && typeof spec === 'object' && typeof spec.mood === 'string' && !spec.kind) {
    s = spec;
  } else {
    return null;
  }
  if (s.style !== undefined && !SCORE_STYLES.includes(s.style)) throw new Error(`score: style '${s.style}' — the styles: ${SCORE_STYLES.join(', ')}`);
  const club = s.style === 'club' || (s.style === undefined && !!CLUB_MOODS[s.mood]);
  if (club && !CLUB_MOODS[s.mood]) throw new Error(`club score: no mood '${s.mood}' — the club moods: ${clubList()}`);
  if (!club && !SCORE_MOODS[s.mood]) throw new Error(`field score: no mood '${s.mood}' — the moods: ${moodList()} (or the club moods: ${clubList()})`);
  for (const k of ['seed', 'game']) {
    if (s[k] !== undefined && !isSeed(s[k])) throw new Error(`field score: ${k} must be a non-negative integer (leave it out for a fresh one)`);
  }
  if (s.role !== undefined) {
    if (!FIELD_ROLES.includes(s.role)) throw new Error(`field score: role '${s.role}' — the roles: ${FIELD_ROLES.join(', ')}`);
  }
  const out = { ...cueTuning(s), mood: s.mood, ...(club ? { style: 'club' } : {}) };
  if (s.seed !== undefined) out.seed = s.seed;
  if (s.game !== undefined) out.game = s.game;
  if (s.role !== undefined) out.role = s.role;
  if (s.cast !== undefined) out.cast = readCast(s.cast);
  // (`loudness`: the LUFS its render is normalized to, quieter under the play than the stock -20; absent, as it was)
  if (s.loudness !== undefined) {
    if (!(Number.isFinite(s.loudness) && s.loudness >= LOUDNESS[0] && s.loudness <= LOUDNESS[1])) throw new Error(`field score: loudness is the LUFS it is played at, ${LOUDNESS[0]} to ${LOUDNESS[1]} (the stock is -20; lower is quieter)`);
    out.loudness = s.loudness;
  }
  return out;
}

/** A fresh seed: what keeps two users' games from sounding alike. */
export function freshSeed() { return randomInt(0, 2 ** 31 - 1); }

/** Fill a parsed spec's missing seed (and game, when asked) with fresh ones. Authoring time only. */
export function mintFieldSpec(parsed, { game = false } = {}) {
  const out = { ...parsed };
  if (out.seed === undefined) out.seed = freshSeed();
  if (game && out.game === undefined) out.game = freshSeed();
  return out;
}

/** A stable seed from a stored artifact's ref: unique per world, the same on every render. */
export function seedOfRef(ref) {
  let h = 0x811C9DC5;
  for (const c of String(ref)) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h & 0x7fffffff;
}

/**
 * The cue as a beats-composition recipe. `fallbackSeed` stands in when the spec carries no seed (a stored world
 * scores from its ref). With no `game`, the identity is rolled from the cue's own seed.
 */
export function fieldCue(parsed, { fallbackSeed } = {}) {
  const seed = parsed.seed !== undefined ? parsed.seed : fallbackSeed;
  if (!isSeed(seed)) throw new Error(`field score '${parsed.mood}' needs a seed — give score.seed, or let compose_world / create_beats roll one`);
  const opts = { seed, identity: parsed.game, ...(parsed.cast ? { cast: parsed.cast } : {}) };
  const m = parsed.style === 'club' ? clubScore(parsed.mood, opts) : fieldScore(parsed.mood, opts);
  if (parsed.bpm !== undefined) m.bpm = parsed.bpm;
  if (parsed.mix) {
    // Band templates supply trims during expansion. A fader is relative to
    // those defaults, so setting it to zero must preserve the original mix.
    const defaults = expandBeatsManifest(normalizeBeatsManifest(m));
    const trims = new Map(defaults.parts.map(p=>[p.name,p.trim ?? 0]));
    m.parts = m.parts.map(p => Object.hasOwn(parsed.mix,p.name)
      ? { ...p, trim:Math.max(-40,(trims.get(p.name) ?? 0)+parsed.mix[p.name]) } : p);
  }
  return parsed.loudness === undefined ? m : { ...m, export: { ...(m.export ?? {}), normalize: { ...(m.export?.normalize ?? {}), lufs: parsed.loudness } } };
}

// ── the suggestion: read a world and name the mood that fits it ────────────────
// First match wins (interiors before the land they sit in); the words are checked against the world's base, kind,
// theme and title. The mood's own row says its role.
const LEANINGS = [
  { mood: 'chapel', words: /chapel|church|temple|shrine|cathedral|monastery|abbey|sanctum/, why: 'a holy room: slow, plagal, a pedal and a distant pad' },
  { mood: 'tavern', words: /tavern|inn\b|pub\b|alehouse|saloon|restaurant|kitchen/, why: 'a warm room: a folk lilt over a walking bass' },
  { mood: 'shop', words: /shop|store|merchant|bazaar|mall|smithy|forge/, why: 'a short, light loop that waits with you' },
  { mood: 'desert', words: /desert|dune|sand|arid|oasis|canyon|mesa|mars|badland|steppe/, why: 'dry open ground: a plucked colour, a drone, no pad' },
  { mood: 'forest', words: /forest|wood|grove|jungle|swamp|marsh|glade|thicket|garden|tree/, why: 'under a canopy: slower, a modal turn, a little sparkle' },
  { mood: 'town', words: /town|plaza|square|market|harbo|port town|bazaar/, why: 'a busy square: a walking bass and a light kit' },
  { mood: 'village', words: /village|hamlet|farm|historic|cottage|homestead/, why: 'people live here: a homely chart over a walking bass' },
  { mood: 'highlands', words: /mountain|peak|highland|cliff|ridge|alpine|glacier|snow|crag|summit|volcan/, why: 'height and weather: a brass call over moving strings' },
  { mood: 'expedition', words: /ruin|cave|dungeon|crypt|catacomb|tomb|expedition|frontier|wild|colony|planet|moon|asteroid|abandoned/, why: 'unknown ground: a minor march, kept quiet enough to explore over' },
  { mood: 'wayfarer', words: /road|journey|travel|caravan|port|ship|sail|river|coast|bridge|train|railway/, why: 'on the move: a bright walking tune' },
  { mood: 'plains', words: /plain|meadow|field|grass|hill|valley|prairie|countryside|pasture|landscape|terrain|island|lake/, why: 'open country: one colour alone, a drone, a lead answered' },
];
// bases that are outdoors or level-like enough that plains is a fair default when no word matches
const OUTDOOR = new Set(['terrain', 'painted-landscape', 'controllable', 'action', 'dungeon', 'historic', 'koenigsberg', 'manji-tree', 'animal']);
// built-up or abstract places: field music is the wrong voice there
const URBAN = new Set(['city', 'fractal-city', 'transport-hub', 'transportation-hub', 'school', 'math', 'math-structure', 'planetary', 'subway-station', 'subway-building', 'floorplan']);
// the near alternatives, by the picked mood's role and energy
const ALSO = { field: { idyllic: ['highlands', 'wayfarer'], adventurous: ['plains', 'forest'] }, travel: ['plains', 'highlands'], town: ['village', 'town', 'tavern'], interior: ['tavern', 'shop', 'chapel'] };

/**
 * suggestFieldScore({ base, kind, theme, title, time }) → { mood, energy, role, why, also, audio } | null.
 * Null when nothing about the world calls for this music (a city block, a math structure): stay quiet then.
 */
export function suggestFieldScore({ base, kind, theme, title, time } = {}) {
  if (URBAN.has(base || kind)) return null;
  const text = [base, kind, theme, title].filter((x) => typeof x === 'string').join(' ').toLowerCase();
  let pick = LEANINGS.find((l) => l.words.test(text));
  if (!pick && OUTDOOR.has(base || kind)) pick = LEANINGS.find((l) => l.mood === 'plains');
  if (!pick) return null;
  let { mood } = pick;
  let why = pick.why;
  // out of doors after dark, a quiet field becomes the night
  if (time === 'night' && SCORE_MOODS[mood].role === 'field' && SCORE_MOODS[mood].energy === 'idyllic') { mood = 'night'; why = 'night: the slowest, most hushed field mood, a drone and a glint'; }
  const { energy, role } = SCORE_MOODS[mood];
  const near = Array.isArray(ALSO[role]) ? ALSO[role] : ALSO[role][energy];
  return {
    mood, energy, role, why,
    also: near.filter((m) => m !== mood).slice(0, 2),
    audio: { soundtrack: `field:${mood}` },
  };
}
