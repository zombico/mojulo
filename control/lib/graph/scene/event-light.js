// Stateless sampling at the simulation clock. Positions use the caller's
// frame, in metres. Convert axes once at the renderer boundary.
import { FX_LIGHT as F, MOMENT_TINT, fxDay } from './effect-light.js';
import { contactMatter, contactResponse } from '../rupa/contact.js';
export const rgbOf = (n) => [16, 8, 0].map((s) => ((n >> s) & 255) / 255);
const sat = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => sat(x) ** 2 * (3 - 2 * sat(x));
export function eventLights(events, clock, sky) {
  const day = fxDay(sky),
    lights = [],
    samples = [];
  for (const e of events) {
    const age = clock - e.t;
    if (age < 0 || age >= (e.duration ?? Infinity)) continue;
    const pos = e.pos,
      color = e.color ?? MOMENT_TINT[e.kind];
    const push = (p, rgb, k, r) => {
      if (k > 1e-3) lights.push({ pos: p, rgb, k: k * day, r2: r * r });
    };
    let state = { event: e, age, pos };
    switch (e.kind) {
      case 'impact': {
        const response = contactResponse(contactMatter[e.material], e);
        if (!response || response.kind !== 'spark' || age >= response.life) continue;
        state.response = response;
        push(
          pos.map((v, i) => v + (e.offset?.[i] ?? 0)),
          rgbOf(response.color),
          F.blow * response.intensity * sat(1 - age / F.blowLife) ** 2,
          F.blowReach,
        );
        break;
      }
      case 'clash':
        if (age >= F.blowLife) continue;
        push(
          pos,
          rgbOf(e.fxColor ?? 0xffd98c),
          ((F.blow * (e.fxScale ?? 3)) / 3) * (1 - age / F.blowLife) ** 2,
          F.blowReach,
        );
        break;
      case 'torch': {
        const flame = ease(age / 0.32) * (0.95 + 0.09 * Math.sin(18 * age) + 0.055 * Math.sin(41 * age));
        state.flame = flame;
        const p = pos.map((v, i) => v + (e.sway?.[i] ?? 0) * Math.sin(age * 6.4));
        state.pos = p;
        push(p, color ?? MOMENT_TINT.ignite, flame * (e.power ?? 3), 0.37);
        break;
      }
      case 'orb': {
        const t = sat((age - e.charge) / e.travel);
        const size = e.radius * ease(age / e.charge) * (1 - ease((t - 0.85) / 0.15));
        const p = pos.map((v, i) => v + (e.to[i] - v) * t + Math.sin(Math.PI * t) * (e.arc?.[i] ?? 0));
        state.pos = p;
        state.radius = size;
        push(p, color ?? MOMENT_TINT.freeze, (t ? F.head : F.charge) * size * (e.power ?? 1), size * F.reach);
        break;
      }
      case 'door': {
        const open = ease(age / e.travel) * (1 - ease((age - e.travel - e.hold) / e.travel));
        state.open = open;
        const p = pos.map((v, i) => v + e.span[i] * open * 0.5);
        push(p, color ?? MOMENT_TINT.radiance, open * (e.power ?? 6), 0.9);
        break;
      }
      case 'lightning': {
        const flash = (d) => (d < 0 ? 0 : Math.exp(-d * 11));
        state.flash = flash(age) + 0.54 * flash(age - 0.23);
        state.recovery = 1 - 0.38 * (1 - Math.exp(-age * 12)) * Math.exp(-age * 2.4);
        push(pos, color ?? MOMENT_TINT.thunder, state.flash * (e.power ?? 48), 1.25);
        break;
      }
      default:
        continue;
    }
    samples.push(state);
  }
  return { samples, lights: lights.sort((a, b) => b.k - a.k).slice(0, F.max) };
}
export function packEventLights(lights) {
  const packed = new Float32Array(F.max * 8);
  lights.slice(0, F.max).forEach(({ pos, k, rgb, r2 }, i) => packed.set([...pos, k, ...rgb, r2], 8 * i));
  return packed;
}
