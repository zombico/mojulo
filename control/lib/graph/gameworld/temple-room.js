// Called after the existing action-room builder. A trial stays separate from the playable manifest.
import { schools, wargodOf } from '../egocube/wargod-avatar.js';
import { mold } from '../versus/wargod.js';
import { templeContext, runTemple, graduate } from './temple.js';
export function schoolPoses(spatial = true) {
  return [0, 40, 100].map((xp) =>
    Object.keys(schools).map((style) => {
      const w = wargodOf({}, { style, xp }),
        { sample, moves, stance } = mold(w, { spatial });
      const frames = Array.from({ length: 240 }, (_, i) =>
        Object.fromEntries(Object.entries(sample(i / 30)).map(([k, v]) => [k, v.map((x) => Math.round(x * 1000))])),
      );
      return { w, spatial, moves, stance, frames };
    }),
  );
}
export function practiceWithTemple(room, recipe, { bindHero } = {}) {
  const context = templeContext(room, recipe);
  const data = schoolPoses();
  const trial = runTemple(context.recipe, data);
  const temple = { context, report: { ...graduate(trial), body: context.body, hero: context.hero }, plan: trial.plan };
  if (room.hero === 'own' && bindHero) temple.binding = bindHero(room.manifest, trial.plan);
  return { ...room, temple };
}
