/**
 * A GAME'S CREDITS, as a game manifest carries them: the words both the gameworld's roll (gameworld/credits.js) and a
 * game read off its manifest (game-resolve.js's about page, the export) share. No imports: a game's reader stays light.
 *
 *   STUDIO                     'mojulo studio'
 *   studioName({ studio?, agent? }) → 'mojulo studio[ <x.y.z>][ <agent>]': the studio as the credits name it
 *   arenaCredits({ by?, agent?, studio? }) → the `credits` an arena-shell game carries (create_game stamps it from the
 *                              operator's name), or null with no name: { by, studio?, agent? }
 *   creditsLine(credits)       → 'Made by <by> with <studioName>': the arena about page's line
 *   gameCredits(game)          → { title, roll: [{ role, names }], thanks? } | null: the roll a light-shell game carries
 *                              (its front's), as an export writes it beside the game (credits.json, the README)
 *
 * Pure.
 */
export const STUDIO = 'mojulo studio';
export const CREDIT_NAME_MAX = 60;
export const STUDIO_VERSION = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
export const aName = (v) => typeof v === 'string' && v.trim().length > 0 && v.trim().length <= CREDIT_NAME_MAX;

export const studioName = (C = {}) => [C.studio ? `${STUDIO} ${C.studio}` : STUDIO, typeof C.agent === 'string' ? C.agent.trim() : null].filter(Boolean).join(' ');

export function arenaCredits({ by, agent, studio } = {}) {
  if (!aName(by)) return null;
  return { by: by.trim(), ...(typeof studio === 'string' && STUDIO_VERSION.test(studio) ? { studio } : {}), ...(aName(agent) ? { agent: agent.trim() } : {}) };
}

export const creditsLine = (C) => `Made by ${C.by} with ${studioName(C)}`;

export function gameCredits(game) {
  const C = isObj(game?.front?.credits) ? game.front.credits : null;
  if (!C || !Array.isArray(C.roll) || !C.roll.length) return null;
  return { title: game.title, roll: C.roll.map((r) => ({ role: r.role, names: [...r.names] })), ...(C.thanks ? { thanks: C.thanks } : {}) };
}
