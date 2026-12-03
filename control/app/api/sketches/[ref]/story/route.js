/**
 * GET /api/sketches/[ref]/story?step=<id>&i=<n> — a game's story slide painted from its words (a slide's `plate`,
 * matte-paint/story-plate.js), as a PNG. The /game route points a plate's slide here; export_game writes the same
 * picture to a file instead. Painted on the request and kept for the process; the next slide is painted after the
 * answer goes, so a slideshow read in order rarely waits. A plate that names the game's characters has them cut out of
 * their own figures (story-plate-cast.js, cached on disk); where they cannot be, their silhouettes stand.
 */
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { flowPlates } from '@/lib/graph/game/flow-plates';
import { readPlate } from '@/lib/graph/matte-paint/story-plate';
import { castPlatePng } from '@/lib/graph/matte-paint/story-plate-cast';

const W = 960, H = 540, PNGS = new Map();
const getSketch = (r) => SketchRepository.getByRef(r);
// (a promise kept, so a slide asked for while it is painted waits on the one painting)
const pngOf = (plate) => { const k = JSON.stringify(plate); if (!PNGS.has(k)) PNGS.set(k, castPlatePng(plate, { W, H, getSketch }).then((r) => r.png).catch((e) => { PNGS.delete(k); throw e; })); return PNGS.get(k); };

export async function GET(request, { params }) {
  const { ref } = await params;
  const sketch = SketchRepository.getByRef(ref);
  if (!sketch || sketch.manifest?.kind !== 'game') return new Response('not a game', { status: 404 });
  const url = new URL(request.url), step = url.searchParams.get('step'), i = Number(url.searchParams.get('i'));
  const all = flowPlates(sketch.manifest.flow), at = all.findIndex((p) => p.step === step && p.i === i);
  if (at < 0) return new Response('no such slide', { status: 404 });
  const { plate, errors } = readPlate(all[at].plate);
  if (!plate) return new Response(errors.join('; '), { status: 422 });
  const body = await pngOf(plate);
  const next = all[at + 1] && readPlate(all[at + 1].plate).plate;
  if (next) setImmediate(() => { pngOf(next).catch(() => { /* painted when asked */ }); });
  return new Response(body, { status: 200, headers: { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=600' } });
}
