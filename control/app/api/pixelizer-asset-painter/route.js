/**
 * /api/pixelizer-asset-painter — the dashboard painter's backend, over the same handler as the
 * `pixelizer_asset_painter` MCP tool (lib/mcp/tools/pixelizer-asset-painter.js), so the person and the agent write
 * the same rows through the same checks.
 *
 *   GET                        the pixel assets and the pixelizer games that have slots
 *   GET ?ref=<asset>           one asset's whole manifest, and the game slots it is placed in
 *   GET ?game=<ref>            a game's slots (each slot's size, label and the tile it wears)
 *   POST { op: 'save', ref, manifest }   the asset as painted (validated, the old one kept as a revision)
 *   POST { op: 'create' | 'paint' | 'read' | 'slots' | 'place', … }   the tool's ops
 */

import { NextResponse } from 'next/server';

import {
  pixelizerAssetPainterHandler, saveAssetManifest, listPainterRows, getAssetManifest, placementsOf,
} from '@/lib/mcp/tools/pixelizer-asset-painter';
import { artSlots } from '@/lib/graph/pixelizer/game-art';
import { SketchRepository } from '@/lib/db/repositories/sketches';

const fail = (err, status = 400) => NextResponse.json({ error: err?.message || String(err) }, { status });

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const ref = url.searchParams.get('ref');
    const game = url.searchParams.get('game');
    if (ref) return NextResponse.json({ ...getAssetManifest(ref), placed: placementsOf(ref) });
    if (game) {
      const g = SketchRepository.getByRef(game);
      if (!g || g.manifest?.engine !== 'pixelizer') return fail(new Error(`'${game}' is not a pixelizer game`), 404);
      const slots = artSlots(g.manifest.reducer).map((s) => ({
        id: s.id, label: s.label, size: s.size,
        worn: g.manifest.art?.[s.id] ?? s.default,
        placed: Boolean(g.manifest.art?.[s.id]),
      }));
      return NextResponse.json({ game: { ref: g.ref, title: g.title, reducer: g.manifest.reducer, register: g.manifest.register }, slots });
    }
    return NextResponse.json(listPainterRows());
  } catch (err) {
    return fail(err);
  }
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    if (body?.op === 'save') return NextResponse.json(saveAssetManifest(body.ref, body.manifest));
    return NextResponse.json(await pixelizerAssetPainterHandler(body));
  } catch (err) {
    return fail(err);
  }
}
