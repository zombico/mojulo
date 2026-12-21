import { encodePng } from '../landscape/surface-textures.js';
import { inkCss } from './ink.js';
import { STOCKS, MEDIA } from '../paint-2d/materials.js';
import { readParchment, paperGrain } from '../paint-2d/paper.js';
export { readParchment, paperGrain };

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
