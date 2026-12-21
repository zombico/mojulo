// What a director without eyes is given: readings of real paint. A picture painted from memory
// has no plate to measure against, so it is read as it stands. Three things are told:
//   samples   for each named place the painter meant, the mean, least and most brightness there
//             and how much brightness changes across one design unit (an edge, or broken paint)
//   map       the whole sheet as letters, a row of text for each band of the picture: how light
//             each cell is, and beside it whether it is warm, cool or neither. A shape can be
//             checked for where it is and how big, before anybody sees it
//   stands    how far a named place stands from another in brightness and warmth
//   shapes    inside the outline the painter meant for a thing, how much of it is the thing, in
//             how many pieces, and each break: a patch of paint laid down for something
//             else. Colour cannot tell this (a lit coat is the colour of a lit wall), so the
//             sheet is watched as it is painted (`owned`) and each mark is kept under a name. A sample cannot tell a neck from two posts; this can
// The names are where the painter intended a thing. Whether it reads is still a viewer's to say.
const RAMP = '@%#*+=-:. ';
export function readings({ w, h, rgb }, scale) {
  const value = k => rgb[k * 3] * .213 + rgb[k * 3 + 1] * .715 + rgb[k * 3 + 2] * .072;
  // [x, y, half-width] in design units.
  function sample([x, y, a]) {
    let sum = 0, low = 255, high = 0, edge = 0, warm = 0, n = 0;
    for (let j = Math.max(0, (y - a) * scale); j < Math.min(h - scale, (y + a) * scale); j++) for (let i = Math.max(0, (x - a) * scale); i < Math.min(w - scale, (x + a) * scale); i++) {
      const k = j * w + i, v = value(k);
      sum += v; low = Math.min(low, v); high = Math.max(high, v); warm += rgb[k * 3] - rgb[k * 3 + 2];
      edge += Math.abs(v - value(k + scale)) + Math.abs(v - value(k + w * scale)); n++;
    }
    return { mean: +(sum / n).toFixed(1), low: +low.toFixed(1), high: +high.toFixed(1), edge: +(edge / (2 * n)).toFixed(1), warm: +(warm / n).toFixed(1) };
  }
  function map(cols = 64) {
    const cell = w / cols, rows = Math.round(h / cell / 2), lines = [];
    for (let r = 0; r < rows; r++) {
      let light = '', hue = '';
      for (let c = 0; c < cols; c++) {
        let v = 0, R = 0, B = 0, n = 0;
        for (let j = Math.floor(r * 2 * cell); j < Math.min(h, Math.floor((r + 1) * 2 * cell)); j += 2) for (let i = Math.floor(c * cell); i < Math.floor((c + 1) * cell); i += 2) { const k = j * w + i; v += value(k); R += rgb[k * 3]; B += rgb[k * 3 + 2]; n++; }
        light += RAMP[Math.min(RAMP.length - 1, Math.floor(v / n / 256 * RAMP.length))];
        hue += (R - B) / n > 45 ? 'w' : (R - B) / n < 12 ? 'c' : '.';
      }
      lines.push(light + '  ' + hue);
    }
    return lines.join('\n');
  }
  // outline: [[x, y], ...] in design units, the shape the painter meant the thing to fill.
  // layer: what `owned` kept, which thing each bit of paint was laid down for. Breaks and pieces
  // under `least` design units square are brushwork and are not told.
  function shapes(outline, layer, thing, least = 150) {
    const me = layer.names.indexOf(thing), gw = Math.floor(w / scale), gh = Math.floor(h / scale), kind = new Int16Array(gw * gh), edge = new Uint8Array(gw * gh);
    const within = (x, y) => { let on = false; for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const [ax, ay] = outline[i], [bx, by] = outline[j]; if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) on = !on; } return on; };
    let area = 0, mine = 0;
    // A cell is the thing's when most of its paint is; otherwise it is whichever other thing has most.
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      if (!within(x + .5, y + .5)) continue;
      const tally = []; let own = 0;
      for (let j = 0; j < scale; j++) for (let i = 0; i < scale; i++) { const o = layer.owner[(y * scale + j) * w + x * scale + i]; if (o === me) own++; else tally[o] = (tally[o] || 0) + 1; }
      const is = own * 2 >= scale * scale;
      kind[y * gw + x] = is ? 1 : 2 + tally.indexOf(Math.max(...tally.filter(v => v))); area++; if (is) mine++;
    }
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (kind[y * gw + x]) edge[y * gw + x] = !x || !y || x === gw - 1 || y === gh - 1 || !kind[y * gw + x - 1] || !kind[y * gw + x + 1] || !kind[(y - 1) * gw + x] || !kind[(y + 1) * gw + x] ? 1 : 0;
    // Flood each run of like cells; the thing is kind 1, a break is anything above.
    const seen = new Uint8Array(gw * gh), pieces = [], breaks = [], stack = [];
    for (let s = 0; s < gw * gh; s++) {
      if (!kind[s] || seen[s]) continue;
      const is = kind[s] === 1; let n = 0, sx = 0, sy = 0, x0 = gw, x1 = 0, y0 = gh, y1 = 0, open = 0; const like = [];
      stack.push(s); seen[s] = 1;
      while (stack.length) {
        const k = stack.pop(), x = k % gw, y = (k - x) / gw; n++; sx += x; sy += y; open += edge[k];
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); like[kind[k]] = (like[kind[k]] || 0) + 1;
        for (const t of [x ? k - 1 : -1, x < gw - 1 ? k + 1 : -1, y ? k - gw : -1, y < gh - 1 ? k + gw : -1]) if (t >= 0 && kind[t] && !seen[t] && (kind[t] === 1) === is) { seen[t] = 1; stack.push(t); }
      }
      if (n < least) continue;
      if (is) pieces.push(n); else breaks.push({ at: [Math.round(sx / n), Math.round(sy / n)], size: n, wide: x1 - x0 + 1, tall: y1 - y0 + 1, like: layer.names[like.indexOf(Math.max(...like.filter(v => v))) - 2], open: open > 0 });
    }
    pieces.sort((a, b) => b - a); breaks.sort((a, b) => b.size - a.size);
    return { covered: +(mine / area).toFixed(3), pieces: pieces.length, largest: +((pieces[0] || 0) / area).toFixed(3), breaks };
  }
  return { sample, map, shapes, stands: (a, b) => { const p = sample(a), q = sample(b); return { light: +(p.mean - q.mean).toFixed(1), warm: +(p.warm - q.warm).toFixed(1) }; } };
}

