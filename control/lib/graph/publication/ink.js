// Vertical transfer at each paper sample. Normalised art controls, not
// measurements of historical pigments. No independent noise in the ink.
import { MEDIA } from './materials.js';
import { encodePngGrey, encodePngRgba } from '../landscape/surface-textures.js';

export function readInk(value) {
  if (value === undefined || value === false) return null;
  const spec = value === true ? {} : value;
  if (!spec || typeof spec !== 'object' || Array.isArray(spec) ||
      Object.keys(spec).some(k => !['load', 'binder', 'exposure', 'medium'].includes(k))) {
    throw Error('publication: ink takes true, false or { load, binder, exposure, medium }');
  }
  const { medium } = spec;
  if (medium !== undefined && (typeof medium !== 'string' || !Object.hasOwn(MEDIA, medium))) {
    throw Error('publication: ink.medium takes ' + Object.keys(MEDIA).join(', '));
  }
  const profile = MEDIA[medium];
  const { load = profile?.load ?? .84, binder = profile?.binder ?? .45, exposure = .5 } = spec;
  for (const [k, v] of Object.entries({ load, binder, exposure })) {
    if (!Number.isFinite(v) || v < 0 || v > 1 || (k === 'load' && v === 0)) {
      throw Error(`publication: ink.${k} is ${k === 'load' ? 'above 0' : '0'} to 1`);
    }
  }
  return { load, binder, exposure, ...(medium ? { medium } : {}) };
}

// A limited pore volume fills progressively. More binder slows penetration
// but protects pigment left on the surface. Deeper pigment is less visible
// at first and less exposed later. The two pools sum to the original load.
export function settleInk({ capacity, damage, relief, w }, { load, binder, exposure, medium }, deposit) {
  const profile = medium ? MEDIA[medium] : null;
  const kind = profile?.kind ?? 'liquid';
  const absorbed = new Float32Array(capacity.length);
  const surviving = new Float32Array(capacity.length);
  const opacity = new Float32Array(capacity.length);
  for (let i = 0; i < capacity.length; i++) {
    const c = capacity[i], amount = deposit ? deposit[i] : load;
    const dose = exposure * (1 + damage[i]) * (profile?.fade ?? 1);
    if (kind !== 'liquid') {
      // Particles sit on the surface. Raised grain catches dry particles.
      // Paste fills hollows. A fixed raking light modulates metallic pickup.
      const height = relief[i];
      const contact = kind === 'dry' ? .48 + .32 * load + height * (1.05 - binder) : .91 - .08 * height;
      const pickup = amount * Math.min(1, Math.max(0, contact));
      const left = pickup * Math.exp(-dose * (1 - .8 * binder));
      const slope = i % w ? height - relief[i - 1] : 0;
      const sheen = kind === 'metal' ? .7 + .3 * Math.cos(5 * slope + 1.1) : 1;
      surviving[i] = left;
      opacity[i] = -Math.expm1(-4 * left) * sheen;
      continue;
    }
    const inside = c > 0 ? -c * Math.expm1(-amount * (1 - .7 * binder) / c) : 0;
    const deep = inside * Math.exp(-.19 * dose);
    const surface = (amount - inside) * Math.exp(-dose * (2.9 - 2.45 * binder));
    absorbed[i] = inside;
    surviving[i] = deep + surface;
    opacity[i] = -Math.expm1(-4 * (.72 * deep + surface));
  }
  return { absorbed, surviving, opacity };
}

// Reader uses the full sheet and its rotated mate. The press uses a single
// complementary mask to restore paper over the ink, preserving live PDF text.
export function inkCss(sheet, ink, printStyle) {
  const { opacity } = settleInk(sheet, ink);
  const { w, h } = sheet, width = printStyle ? w : w * 2;
  const alpha = Buffer.alloc(width * h);
  for (let i = 0; i < opacity.length; i++) {
    const a = Math.round(255 * Math.round(63 * opacity[i]) / 63);
    if (printStyle) alpha[i] = 255 - a;
    else {
      const at = Math.floor(i / w) * width + i % w;
      alpha[at] = alpha[alpha.length - 1 - at] = a;
    }
  }
  let png;
  if (printStyle) {
    // Chromium can discard CSS masks on repeating fixed print layers.
    const rgba = Buffer.alloc(w * h * 4);
    for (let i = 0; i < alpha.length; i++) {
      rgba[4 * i] = sheet.rgb[3 * i];
      rgba[4 * i + 1] = sheet.rgb[3 * i + 1];
      rgba[4 * i + 2] = sheet.rgb[3 * i + 2];
      rgba[4 * i + 3] = alpha[i];
    }
    png = encodePngRgba(rgba, w, h);
  } else png = encodePngGrey(Buffer.alloc(alpha.length, 255), width, h, alpha);
  const mask = `:root{--transfer:url(data:image/png;base64,${png.toString('base64')})}`;
  if (!printStyle) return mask + `
.rd-clip{mask:var(--transfer) center/calc(100% + 5.2em) calc(100% + 4.4em) no-repeat}
@media (max-width:760px),(max-aspect-ratio:1/1){.rd-clip{mask-position:-1.8em center;mask-size:calc(200% + 7.2em) calc(100% + 3.2em)}}`;
  const [top, left = top] = printStyle.margin.split(' ');
  const [widthCss, heightCss] = printStyle.size;
  const restore = 'content:"";pointer-events:none;background:var(--transfer) center/100% 100%;z-index:1';
  return mask + `
@media screen{.book:not(.one)>section.chapter,.book.one{position:relative}
.book:not(.one)>section.chapter::after,.book.one::after{${restore};position:absolute;inset:0}}
@media print{body::after{${restore};position:fixed;inset:0;background-position:-${left} -${top};background-size:${widthCss} ${heightCss}}}`;
}
