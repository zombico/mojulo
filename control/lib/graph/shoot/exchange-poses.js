// Add only the takes called for by a scene, to the local bake of the participating figure.
const fold = (crouch, hinge, left, right, elbowL, elbowR) => ({
  crouch,
  hinge,
  shL: { pitch: left },
  shR: { pitch: right },
  elbowL,
  elbowR,
});
const low = fold(0.93, 57, 39, 30, 15, 42);
// The same planted poses bookend consecutive takes so a cut can fall on either side of a footfall.
const ready = { ...fold(0.48, 27, -22, 24, 38, 46), head: { pitch: 12 }, stagger: -0.38, stance: 1.45 };
const grab = { ...fold(1, 72, 64, 21, 8, 56), head: { pitch: 10 }, stagger: 0.56, stance: 1.65 };
const land = { ...fold(0.94, 62, 29, 72, 45, 12), stagger: -0.64, stance: 1.6, heelL: -30 };
const brace = { ...fold(0.78, 43, 58, 54, 68, 63), stance: 1.6 };
const poses = {
  lookUp: [{}, { head: { yaw: 18, pitch: 7 } }, { head: { yaw: 24, pitch: 20 }, hinge: -4 }, { head: { pitch: 14 } }, {}],
  flinch: [{}, { ...fold(.42, 28, 76, 34, 104, 62), head: { pitch: -19, yaw: -24 } }, { ...fold(.39, 23, 68, 31, 96, 56), head: { pitch: -9 } }, { ...fold(.18, 12, 32, 20, 62, 42) }, {}],
  regret: [{}, { head: { pitch: -9 }, hinge: 5 }, { head: { pitch: -21 }, hinge: 9 }, { head: { pitch: -16 }, hinge: 6 }, {}],
  offer: [{}, fold(0.6, 38, 15, 40, 60, 40), fold(0.93, 55, 12, 72, 32, 12), {}],
  gather: [
    {},
    { head: { pitch: -19 }, hinge: 4 },
    { head: { pitch: -19 }, hinge: 4 },
    { ...fold(0.12, 10, -8, 12, 20, 32), head: { pitch: 10 }, stagger: -0.15 },
    ready,
  ],
  reach: [
    { head: { pitch: -16 } },
    { ...fold(0.24, 21, 16, 4, 18, 30), stagger: 0.22 },
    { ...fold(0.58, 42, 33, 10, 16, 46), stagger: 0.44 },
    { ...fold(0.87, 61, 51, 18, 10, 55), stagger: 0.56 },
    grab,
  ],
  rush: [
    ready,
    { ...fold(0.23, 36, -14, 55, 34, 27), stagger: -0.66, heelL: -38, head: { pitch: 15 } },
    { ...fold(0.26, 48, -12, 76, 24, 13), lift: 0.13, support: 'none', hipR: { pitch: 57 }, kneeR: 76, hipL: { pitch: -21 }, kneeL: 34, head: { pitch: 16 } },
    { ...fold(0.55, 55, 12, 77, 38, 10), stagger: -0.88, heelL: -42 },
    land,
  ],
  snatch: [grab, { ...grab, elbowL: 25, shL: { pitch: 74 } }, brace],
  brace: [land, fold(0.84, 48, 48, 80, 88, 50), brace],
  recover: [low, fold(0.55, 23, 28, 26, 56, 52), {}],
};
export function exchangeTakes(manifest) {
  const byFigure = new Map();
  for (const scene of manifest.play?.scenes ?? [])
    for (const beat of scene.beats ?? [])
      for (const op of [beat.do].flat()) {
        const glide = op?.glide;
        if (!glide?.clip) continue;
        const figure = manifest.entities?.find((e) => e.id === glide.who)?.body?.figure;
        if (!figure) continue;
        if (!byFigure.has(figure)) byFigure.set(figure, new Set());
        byFigure.get(figure).add(glide.clip);
      }
  return byFigure;
}
export function withExchangeTakes(hero, takes) {
  const clips = { ...hero.clips },
    motion = { ...hero.motion };
  for (const key of takes) {
    if (key === 'rollForward') motion.rollForward ??= true;
    else if (Object.hasOwn(poses, key)) clips['exchange_' + key] = poses[key];
  }
  return { ...hero, clips, motion };
}
