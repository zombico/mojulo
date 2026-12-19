// Flat analogue of the actor sand tattoo. Accumulate grains in page coordinates,
// bake once, keep light, type and illustrations independent of the stock.
import { STOCKS, MEDIA } from './materials.js';
import { inkCss } from './ink.js';
import { mulberry32 } from '../city/plan/dice.js';
import { encodePng } from '../landscape/surface-textures.js';

export function readParchment(value) {
  if (value === undefined || value === false) return null;
  const spec = value === true ? {} : value;
  if (!spec || typeof spec !== 'object' || Array.isArray(spec) ||
      Object.keys(spec).some(k => !['seed', 'wear', 'sizing', 'stock'].includes(k))) {
    throw Error('publication: parchment takes true, false or { seed, wear, sizing, stock }');
  }
  const { seed = 1, wear = 0.55 } = spec;
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw Error('publication: parchment.seed is a uint32');
  if (!Number.isFinite(wear) || wear < 0 || wear > 1) throw Error('publication: parchment.wear is 0 to 1');
  const { sizing, stock } = spec;
  if (stock !== undefined && (typeof stock !== 'string' || !Object.hasOwn(STOCKS, stock))) {
    throw Error('publication: parchment.stock takes ' + Object.keys(STOCKS).join(', '));
  }
  if (sizing !== undefined && (!Number.isFinite(sizing) || sizing < 0 || sizing > 1)) throw Error('publication: parchment.sizing is 0 to 1');
  return { seed, wear, ...(stock ? { stock } : {}), ...(sizing === undefined ? {} : { sizing }) };
}

export function paperGrain({ seed, wear, stock = 'parchment', sizing = STOCKS[stock].sizing }, { fibres = false } = {}) {
  const profile = STOCKS[stock];
  const random = mulberry32(seed), w = 448, h = 608;
  const density = new Float32Array(w * h);
  // Only wet proofs need the directional weights of the original fibre deposits.
  const alongX = fibres ? new Float32Array(w * h) : null;
  const alongY = fibres ? new Float32Array(w * h) : null;
  // A compact, soft footprint lets adjacent deposits merge into a tide mark.
  function deposit(x, y, r, load, axis) {
    for (let j = Math.max(0, Math.ceil(y - r)); j <= Math.min(h - 1, y + r); j++) {
      for (let i = Math.max(0, Math.ceil(x - r)); i <= Math.min(w - 1, x + r); i++) {
        const t = 1 - ((i - x) ** 2 + (j - y) ** 2) / (r * r);
        if (t <= 0) continue;
        const at = j * w + i;
        density[at] += load * t * t;
        if (fibres && axis !== undefined) {
          alongX[at] += axis * t * t;
          alongY[at] += (1 - axis) * t * t;
        }
      }
    }
  }
  // Large washes, soft clumps, then individual flecks and dragged fibres.
  for (const [count, radius, strength] of [[110, 93, 5], [3200, 14, 4], [16000, 3, 6], [2200, 1.8, 38]]) {
    for (let i = 0; i < count; i++) {
      deposit(random() * w, random() * h, radius * (.4 + .6 * random()), strength * (random() - .37));
    }
  }
  for (let i = 0; i < 3600; i++) {
    const x = w * random(), y = h * random(), a = random() * Math.PI, load = (random() - .5) * 18 * profile.fibre;
    const length = (3 + random() * 12) * profile.length;
    for (let k = 0; k < length; k++) deposit(x + k * Math.cos(a), y + k * Math.sin(a), 1.1, load, Math.cos(a) ** 2);
  }
  // Uneven handling and water collecting at the outer edges.
  for (let i = 0; i < 170; i++) {
    const side = i % 4;
    deposit(side < 2 ? side * w : random() * w, side < 2 ? random() * h : (side - 2) * h,
      4 + random() ** 2 * 64, random() * 22 * wear);
  }
  const capacity = new Float32Array(w * h), damage = new Float32Array(w * h);
  const rgb = new Uint8Array(w * h * 3), relief = new Float32Array(w * h);
  // Short clustered deposits make the hollows of a cold-pressed sheet.
  if (stock === 'coldpress') {
    for (let k = 0; k < 23000; k++) deposit(random() * w, random() * h, 1.6 + random() * 3, (random() - .5) * 24);
  }
  for (let i = 0; i < density.length; i++) {
    const x = i % w, y = Math.floor(i / w);
    const edge = Math.min(x, w - x - 1, y, h - y - 1);
    // Laid and chain lines follow the wire screen that formed the sheet.
    const wire = stock === 'laid' ? (y % 6 === 0 ? 7 : y % 6 === 1 ? -5 : 0) + (x % 78 < 2 ? 6 : 0) : 0;
    const d = density[i] + (random() - .5) * 10 + wire;
    relief[i] = Math.tanh((d - 2) / 6) * profile.tooth;
    const stain = wear * (9 + 30 * Math.exp(-edge / 11) + 25 * Math.exp(-edge / 2));
    // Dark clumps hold more pigment. Surface sizing closes the pores.
    // A worn edge also exposes more of the deposited pigment.
    capacity[i] = (1 - sizing) * 1.65 * profile.pores / (1 + Math.exp(-(d - 3) / 2.4));
    damage[i] = wear * Math.exp(-edge / 24);
    const tone = Math.max(-6, Math.min(78, 2 * Math.round((d * (.6 + wear) * profile.grain + stain * profile.age) / 2)));
    for (let c = 0; c < 3; c++) {
      const falloff = stock === 'parchment' ? [1, 1.34, 1.68][c] : 1;
      rgb[3 * i + c] = Math.max(0, Math.min(255, profile.base[c] - falloff * tone));
    }
  }
  return { w, h, rgb, capacity, damage, alongX, alongY, relief, stock };
}