// Watches a sheet as it is painted. `as(name)` says what the marks that follow are for; `stroke`
// is the sheet's own, and afterwards every pixel the mark changed belongs to that name. The first
// name is the bare ground. Nothing is drawn differently: the sheet's bytes are the brush's alone.
export function owned(sheet, scale, bare = 'bare ground') {
  const { w, h, rgb } = sheet, owner = new Uint8Array(w * h), names = [bare];
  let now = 0;
  function stroke(hex, width, opacity, points, tip) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < points.length; i += 2) { x0 = Math.min(x0, points[i]); x1 = Math.max(x1, points[i]); y0 = Math.min(y0, points[i + 1]); y1 = Math.max(y1, points[i + 1]); }
    const pad = width + 8, a = Math.max(0, Math.floor((x0 - pad) * scale)), b = Math.min(w, Math.ceil((x1 + pad) * scale)), c = Math.max(0, Math.floor((y0 - pad) * scale)), d = Math.min(h, Math.ceil((y1 + pad) * scale));
    if (b <= a || d <= c) return sheet.stroke(hex, width, opacity, points, tip);
    const before = new Uint8Array((b - a) * (d - c) * 3);
    for (let j = c; j < d; j++) before.set(rgb.subarray((j * w + a) * 3, (j * w + b) * 3), (j - c) * (b - a) * 3);
    const out = sheet.stroke(hex, width, opacity, points, tip);
    for (let j = c; j < d; j++) for (let i = a; i < b; i++) { const k = (j * w + i) * 3, q = ((j - c) * (b - a) + i - a) * 3; if (rgb[k] !== before[q] || rgb[k + 1] !== before[q + 1] || rgb[k + 2] !== before[q + 2]) owner[j * w + i] = now; }
    return out;
  }
  return { stroke, owner, names, as(name) { now = names.indexOf(name); if (now < 0) now = names.push(name) - 1; } };
}
