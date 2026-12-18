// World pages have display colours and groups, without the WebGPU material,
// normal or portrait buffers. Preserve their shading and compress the
// background progressively using the same role weights as animePaint.
import { hexToRgb, rgbToHex } from '../polygonizer/vexar.js';
import { roles } from './depiction.js';
function roleFor(f, kind) {
  if (roles.includes(f.depictionRole)) return f.depictionRole;
  if (f.actor || /^(actor|hero|cast|figure|character)[:/-]/.test(f.group)) return 'cast';
  if (f.organic || /^(isekai:|terrain|sky|flora:)/.test(f.group)) return 'vista';
  if (kind === 'layered') return 'cast';
  if (kind === 'vehicle-instance' || /^(prop|furniture|vehicle)[:/-]/.test(f.group)) return 'props';
  return 'room';
}
const depth = { cast: 0, props: 0.69, room: 0.88, vista: 1 };
function painter(treatment, amount) {
  const anime = typeof treatment === 'string';
  const [bands, wash, sculpt] = anime ? [treatment === 'cels' ? 0.9 : 0.52, 0, 0] : treatment;
  if (!bands && !wash && !sculpt) return null;
  return (hex) => {
    if (!/^#[a-f0-9]{6}$/i.test(hex)) return hex;
    const rgb = hexToRgb(hex);
    const y = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    const quiet = anime ? amount : 0;
    const value =
      y +
      (Math.round(y / 42.5) * 42.5 - y) * bands * (1 - 0.75 * quiet) +
      (128 - y) * (0.26 * quiet + 0.1 * wash - 0.15 * sculpt);
    const saturation = 1 - 0.54 * quiet - 0.22 * wash + 0.08 * bands * (1 - quiet);
    return rgbToHex(rgb.map((c) => Math.min(255, Math.max(0, value + (c - y) * saturation))));
  };
}
export function depictBakedWorld(p, kind, settings) {
  const paint = Object.fromEntries(
    roles.map((r) => [r, painter(settings.depiction[r], settings.separation * depth[r])]),
  );
  function treat(f) {
    if (!f || f.emissive || f.glow || f.water || f.blend || f.alpha < 1) return f;
    const apply = paint[roleFor(f, kind)];
    if (!apply) return f;
    return {
      ...f,
      fill: apply(f.fill),
      ...(Array.isArray(f.cornerFills) ? { cornerFills: f.cornerFills.map(apply) } : {}),
    };
  }
  if (Array.isArray(p.faces)) p.faces = p.faces.map(treat);
  if (Array.isArray(p.repeats))
    p.repeats = p.repeats.map((r) => (Array.isArray(r?.template) ? { ...r, template: r.template.map(treat) } : r));
  p.vexar = settings;
}
