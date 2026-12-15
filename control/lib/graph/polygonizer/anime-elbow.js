// Coincident rims on the existing elbow fold. No new vertices or rig channels.
// The two lofts remain individually closed for the mesh audit and exporters.
export function joinAnimeElbows(recipe) {
  const parts = { ...recipe.parts };
  for (const side of ['R', 'L']) {
    const arm = 'upperArm' + side, fore = 'foreArm' + side, fold = 'elbowFold' + side;
    const a = parts[arm], b = parts[fore];
    const end = a?.stations.at(-1), start = b?.stations[0];
    if (!end || !start || a.bind?.blend?.[end.id]?.[fold] !== 1 ||
        b.bind?.blend?.[start.id]?.[fold] !== 1 || a.slots.length !== b.slots.length ||
        !a.slots.every(slot => start.points[slot])) continue;

    const joint = recipe.rig.joints['elbow' + side].at;
    const centre = row => joint.map((_, i) =>
      a.slots.reduce((sum, slot) => sum + row.points[slot][i], 0) / a.slots.length);
    const upper = centre(end), lower = centre(start);
    const round = x => Math.round(x * 1e6) / 1e6;
    const rim = Object.fromEntries(a.slots.map(slot => [slot, joint.map((x, i) =>
      round(x + (end.points[slot][i] - upper[i] + start.points[slot][i] - lower[i]) / 2))]));

    // Keep each shallow cap just inside the other tube. The old tips rode
    // opposite limb bones and could emerge through the outside of the bend.
    function fit(part, row, cap, toward) {
      const stations = part.stations.map(s => s === row ? { ...s, points: structuredClone(rim) } : s);
      const caps = { ...part.caps, [cap]: joint.map((x, i) => round(x + .25 * (toward[i] - x))) };
      const bind = { ...part.bind, blend: { ...part.bind.blend, [cap]: { [fold]: 1 } } };
      return { ...part, stations, caps, bind };
    }
    parts[arm] = fit(a, end, 'tip', upper);
    parts[fore] = fit(b, start, 'back', lower);
  }
  return { ...recipe, parts };
}
