// Keep the authored advice searchable in layered.md. Append the available
// choices only when serving the corresponding section over MCP or CLI.
import { ANIME_STYLE_NAMES } from '@/lib/graph/polygonizer/anime-styles';
import { ANIME_BODIES } from '@/lib/graph/polygonizer/anime-bodies';
import { ANIME_HAIR_MOVES, ANIME_HAIR_STYLES, ANIME_POSES } from '@/lib/graph/polygonizer/anime-head';
import { SCULPT_SHAPE_KEYS } from '@/lib/graph/polygonizer/anime-sculpt';
import { ANIME_FRAMES } from '@/lib/graph/headgear/anime-eyewear';
import { FACE_MARKS } from '@/lib/graph/polygonizer/anime-marks';
import { WARP_KEYS } from '@/lib/graph/polygonizer/anime-form-warps';
import { GESTURE_WORDS } from '@/lib/graph/polygonizer/hero-gesture';
import { SEEDED_OUTFITS } from '@/lib/graph/outfit/styles';

const words = (name, list) => name + ' — ' + list.join(', ');
const moves = filter => Object.keys(ANIME_HAIR_MOVES).filter(k => filter(ANIME_HAIR_MOVES[k].hair));
const choices = {
  'hero-anime-style': [words('animeStyle', ANIME_STYLE_NAMES)],
  'hero-anime-body': Object.entries(ANIME_BODIES).map(([k, v]) => k + ' — ' + v.note),
  'hero-anime-face': [...Object.entries(SCULPT_SHAPE_KEYS).map(([k, v]) => words('sculpt.' + k, v)), words('expression', Object.keys(ANIME_POSES))],
  'hero-anime-hair': [words('Families', ANIME_HAIR_STYLES), words('Cuts and traits', moves(h => !h.fastener && !h.arrangement)), words('Arrangements', moves(h => h.arrangement))],
  'hero-accessories': [words('Hair fasteners', moves(h => h.fastener)), words('headgear', Object.keys(ANIME_FRAMES)), words('outfit.style', Object.keys(SEEDED_OUTFITS))],
  'hero-henshin': [words('faceMarks', FACE_MARKS), words('formWarps controls', WARP_KEYS)],
  'hero-performance': [words('gesture', GESTURE_WORDS)],
};

export function animeGuide(sections) {
  return Object.fromEntries(Object.entries(sections).map(([key, section]) => [key, !Object.hasOwn(choices, key) ? section :
    { ...section, body: section.body + '\n\n' + choices[key].join('\n') + '\n' }]));
}
