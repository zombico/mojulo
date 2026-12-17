// Advisory evidence from a PrusaSlicer text file. No firmware execution or
// interpretation of custom start/end macros. TYPE and Z comments are required.
export function inspectPrintPaths(text, { log = '', sizeZ = null, onSegment } = {}) {
  const warnings = [];
  const lines = log.split(/\r?\n/);
  for (let i = 0; i < lines.length && warnings.length < 20; i++) {
    if (!/^(?:print )?warning\s*:/i.test(lines[i])) continue;
    const block = [lines[i]];
    while (i+1 < lines.length && block.length < 12 && !/^\d+ =>|^(?:print )?warning\s*:/i.test(lines[i+1])) {
      block.push(lines[++i]);
    }
    warnings.push(block.filter(Boolean).join(' ').slice(0, 600));
  }
  let relative = false, relativeXY = false, e = 0, x = null, y = null;
  let z = null, type = '', width = null, unsupported = false, moves = 0;
  const model = new Set(), support = new Set(), bridge = new Set();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith(';Z:')) { z = Number(line.slice(3)); continue; }
    if (line.startsWith(';TYPE:')) { type = line.slice(6).trim(); continue; }
    if (line.startsWith(';WIDTH:')) { width = Number(line.slice(7)); continue; }
    if (!line || line.startsWith(';')) continue;
    const code = line.split(';', 1)[0].trim();
    const op = code.split(/\s+/, 1)[0];
    if (op === 'M82' || op === 'M83') { relative = op === 'M83'; continue; }
    if (op === 'G90' || op === 'G91') { relativeXY = op === 'G91'; continue; }
    if (/^(G0?[23]|G20|T[1-9]\d*)$/.test(op)) { unsupported = true; continue; }
    if (!/^(G0?[01]|G92)$/.test(op)) continue;
    const a = {};
    for (const m of code.matchAll(/([XYE])([-+]?(?:\d+\.?\d*|\.\d+))/g)) a[m[1]] = Number(m[2]);
    if (op === 'G92') { x = a.X ?? x; y = a.Y ?? y; e = a.E ?? e; continue; }
    const px = x, py = y;
    if (a.X != null) x = relativeXY ? x + a.X : a.X;
    if (a.Y != null) y = relativeXY ? y + a.Y : a.Y;
    if (a.E == null) continue;
    const de = relative ? a.E : a.E - e;
    e = relative ? e + a.E : a.E;
    if (!(de > 0) || !Number.isFinite(z) || px == null || py == null || (px === x && py === y)) continue;
    if (!type || /custom|skirt|brim|wipe tower|prime tower/i.test(type)) continue;
    const isSupport = /^support/i.test(type);
    if (!isSupport && !/perimeter|infill|gap fill|ironing/i.test(type)) { unsupported = true; continue; }
    (isSupport ? support : model).add(z);
    if (/bridge|overhang/i.test(type)) bridge.add(z);
    if (!isSupport) moves++;
    onSegment?.({ z, type, width, isSupport, px, py, x, y });
  }
  const levels = [...model].sort((a,b) => a-b);
  const top = levels.at(-1) ?? null;
  const height = Number(/^;\s*layer_height\s*=\s*([\d.]+)/m.exec(text)?.[1]);
  const first = Number(/^;\s*first_layer_height\s*=\s*([\d.]+)\s*$/m.exec(text)?.[1]);
  const issues = [];
  if (warnings.length) issues.push('slicer_warning');
  if (unsupported) issues.push('partial_path_coverage');
  if (!levels.length) issues.push('no_recognized_model_extrusion');
  if (top != null && Number.isFinite(sizeZ) && height > 0 && Math.abs(top-sizeZ) > height+.01) issues.push('check_top_height');
  if (levels.length && first > 0 && levels[0] > first+.01) issues.push('check_first_model_layer');
  if (height > 0 && levels.some((v,i) => i && v-levels[i-1] > height*1.5+.01)) issues.push('check_model_layer_spacing');
  return { status: issues.length ? 'review' : 'no_flags', issues, warnings,
    model_layers: model.size, support_layers: support.size, bridge_or_overhang_layers: bridge.size,
    first_bridge_or_overhang_z_mm: bridge.values().next().value ?? null,
    model_moves: moves, first_model_z_mm: levels[0] ?? null, last_model_z_mm: top };
}