export function paperField(spec, options) {
  const field = paperGrain(spec, options);
  const rgb = Buffer.from(field.rgb.buffer);
  const url = `url(data:image/png;base64,${encodePng(rgb, field.w, field.h).toString('base64')})`;
  return { ...field, rgb, url };
}

// Reader and press are usually exported together. Keep only the last bake.
let recent;
function stockSheet(spec) {
  const { seed, wear, sizing, stock } = readParchment(spec);
  if (recent?.seed !== seed || recent.wear !== wear || recent.sizing !== sizing || recent.stock !== (stock ?? 'parchment')) {
    recent = { seed, wear, sizing, ...paperField({ seed, wear, sizing, stock }) };
  }
  return recent;
}

export function parchmentCss(spec, printStyle, pigment) {
  if (!spec) return '';
  const sheet = stockSheet(spec);
  const dark = sheet.stock === 'blue';
  const color = pigment?.medium && MEDIA[pigment.medium].color;
  const mono = color || dark ? `
figure.plate svg[data-ink=mono]{mix-blend-mode:normal;stroke:var(--ink)}
svg[data-ink=mono] [stroke]:not([stroke=none]){stroke:var(--ink)}
svg[data-ink=mono] [fill]:not([fill=none]):not([data-ground]){fill:var(--ink)}
svg[data-ink=mono] [data-ground]{fill:var(--paper)}` : '';
  const palette = dark ? ':root{--ink:#fff5e1;--muted:#eee1c6;--rule:#cbb98c;--accent:#ffda91;--paper:#293950}figure.plate svg,.illustration svg{mix-blend-mode:normal}' : sheet.stock === 'parchment' ? '' : ':root{--paper:rgb(' + STOCKS[sheet.stock].base.join(',') + ')}';
  const ink = `
:root{--stock:${sheet.url}}
${pigment ? inkCss(sheet, pigment, printStyle) : ''}
:root{--paper:#f1dfb9;--ink:#332316;--muted:#66462f;--accent:#88331e;--rule:#ac8050;--tint:#bf873523}
figure.plate svg,.illustration svg{mix-blend-mode:multiply}${palette}${mono}${color ? `:root{--ink:${color};--muted:${color};--accent:${color}}` : ''}
.title h1{max-width:95%;margin:0 auto .28em;text-wrap:balance}
.title .sub{font-size:1.15em;text-wrap:balance}
.title .mark{font-size:.78em;letter-spacing:.16em}
.title:has(h1)::after{content:"◆";color:var(--accent);width:32%;line-height:0;border-top:1px solid var(--rule);margin:2em auto 0}
aside.box .label{display:block;margin-bottom:.25em}
h2{border-bottom:3px double var(--rule)}
`;
  if (printStyle) {
    // Chromium positions @page backgrounds relative to the content box.
    const [top, left = top] = printStyle.margin.split(' ');
    return ink + `
@media screen{html{background:#31221b}.book:not(.one)>section.chapter,.book.one{background-image:var(--stock);background-size:100% 100%}}
@media print{@page{background:var(--stock) -${left} -${top}/${printStyle.size.join(' ')} no-repeat}html,body,.book>section.chapter,.book.one{background:transparent}}`;
  }
  return ink + `
html{background:radial-gradient(ellipse at 50% 30%,#493327,#1b1411 75%)}
.rd-book{background-image:linear-gradient(90deg,#71370825,transparent 6%,transparent 41%,#68381925 48%,#35190080 50%,#68381925 52%,#fff5d530 55%,transparent 62%,transparent 95%,#71370830),var(--stock);
 background-size:100% 100%,50% 100%;background-repeat:no-repeat;overflow:hidden;border-radius:1% 1% 1.5% 1.5%;
 box-shadow:0 2px #82633f,0 4px #c0a274,0 5px #644223,0 7px #ac8956,0 3px 0 10px #54271c,0 3px 0 12px #2b1710,0 1em 2em #000b}
.rd-book::after{content:"";position:absolute;pointer-events:none;inset:.85em;border:3px double #88572980;border-radius:3px}
.rd-book::before{inset:0 0 0 50%;transform:rotate(180deg);background:linear-gradient(90deg,#71370830,transparent 10%,transparent 76%,#fff5d530 90%,#68381925 96%,#35190080),var(--stock) center/100% 100%}
.rd-clip{position:relative}
.rd-leaves h2{font-size:1.85em}
.rd-leaves h1{font-size:clamp(2em,4.4vw,3.8em)}
.rd-bar{margin-top:1.3em;color:#e9d5b3}
.rd-bar button{color:#ffe4b4;font-size:1.5em;padding:.25em .9em;border-color:#987958}
.rd-bar button:focus-visible{outline:2px solid currentColor}
@media (max-width:760px),(max-aspect-ratio:1/1){body{font-size:clamp(14px,3.9vw,17px)}.rd-book{background-image:var(--stock);background-size:100% 100%}.rd-book::after{inset:.55em}.rd-leaves h1{font-size:2.2em}}
`;
}
