/**
 * A STORY PLATE'S CAST — the characters a plate names (`figure.who`, `crystal.who`, settled by the game to their own
 * sketches, `ref`: game/flow-plates.js castPlates) cut out of their own figures as the start screen cuts its subjects
 * out (game/front-plates.js subjectCutOut: captured over black and over white in headless Chrome, matted, trimmed),
 * so a slide shows the game's own people drawn as the game draws them (an anime hero stays one), painted into the
 * plate in place of the silhouettes.
 *
 *   plateCast(plate, { getSketch }) → Promise<{ cast: { figure?, crystal? }, says: [string] }>: each named character's
 *                                     cut-out; one that cannot be had (no sketch, no browser) is said, and its
 *                                     silhouette stands
 *   castPlatePng(plate, { W, H, getSketch }) → Promise<{ png, says }>: the plate painted with its cast
 *
 * Not pure: the browser, and the cut-outs' cache (front-plates.js, beside the start screen's).
 */
import crypto from 'node:crypto';

import { platePng } from './story-plate.js';

// bumped when a cast cut-out's making changes: every cached one is made again
const CAST_VERSION = 'c1';
// the capture: a whole figure, tall, on a long lens (front-plates.js subjectShot), sampled down where it is laid
const CAPTURE = Object.freeze({ width: 480, height: 900 });

// how a named character stands: its view (a three-quarter by default), turned toward the plate's middle
const slotOf = (G, at = 0) => ({ crop: 'full', view: G.view ?? 'three-quarter', facing: at < 0 ? 'right' : 'left' });

/** The cut-outs of the characters a plate names (see the header). */
export async function plateCast(plate, { getSketch }) {
  const cast = {}, says = [];
  const wanted = [];
  if (plate?.figure?.ref) wanted.push(['figure', plate.figure.ref, slotOf(plate.figure, plate.figure.at)]);
  if (plate?.crystal?.ref) wanted.push(['crystal', plate.crystal.ref, slotOf({ view: 'front' })]);
  if (!wanted.length) return { cast, says };
  const { subjectCutOut } = await import('../game/front-plates.js');
  for (const [part, ref, slot] of wanted) {
    const sketch = getSketch(ref);
    if (!sketch?.manifest) { says.push(`plate.${part}: no sketch '${ref}' yet (made with the game's characters); its silhouette stands`); continue; }
    const key = crypto.createHash('sha1').update(JSON.stringify({ v: CAST_VERSION, manifest: sketch.manifest, slot, size: CAPTURE })).digest('hex').slice(0, 16);
    try {
      // eslint-disable-next-line no-await-in-loop -- one browser at a time
      cast[part] = (await subjectCutOut(sketch, slot, CAPTURE, { key: `story-${key}` })).img;
    } catch (e) {
      says.push(`plate.${part}: '${ref}' was not cut out (${String(e?.message || e).split('\n')[0]}); its silhouette stands`);
    }
  }
  return { cast, says };
}

/** The plate painted with its cast (see the header). */
export async function castPlatePng(plate, { W = 960, H = 540, getSketch }) {
  const { cast, says } = await plateCast(plate, { getSketch });
  return { png: platePng(plate, { W, H, cast }), says };
}
