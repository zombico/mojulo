'use client';

/**
 * /pixelizer-asset-painter's client body: paint a pixel asset cell by cell.
 *
 * The box is the asset at its own size, zoomed so every cell is a thing you can click; each painted cell can carry
 * its palette number, the paint-by-numbers reading of the recipe (`.` empty, `1` the first colour, …). Number keys
 * pick a colour, so painting by numbers is literal. Every stroke runs through applyPaint (the pure core the agent's
 * tool runs too), so what the page shows is what the recipe holds; Save writes the asset back as one revision.
 *
 * Frames are the animation: add, copy, delete, onion skin the one before, play them at a frame rate (the clip the
 * pixelizer's sprite track plays). Text mode shows the frame's rows, which a person can copy to their agent or paste
 * from it. A game's slot opens here too (?game=&slot=): the painter starts an asset from the tile the game wears and
 * Place puts it back.
 *
 * This page writes (it is the person's own paint box): it is exempt from the view-only rule by name in
 * components/view-only.test.js, as /settings and /pose-lab are.
 */

import Link from 'next/link';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

import WorkshopShell from '@/components/WorkshopShell';
import {
  applyPaint, budgetOf, cellOf, numberOf, validatePixelAsset, emitAssetFrameSvg, ASSET_REGISTERS, MAX_SIDE,
} from '@/lib/graph/pixelizer/asset-painter';

const API = '/api/pixelizer-asset-painter';
const TOOLS = ['pencil', 'eraser', 'fill', 'picker'];
const TOOL_KEYS = { p: 'pencil', b: 'pencil', e: 'eraser', f: 'fill', g: 'fill', i: 'picker' };
const UNDO_DEPTH = 100;
const BTN = 'rounded-[var(--radius-control)] border border-[color:var(--bay-rail-lit)] px-2.5 py-1 font-mono text-[11px] text-[color:var(--ink-secondary)] transition-colors duration-100 hover:text-[color:var(--ink-primary)] disabled:opacity-40';
const INPUT = 'rounded-[var(--radius-control)] border border-[color:var(--bay-rail)] bg-[color:var(--bay-void)] px-2 py-1 text-[12px] text-[color:var(--ink-primary)] focus:border-[color:var(--live)] focus:outline-none';

async function call(body) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || res.statusText);
  return json;
}
async function read(query) {
  const res = await fetch(`${API}${query ? `?${new URLSearchParams(query)}` : ''}`);
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || res.statusText);
  return json;
}

const inkOn = (hex) => {
  const n = Number.parseInt(hex.slice(1), 16);
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 140 ? '#1a1a22' : '#f4f4f8';
};

