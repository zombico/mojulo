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
const brace = fold(0.7, 38, 70, 67, 69, 64);
const poses = {
  offer: [{}, fold(0.6, 38, 15, 40, 60, 40), fold(0.93, 55, 12, 72, 32, 12), {}],
  reach: [{}, fold(0.53, 28, 28, 15, 30, 45), low, low, low],
  rush: [{}, fold(0.46, 38, 44, 60, 53, 72), brace],
  brace: [brace, fold(0.84, 48, 48, 80, 88, 50), fold(0.95, 55, 46, 44, 63, 60)],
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
