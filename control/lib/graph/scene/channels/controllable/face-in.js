/**
 * In-page script: THE CHASE FACES A FOE ONLY WHERE IT STANDS (the follow camera's `faceIn`: { id, y: [y0, y1] }). The
 * chase's faced foe (worlds/controllable/rules-basic.js `face`) is held on its foe while it stands, at any range; on a
 * page where the way to the foe runs through other rooms first (a lair reached through a cave run, gameworld/lair.js), it
 * is held only while the pilot stands within the foe's span of y, its room, and let go outside it. Each frame the camera's
 * rule is given `face` as she stands; the rule reads it as it always has.
 *
 * Emitted only when the camera says `faceIn` (controllable/index.js); absent, not a byte of it.
 */
export function faceInScript() {
  return `
// --- the chase faces its foe only while the pilot stands in its room ---
(function __faceIn() {
  requestAnimationFrame(__faceIn);
  const W = window.__mojCtrl && window.__mojCtrl.world, c = W && W.byId && W.byId.__camera, r = c && c.rule, F = r && r.faceIn;
  if (!F) return;
  const p = W.pilotId ? W.byId[W.pilotId] : null, q = p && p.transform && p.transform.pos;
  r.face = q && q[1] >= F.y[0] && q[1] <= F.y[1] ? F.id : null;
})();
`;
}