/** The zoomed box: a canvas drawn from the frame's cells, painted by pointer. */
function Box({ asset, frameIdx, onion, numbers, cellPx, onStroke, onStrokeEnd, cursor }) {
  const ref = useRef(null);
  const down = useRef(false);
  const last = useRef(null);
  const [w, h] = asset.size;
  const frame = asset.frames[frameIdx];
  const prev = onion && frameIdx > 0 ? asset.frames[frameIdx - 1] : null;

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const dpr = window.devicePixelRatio || 1;
    cv.width = w * cellPx * dpr;
    cv.height = h * cellPx * dpr;
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = frame.cells[y][x];
        if (ch === '.') {
          g.fillStyle = (x + y) % 2 ? '#d8d8de' : '#eeeef2';
          g.fillRect(x * cellPx, y * cellPx, cellPx, cellPx);
          const pch = prev?.cells[y][x];
          if (pch && pch !== '.') {
            g.globalAlpha = 0.28;
            g.fillStyle = asset.palette[numberOf(pch) - 1] ?? '#000';
            g.fillRect(x * cellPx, y * cellPx, cellPx, cellPx);
            g.globalAlpha = 1;
          }
          continue;
        }
        const color = asset.palette[numberOf(ch) - 1] ?? '#ff00ff';
        g.fillStyle = color;
        g.fillRect(x * cellPx, y * cellPx, cellPx, cellPx);
        if (numbers && cellPx >= 14) {
          g.fillStyle = inkOn(color);
          g.font = `${Math.round(cellPx * 0.46)}px ui-monospace, monospace`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(ch, x * cellPx + cellPx / 2, y * cellPx + cellPx / 2 + 0.5);
        }
      }
    }
    g.lineWidth = 1;
    for (let x = 0; x <= w; x++) {
      g.strokeStyle = x % 8 === 0 || x === w ? 'rgba(0,0,0,0.55)' : 'rgba(0,0,0,0.16)';
      g.beginPath(); g.moveTo(x * cellPx + 0.5, 0); g.lineTo(x * cellPx + 0.5, h * cellPx); g.stroke();
    }
    for (let y = 0; y <= h; y++) {
      g.strokeStyle = y % 8 === 0 || y === h ? 'rgba(0,0,0,0.55)' : 'rgba(0,0,0,0.16)';
      g.beginPath(); g.moveTo(0, y * cellPx + 0.5); g.lineTo(w * cellPx, y * cellPx + 0.5); g.stroke();
    }
    if (cursor) {
      g.strokeStyle = '#ff3d7f';
      g.lineWidth = 2;
      g.strokeRect(cursor[0] * cellPx + 1, cursor[1] * cellPx + 1, cellPx - 2, cellPx - 2);
    }
  }, [asset, frame, prev, w, h, cellPx, numbers, cursor]);

  const cellAt = (e) => {
    const r = ref.current.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / cellPx);
    const y = Math.floor((e.clientY - r.top) / cellPx);
    return x >= 0 && y >= 0 && x < w && y < h ? [x, y] : null;
  };

  return (
    <canvas
      ref={ref}
      style={{ width: w * cellPx, height: h * cellPx, touchAction: 'none', cursor: 'crosshair', imageRendering: 'pixelated' }}
      className="block rounded-sm shadow-[0_0_0_1px_rgba(0,0,0,0.4)]"
      onPointerDown={(e) => {
        const c = cellAt(e);
        if (!c) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        down.current = true;
        last.current = c;
        onStroke(c, null, e.button === 2);
      }}
      onPointerMove={(e) => {
        if (!down.current) return;
        const c = cellAt(e);
        if (!c || (last.current && c[0] === last.current[0] && c[1] === last.current[1])) return;
        onStroke(c, last.current, e.buttons === 2);
        last.current = c;
      }}
      onPointerUp={() => { if (down.current) { down.current = false; last.current = null; onStrokeEnd(); } }}
      onContextMenu={(e) => e.preventDefault()}
    />
  );
}

function FrameThumb({ asset, id, scale }) {
  const svg = useMemo(() => emitAssetFrameSvg(asset, id, { scale }), [asset, id, scale]);
  // the SVG is the pixelizer's own emission from validated cells and #rrggbb colours: no markup from outside
  return <span className="block" style={{ background: 'repeating-conic-gradient(#d8d8de 0 25%, #eeeef2 0 50%) 0 0 / 8px 8px' }} dangerouslySetInnerHTML={{ __html: svg }} />;
}

