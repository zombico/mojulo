// What a director without eyes is given: readings of real paint. A picture painted from memory
// has no plate to measure against, so it is read as it stands. Three things are told:
//   samples   for each named place the painter meant, the mean, least and most brightness there
//             and how much brightness changes across one design unit (an edge, or broken paint)
//   map       the whole sheet as letters, a row of text for each band of the picture: how light
//             each cell is, and beside it whether it is warm, cool or neither. A shape can be
//             checked for where it is and how big, before anybody sees it
//   stands    how far a named place stands from another in brightness and warmth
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
  return { sample, map, stands: (a, b) => { const p = sample(a), q = sample(b); return { light: +(p.mean - q.mean).toFixed(1), warm: +(p.warm - q.warm).toFixed(1) }; } };
}
