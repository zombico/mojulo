/**
 * GET /api/sketches/[ref]/game — serve a stored game manifest as its playable shell
 * (the game sibling of /world, /scene, /beats). game-metacontext.plan.md.
 *
 * The stored row is a pure RECIPE (a store schema + promoted level refs); the shell HTML +
 * store kernel are regenerated per request, and each level's contract is resolved on demand
 * from its own level sketch (no contracts baked into the game row — recipes, not renders).
 * Levels are hosted in an iframe pointing at their live /world page; the shell owns the store
 * and speaks the postMessage contract. Play data stays in the browser — nothing is written back.
 */

import { NextResponse } from 'next/server';

import { SketchRepository } from '@/lib/db/repositories/sketches';
import { resolveStoredGame } from '@/lib/graph/game/stored-game';
import { emitShellFor } from '@/lib/graph/game/shell-for';

// hud=0: game play screens present clean — the world page's dev-chrome strip (view cams,
// wireframe, fly/walk, reverse view, AI attack) never shows inside the shell's iframes.
const levelSrc = (ref) => `/api/sketches/${encodeURIComponent(ref)}/world?walk=1&hud=0`;
// menu world views (e.g. a hangar) open plain — no walk auto-entry.
const worldSrc = (ref) => `/api/sketches/${encodeURIComponent(ref)}/world?hud=0`;

export async function GET(request, { params }) {
  try {
    const { ref } = await params;
    const sketch = SketchRepository.getByRef(ref);
    if (!sketch) {
      return NextResponse.json({ error: `Sketch '${ref}' not found` }, { status: 404 });
    }
    if (!sketch.manifest || sketch.manifest.kind !== 'game') {
      return NextResponse.json({
        error: `Sketch '${ref}' is not a game`,
        hint: 'Games have manifest.kind "game" (create_game).',
      }, { status: 422 });
    }

    // Pixelizer reducer games (brickster & kin) are self-contained shells, not
    // world/level games — serve the shell directly, skipping the world resolver.
    if (sketch.manifest.engine === 'pixelizer') {
      const { emitPixelizerGame } = await import('@/lib/graph/pixelizer/pixelizer-games');
      let shellHtml;
      try {
        shellHtml = emitPixelizerGame(sketch.manifest, { title: sketch.title });
      } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 422 });
      }
      return new Response(shellHtml, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Disposition': 'inline',
          'Cache-Control': 'no-store',
        },
      });
    }

    // A versus game (a fighter, lib/graph/versus) is its own self-contained page too.
    if (sketch.manifest.engine === 'versus') {
      const { emitVersusPage } = await import('@/lib/graph/versus/versus-page');
      const { withCharacters } = await import('@/lib/graph/versus/versus-character');
      let html;
      try {
        html = emitVersusPage(await withCharacters(sketch.manifest), { title: sketch.title });
      } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 422 });
      }
      return new Response(html, {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Disposition': 'inline', 'Cache-Control': 'no-store' },
      });
    }

    // A board game (lib/graph/tabletop): its own page, the kernel and the computer carried in it.
    if (sketch.manifest.engine === 'tabletop') {
      const { emitTabletopGame } = await import('@/lib/graph/tabletop/tabletop-manifest');
      let html;
      try {
        html = emitTabletopGame(sketch.manifest, { title: sketch.title });
      } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 422 });
      }
      return new Response(html, {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Disposition': 'inline', 'Cache-Control': 'no-store' },
      });
    }

    // A table game (lib/graph/table-rpg): played in text on its own page, the kernel carried in it; its book beside it.
    if (sketch.manifest.engine === 'table-rpg') {
      const { emitTableRpgGame } = await import('@/lib/graph/table-rpg/table-rpg-manifest');
      let html;
      try {
        html = emitTableRpgGame(sketch.manifest, { title: sketch.title, bookHref: `/api/sketches/${encodeURIComponent(ref)}/bible` });
      } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 422 });
      }
      return new Response(html, {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Disposition': 'inline', 'Cache-Control': 'no-store' },
      });
    }

    let resolved;
    try {
      resolved = resolveStoredGame(ref, sketch.manifest, (r) => SketchRepository.getByRef(r), levelSrc, worldSrc);
    } catch (err) {
      // A level was deleted or its contract drifted after the game was minted — teach, don't 500.
      return NextResponse.json({ error: err.message }, { status: 422 });
    }
    // (a cutscene that is a film, flow-films.js: its video found now, so the film as it stands is the one that plays)
    const { flowFilms, withFlowVideos } = await import('@/lib/graph/game/flow-films.js');
    if (flowFilms(resolved.manifest.flow).length) {
      const { flowFilmVideos } = await import('@/lib/mcp/tools/film.js');
      const videos = await flowFilmVideos(resolved.manifest, (r) => SketchRepository.getByRef(r));
      resolved = { ...resolved, manifest: withFlowVideos(resolved.manifest, (film) => videos[film]?.url ?? null).manifest };
    }
    // (its story slides painted from words, flow-plates.js: each pointed at the /story route that paints it)
    const { withFlowPlates } = await import('@/lib/graph/game/flow-plates');
    const manifest = withFlowPlates(resolved.manifest, (step, i) => `/api/sketches/${encodeURIComponent(ref)}/story?step=${encodeURIComponent(step)}&i=${i}`);
    const html = emitShellFor(resolved, { manifest });   // the play shell when the manifest says shell: 'play', else the arena's
    return new Response(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Disposition': 'inline',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to render game shell' },
      { status: 500 },
    );
  }
}