function Painter() {
  const t = useTranslations('pixelPainter');
  const router = useRouter();
  const params = useSearchParams();
  const refParam = params.get('ref');
  const gameParam = params.get('game');
  const slotParam = params.get('slot');

  const [rows, setRows] = useState(null);           // { assets, games } for the landing list
  const [asset, setAsset] = useState(null);         // the manifest being painted
  const [saved, setSaved] = useState(null);         // the manifest as last saved (dirty = asset !== saved)
  const [frameIdx, setFrameIdx] = useState(0);
  const [num, setNum] = useState(1);                // the palette number the pencil paints
  const [tool, setTool] = useState('pencil');
  const [numbers, setNumbers] = useState(true);
  const [onion, setOnion] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [fps, setFps] = useState(6);
  const [tick, setTick] = useState(0);
  const [text, setText] = useState(null);           // text mode's draft, null when closed
  const [error, setError] = useState(null);
  const [status, setStatus] = useState(null);
  const [slotInfo, setSlotInfo] = useState(null);   // { game, slots } when a game is in view
  const [placeTo, setPlaceTo] = useState({ game: gameParam || '', slot: slotParam || '' });
  const [placeClip, setPlaceClip] = useState('');   // '' places the frame in view; a clip id places it animated
  const [placed, setPlaced] = useState([]);         // the game slots this asset was placed in (sync re-copies them)
  const [newSize, setNewSize] = useState([16, 16]);
  const [newRegister, setNewRegister] = useState('16bit');
  const [cursor, setCursor] = useState(null);
  const undo = useRef([]);
  const redo = useRef([]);
  const strokeBase = useRef(null);

  const dirty = asset && saved && asset !== saved;

  // ── load ───────────────────────────────────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    setError(null);
    if (refParam) {
      read({ ref: refParam }).then((r) => { setAsset(r.manifest); setSaved(r.manifest); setPlaced(r.placed ?? []); setFrameIdx(0); undo.current = []; redo.current = []; }).catch((e) => setError(e.message));
    } else {
      setAsset(null);
      read().then(setRows).catch((e) => setError(e.message));
    }
  }, [refParam]);

  useEffect(() => {
    const g = placeTo.game;
    if (!g) { setSlotInfo(null); return; }
    read({ game: g }).then(setSlotInfo).catch((e) => setError(e.message));
  }, [placeTo.game]);

  useEffect(() => {
    if (!rows && asset) read().then(setRows).catch(() => {});
  }, [rows, asset]);

  // ── edit (every change runs through applyPaint, the core the agent's tool runs) ─────────────────────────────
  const commit = useCallback((next, { record = true } = {}) => {
    setAsset((cur) => {
      if (record && cur) {
        undo.current.push(cur);
        if (undo.current.length > UNDO_DEPTH) undo.current.shift();
        redo.current = [];
      }
      return next;
    });
  }, []);

  const paintOps = useCallback((ops, opts) => {
    try {
      setError(null);
      commit(applyPaint(asset, ops), opts);
    } catch (e) {
      setError(e.message);
    }
  }, [asset, commit]);

  const frameId = asset?.frames[frameIdx]?.id;

  const onStroke = useCallback(([x, y], from, secondary) => {
    if (!asset) return;
    const cur = asset.frames[frameIdx].cells[y][x];
    if (tool === 'picker') { if (cur !== '.') setNum(numberOf(cur)); return; }
    const n = tool === 'eraser' || secondary ? 0 : num;
    if (!strokeBase.current) strokeBase.current = asset;
    let op;
    if (tool === 'fill') op = { op: 'fill', frame: frameId, at: [x, y], n };
    else if (from) op = { op: 'line', frame: frameId, from, to: [x, y], n };
    else op = { op: 'set', frame: frameId, pixels: [[x, y, n]] };
    try {
      setAsset(applyPaint(asset, [op]));
    } catch (e) {
      setError(e.message);
    }
  }, [asset, frameIdx, frameId, tool, num]);

  const onStrokeEnd = useCallback(() => {
    if (strokeBase.current) {
      undo.current.push(strokeBase.current);
      if (undo.current.length > UNDO_DEPTH) undo.current.shift();
      redo.current = [];
      strokeBase.current = null;
    }
  }, []);

  const doUndo = useCallback(() => {
    const prev = undo.current.pop();
    if (!prev) return;
    redo.current.push(asset);
    setAsset(prev);
    setFrameIdx((i) => Math.min(i, prev.frames.length - 1));
  }, [asset]);
  const doRedo = useCallback(() => {
    const next = redo.current.pop();
    if (!next) return;
    undo.current.push(asset);
    setAsset(next);
  }, [asset]);

  // ── keys: numbers pick a colour (paint by numbers), letters pick a tool, arrows walk a cursor, space paints ──
  useEffect(() => {
    const onKey = (e) => {
      if (!asset || e.target.closest?.('input, textarea, select')) return;
      const k = e.key;
      if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); return; }
      if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'y') { e.preventDefault(); doRedo(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (k === '0') { setTool('eraser'); return; }
      const n = numberOf(k);
      if (n >= 1 && n <= asset.palette.length && /^[1-9]$/.test(k)) { setNum(n); if (tool === 'eraser' || tool === 'picker') setTool('pencil'); return; }
      if (TOOL_KEYS[k]) { setTool(TOOL_KEYS[k]); return; }
      if (k === 'n') { setNumbers((v) => !v); return; }
      if (k === 'o') { setOnion((v) => !v); return; }
      if (k.startsWith('Arrow')) {
        e.preventDefault();
        const [w, h] = asset.size;
        const [cx, cy] = cursor ?? [0, 0];
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
        setCursor([Math.max(0, Math.min(w - 1, cx + d[0])), Math.max(0, Math.min(h - 1, cy + d[1]))]);
        return;
      }
      if (k === ' ' && cursor) { e.preventDefault(); onStroke(cursor, null, false); onStrokeEnd(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [asset, cursor, tool, doUndo, doRedo, onStroke, onStrokeEnd]);

  // ── playback: the frames at fps, the way the pixelizer's sprite track steps them ──────────────────────────────
  useEffect(() => {
    if (!playing || !asset) return undefined;
    const id = setInterval(() => setTick((n) => n + 1), 1000 / fps);
    return () => clearInterval(id);
  }, [playing, fps, asset]);
  const clip = asset?.clips?.[0];
  const playFrames = clip ? clip.frames : asset?.frames.map((f) => f.id) ?? [];
  const shownId = playing && playFrames.length ? playFrames[tick % playFrames.length] : frameId;

  // ── save, create, place ───────────────────────────────────────────────────────────────────────────────────────
  const save = useCallback(async () => {
    if (!asset || !refParam) return null;
    const errors = validatePixelAsset(asset);
    if (errors.length) { setError(errors.join('; ')); return null; }
    try {
      setStatus(t('saving'));
      const res = await call({ op: 'save', ref: refParam, manifest: asset });
      setSaved(asset);
      setStatus(t('saved'));
      return res;
    } catch (e) {
      setError(e.message);
      setStatus(null);
      return null;
    }
  }, [asset, refParam, t]);

  const create = useCallback(async (body) => {
    try {
      setError(null);
      const res = await call({ op: 'create', ...body });
      const q = new URLSearchParams({ ref: res.ref });
      if (placeTo.game) q.set('game', placeTo.game);
      if (placeTo.slot) q.set('slot', placeTo.slot);
      router.push(`/pixelizer-asset-painter?${q}`);
    } catch (e) {
      setError(e.message);
    }
  }, [router, placeTo]);

  const place = useCallback(async () => {
    if (!placeTo.game || !placeTo.slot) return;
    if (dirty && !(await save())) return;
    try {
      setError(null);
      const pick = placeClip && asset?.clips?.some((c) => c.id === placeClip) ? { clip: placeClip } : { frame: frameId };
      await call({ op: 'place', ref: refParam, game: placeTo.game, slot: placeTo.slot, ...pick });
      setStatus(t('placed', { slot: placeTo.slot }));
      read({ game: placeTo.game }).then(setSlotInfo).catch(() => {});
      read({ ref: refParam }).then((r) => setPlaced(r.placed ?? [])).catch(() => {});
    } catch (e) {
      setError(e.message);
    }
  }, [placeTo, placeClip, asset, dirty, save, refParam, frameId, t]);

  const syncGames = useCallback(async () => {
    if (dirty && !(await save())) return;
    try {
      setError(null);
      const res = await call({ op: 'place', ref: refParam, sync: true });
      const n = res.updated.reduce((k, u) => k + u.slots.length, 0);
      setStatus(t('synced', { count: n }));
      if (res.skipped.length) setError(res.skipped.map((x) => `${x.slot}: ${x.reason}`).join('; '));
      if (placeTo.game) read({ game: placeTo.game }).then(setSlotInfo).catch(() => {});
    } catch (e) {
      setError(e.message);
    }
  }, [dirty, save, refParam, placeTo.game, t]);

  // ── a game slot opened before any asset: start one from the tile it wears ────────────────────────────────────
  if (!refParam && gameParam && slotParam) {
    const slot = slotInfo?.slots.find((s) => s.id === slotParam);
    return (
      <section className="space-y-4">
        <h1 className="text-xl font-semibold">{t('title')}</h1>
        {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
        {slot ? (
          <div className="flex items-center gap-4">
            <FrameThumb asset={{ kind: 'pixelizer-asset', size: slot.size, palette: slot.worn.palette, frames: [{ id: 'base', cells: slot.worn.cells }] }} id="base" scale={8} />
            <div className="space-y-2">
              <p className="text-sm">{t('slotIntro', { slot: slot.label, game: slotInfo.game.title, w: slot.size[0], h: slot.size[1] })}</p>
              <button type="button" className={BTN} onClick={() => create({ from: { game: gameParam, slot: slotParam } })}>{t('startFromSlot')}</button>
            </div>
          </div>
        ) : <p className="text-sm">{t('loading')}</p>}
      </section>
    );
  }

  // ── landing: new asset, the assets, the games' slots ─────────────────────────────────────────────────────────
  if (!refParam) {
    return (
      <section className="space-y-6">
        <header>
          <h1 className="text-xl font-semibold">{t('title')}</h1>
          <p className="text-sm text-[color:var(--ink-secondary)]">{t('subtitle')}</p>
        </header>
        {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs">{t('width')}<input aria-label={t('width')} className={`${INPUT} ml-1 w-16`} type="number" min={1} max={MAX_SIDE} value={newSize[0]} onChange={(e) => setNewSize([Number(e.target.value), newSize[1]])} /></label>
          <label className="text-xs">{t('height')}<input aria-label={t('height')} className={`${INPUT} ml-1 w-16`} type="number" min={1} max={MAX_SIDE} value={newSize[1]} onChange={(e) => setNewSize([newSize[0], Number(e.target.value)])} /></label>
          <label className="text-xs">{t('register')}
            <select aria-label={t('register')} className={`${INPUT} ml-1`} value={newRegister} onChange={(e) => setNewRegister(e.target.value)}>
              {ASSET_REGISTERS.map((r) => <option key={r} value={r}>{t('registerOption', { register: r, colors: budgetOf(r) })}</option>)}
            </select>
          </label>
          <button type="button" className={BTN} onClick={() => create({ size: newSize, register: newRegister })}>{t('newAsset')}</button>
        </div>
        <div>
          <h2 className="text-sm font-semibold">{t('assets')}</h2>
          {!rows ? <p className="text-sm">{t('loading')}</p> : rows.assets.length === 0 ? <p className="text-sm text-[color:var(--ink-secondary)]">{t('noAssets')}</p> : (
            <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-2">
              {rows.assets.map((a) => (
                <li key={a.ref}>
                  <Link className="block rounded border border-[color:var(--bay-rail)] p-2 hover:border-[color:var(--live)]" href={`/pixelizer-asset-painter?ref=${encodeURIComponent(a.ref)}`}>
                    {/* the sheet, drawn server-side from the recipe */}
                    <img alt="" src={`/api/sketches/${encodeURIComponent(a.ref)}/svg?inline=1`} className="h-16 w-auto" style={{ imageRendering: 'pixelated' }} />
                    <span className="mt-1 block text-xs">{a.title}</span>
                    <span className="block text-[11px] text-[color:var(--ink-secondary)]">{t('assetMeta', { w: a.size?.[0], h: a.size?.[1], register: a.register, frames: a.frames })}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        {rows?.games?.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold">{t('games')}</h2>
            <p className="text-xs text-[color:var(--ink-secondary)]">{t('gamesNote')}</p>
            <ul className="mt-2 space-y-1">
              {rows.games.map((g) => (
                <li key={g.ref} className="text-sm">
                  <button type="button" className="underline" onClick={() => setPlaceTo({ game: g.ref, slot: '' })}>{g.title}</button>
                  <span className="ml-2 text-xs text-[color:var(--ink-secondary)]">{g.reducer}</span>
                  {placeTo.game === g.ref && slotInfo && (
                    <ul className="mt-1 flex flex-wrap gap-2">
                      {slotInfo.slots.map((s) => (
                        <li key={s.id}>
                          <Link title={s.label} href={`/pixelizer-asset-painter?game=${encodeURIComponent(g.ref)}&slot=${encodeURIComponent(s.id)}`} className="block">
                            <FrameThumb asset={{ kind: 'pixelizer-asset', size: s.size, palette: s.worn.palette, frames: [{ id: 'base', cells: s.worn.cells }] }} id="base" scale={3} />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    );
  }

  if (!asset) return <p className="text-sm">{error ?? t('loading')}</p>;

  // ── the painter ──────────────────────────────────────────────────────────────────────────────────────────────
  const [w, h] = asset.size;
  const cellPx = Math.max(6, Math.min(44, Math.floor(560 / Math.max(w, h))));
  const budget = budgetOf(asset.register);
  const shownIdx = Math.max(0, asset.frames.findIndex((f) => f.id === shownId));
  const fittingSlots = slotInfo?.slots.filter((s) => s.size[0] === w && s.size[1] === h) ?? [];

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-baseline gap-3">
        <h1 className="text-xl font-semibold">{asset.title}</h1>
        <span className="text-xs text-[color:var(--ink-secondary)]">{t('assetMeta', { w, h, register: asset.register, frames: asset.frames.length })}</span>
        <span className="ml-auto flex items-center gap-2">
          {status && <span className="text-xs text-[color:var(--ink-secondary)]" role="status">{status}</span>}
          <button type="button" className={BTN} onClick={doUndo} disabled={!undo.current.length}>{t('undo')}</button>
          <button type="button" className={BTN} onClick={doRedo} disabled={!redo.current.length}>{t('redo')}</button>
          <button type="button" className={BTN} onClick={save} disabled={!dirty}>{dirty ? t('save') : t('saved')}</button>
          <a className="text-xs underline" href={`/api/sketches/${encodeURIComponent(refParam)}/png`} title={t('downloadSheetHint')}>{t('downloadSheet')}</a>
          <a className="text-xs underline" href={`/api/sketches/${encodeURIComponent(refParam)}/png?layout=1`}>{t('downloadLayout')}</a>
          <Link className="text-xs underline" href={`/sketches/${encodeURIComponent(refParam)}`}>{t('openSketch')}</Link>
        </span>
      </header>
      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}

      <div className="flex flex-wrap items-start gap-6">
        {/* the box */}
        <div className="space-y-2">
          <Box asset={asset} frameIdx={playing ? shownIdx : frameIdx} onion={onion && !playing} numbers={numbers} cellPx={cellPx} cursor={cursor}
            onStroke={playing ? () => {} : onStroke} onStrokeEnd={onStrokeEnd} />
          <p className="text-[11px] text-[color:var(--ink-secondary)]">{t('keysHint')}</p>
        </div>

        {/* tools, palette, preview */}
        <div className="w-[300px] space-y-4">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider">{t('tools')}</h2>
            <div className="mt-1 flex flex-wrap gap-1">
              {TOOLS.map((k) => (
                <button key={k} type="button" aria-pressed={tool === k} className={`${BTN} ${tool === k ? 'ring-2 ring-[color:var(--live)]' : ''}`} onClick={() => setTool(k)}>{t(`tool.${k}`)}</button>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              <button type="button" className={BTN} onClick={() => paintOps([{ op: 'mirror', frame: frameId, axis: 'EW' }])}>{t('mirrorEW')}</button>
              <button type="button" className={BTN} onClick={() => paintOps([{ op: 'mirror', frame: frameId, axis: 'NS' }])}>{t('mirrorNS')}</button>
              {[['←', [-1, 0]], ['→', [1, 0]], ['↑', [0, -1]], ['↓', [0, 1]]].map(([label, by]) => (
                <button key={label} type="button" className={BTN} aria-label={t('shift', { dir: label })} onClick={() => paintOps([{ op: 'shift', frame: frameId, by, wrap: true }])}>{label}</button>
              ))}
              <button type="button" className={BTN} onClick={() => paintOps([{ op: 'clear', frame: frameId }])}>{t('clear')}</button>
            </div>
            <div className="mt-2 flex gap-3 text-xs">
              <label><input type="checkbox" checked={numbers} onChange={(e) => setNumbers(e.target.checked)} /> {t('showNumbers')}</label>
              <label><input type="checkbox" checked={onion} onChange={(e) => setOnion(e.target.checked)} /> {t('onion')}</label>
            </div>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider">{t('palette', { used: asset.palette.length, budget })}</h2>
            <div className="mt-1 flex flex-wrap gap-1">
              <button type="button" aria-pressed={tool === 'eraser'} title={t('emptyCell')} onClick={() => setTool('eraser')}
                className={`h-8 w-8 rounded-sm text-xs ${tool === 'eraser' ? 'ring-2 ring-[color:var(--live)]' : ''}`}
                style={{ background: 'repeating-conic-gradient(#d8d8de 0 25%, #eeeef2 0 50%) 0 0 / 8px 8px', color: '#333' }}>.</button>
              {asset.palette.map((c, i) => (
                <button key={i} type="button" aria-pressed={num === i + 1 && tool !== 'eraser'} title={c}
                  onClick={() => { setNum(i + 1); if (tool === 'eraser' || tool === 'picker') setTool('pencil'); }}
                  className={`h-8 w-8 rounded-sm font-mono text-xs ${num === i + 1 && tool !== 'eraser' ? 'ring-2 ring-[color:var(--live)] ring-offset-1' : ''}`}
                  style={{ background: c, color: inkOn(c) }}>{cellOf(i + 1)}</button>
              ))}
              {asset.palette.length < budget && (
                <button type="button" className="h-8 w-8 rounded-sm border border-dashed text-xs" title={t('addColor')}
                  onClick={() => { paintOps([{ op: 'palette', index: asset.palette.length + 1, color: asset.palette[num - 1] ?? '#808080' }]); setNum(asset.palette.length + 1); }}>+</button>
              )}
            </div>
            <label className="mt-2 flex items-center gap-2 text-xs">
              {t('editColor', { n: cellOf(num) })}
              <input type="color" value={asset.palette[num - 1] ?? '#000000'} onChange={(e) => paintOps([{ op: 'palette', index: num, color: e.target.value }])} />
              <span className="font-mono">{asset.palette[num - 1]}</span>
            </label>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider">{t('preview')}</h2>
            <div className="mt-1 flex items-end gap-3">
              <FrameThumb asset={asset} id={shownId} scale={1} />
              <FrameThumb asset={asset} id={shownId} scale={Math.max(2, Math.floor(96 / Math.max(w, h)))} />
              <span className="scale-x-[-1]" title={t('facingE')}><FrameThumb asset={asset} id={shownId} scale={Math.max(2, Math.floor(96 / Math.max(w, h)))} /></span>
            </div>
            <p className="mt-1 text-[11px] text-[color:var(--ink-secondary)]">{t('facingNote')}</p>
          </div>
        </div>
      </div>

      {/* frames: the animation */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider">{t('frames')}</h2>
        <div className="mt-1 flex flex-wrap items-end gap-2">
          {asset.frames.map((f, i) => (
            <button key={f.id} type="button" aria-pressed={i === frameIdx} onClick={() => { setPlaying(false); setFrameIdx(i); }}
              className={`rounded p-1 text-[11px] ${i === frameIdx ? 'ring-2 ring-[color:var(--live)]' : 'ring-1 ring-[color:var(--bay-rail)]'}`}>
              <FrameThumb asset={asset} id={f.id} scale={Math.max(1, Math.floor(48 / Math.max(w, h)))} />
              <span className="block">{f.id}</span>
            </button>
          ))}
          <span className="flex flex-col gap-1">
            <button type="button" className={BTN} onClick={() => { const id = nextFrameId(asset); paintOps([{ op: 'add_frame', id, from: frameId }]); setFrameIdx(asset.frames.length); }}>{t('copyFrame')}</button>
            <button type="button" className={BTN} onClick={() => { const id = nextFrameId(asset); paintOps([{ op: 'add_frame', id }]); setFrameIdx(asset.frames.length); }}>{t('blankFrame')}</button>
            <button type="button" className={BTN} disabled={asset.frames.length < 2} onClick={() => { paintOps([{ op: 'remove_frame', id: frameId }]); setFrameIdx(Math.max(0, frameIdx - 1)); }}>{t('deleteFrame')}</button>
          </span>
          <span className="ml-4 flex items-center gap-2 text-xs">
            <button type="button" className={BTN} disabled={asset.frames.length < 2 && !clip} onClick={() => { setTick(0); setPlaying((p) => !p); }}>{playing ? t('stop') : t('play')}</button>
            <label>{t('fps')} <input aria-label={t('fps')} className={`${INPUT} w-14`} type="number" min={1} max={60} value={clip?.fps ?? fps}
              onChange={(e) => { const v = Math.max(1, Math.min(60, Number(e.target.value) || 1)); setFps(v); if (clip) paintOps([{ op: 'clip', id: clip.id, frames: clip.frames, fps: v }]); }} /></label>
            {clip
              ? <span className="text-[color:var(--ink-secondary)]">{t('clipNote', { clip: clip.id, frames: clip.frames.join(' ') })}</span>
              : <button type="button" className="underline" disabled={asset.frames.length < 2} onClick={() => paintOps([{ op: 'clip', id: 'loop', frames: asset.frames.map((f) => f.id), fps }])}>{t('makeClip')}</button>}
          </span>
        </div>
      </div>

      {/* text mode: the rows themselves, to hand to an agent or take from one */}
      <div>
        <button type="button" className="text-xs underline" onClick={() => setText(text === null ? asset.frames[frameIdx].cells.join('\n') : null)}>{text === null ? t('textOpen') : t('textClose')}</button>
        {text !== null && (
          <div className="mt-1 space-y-1">
            <textarea aria-label={t('textLabel')} className={`${INPUT} block w-full max-w-[640px] font-mono text-sm leading-tight`} spellCheck={false}
              rows={Math.min(h, 32) + 1} value={text} onChange={(e) => setText(e.target.value)} />
            <p className="text-[11px] text-[color:var(--ink-secondary)]">{t('textHint')}</p>
            <button type="button" className={BTN} onClick={() => paintOps([{ op: 'rows', frame: frameId, cells: text.split('\n').map((r) => r.trimEnd()).filter((r, i, a) => i < h || r) }])}>{t('textApply')}</button>
          </div>
        )}
      </div>

      {/* place into a game */}
      <div className="rounded border border-[color:var(--bay-rail)] p-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider">{t('placeTitle')}</h2>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
          <select aria-label={t('game')} className={`${INPUT}`} value={placeTo.game} onChange={(e) => setPlaceTo({ game: e.target.value, slot: '' })}>
            <option value="">{t('chooseGame')}</option>
            {(rows?.games ?? []).map((g) => <option key={g.ref} value={g.ref}>{g.title}</option>)}
          </select>
          {placeTo.game && (
            <select aria-label={t('slot')} className={`${INPUT}`} value={placeTo.slot} onChange={(e) => setPlaceTo({ ...placeTo, slot: e.target.value })}>
              <option value="">{fittingSlots.length ? t('chooseSlot') : t('noFittingSlot', { w, h })}</option>
              {fittingSlots.map((s) => <option key={s.id} value={s.id}>{s.label}{s.placed ? ` ${t('slotPainted')}` : ''}</option>)}
            </select>
          )}
          {asset.clips?.length > 0 && (
            <select aria-label={t('placeWhat')} className={`${INPUT}`} value={placeClip} onChange={(e) => setPlaceClip(e.target.value)}>
              <option value="">{t('placeFrameOption', { frame: frameId })}</option>
              {asset.clips.map((c) => <option key={c.id} value={c.id}>{t('placeClipOption', { clip: c.id, count: c.frames.length })}</option>)}
            </select>
          )}
          <button type="button" className={BTN} disabled={!placeTo.game || !placeTo.slot} onClick={place}>
            {placeClip ? t('placeClip', { clip: placeClip }) : t('place', { frame: frameId })}
          </button>
          {placeTo.game && <a className="text-xs underline" href={`/api/sketches/${encodeURIComponent(placeTo.game)}/game`} target="_blank" rel="noreferrer">{t('playGame')}</a>}
        </div>
        <p className="mt-1 text-[11px] text-[color:var(--ink-secondary)]">{t('placeNote')}</p>
        {placed.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span>{t('wornIn', { list: placed.map((p) => `${p.title} · ${p.slot}${p.clip ? ` (${p.clip})` : ''}`).join(', ') })}</span>
            <button type="button" className={BTN} onClick={syncGames}>{t('sync')}</button>
          </div>
        )}
      </div>
    </section>
  );
}

function nextFrameId(asset) {
  for (let i = asset.frames.length + 1; ; i++) {
    const id = `frame-${i}`;
    if (!asset.frames.some((f) => f.id === id)) return id;
  }
}

export default function PainterBody({ authEnabled }) {
  const t = useTranslations('pixelPainter');
  return (
    <WorkshopShell posture="scroll" width={1400} authEnabled={authEnabled} crumb={t('title')}>
      <Suspense fallback={<div className="min-h-[50vh]" aria-hidden />}>
        <Painter />
      </Suspense>
    </WorkshopShell>
  );
}
