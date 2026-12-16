// Shared by the software scout, world contact sheets and final PNG frames.
// One deterministic particle stream per event. No simulation state or frame counter.
import sharp from 'sharp';
import { streamOf } from '../graph/city/plan/dice.js';
import { projectPoint } from '../graph/shoot/frame.js';
import { treatments } from '../graph/shoot/cinema.js';

const gradeStrength = (grade) => (grade === 'film' || grade === 'mono' ? 0.13 : 0.48);
export function cinemaOverlay(cinema, cam, t, width, height, beat) {
  const card = treatments[cinema.style],
    parts = [];
  const size = Math.min(width, height);
  for (const [i, e] of cinema.events.entries()) {
    const dt = t - e.at;
    if (dt < -0.13 || dt > 0.72) continue;
    const p = projectPoint(cam, e.point, { aspect: width / height });
    if (!p || p.u < 0 || p.u > 1 || p.v < 0 || p.v > 1) continue;
    if (beat?.smear && beat.event === i) {
      for (const q of e.sweeps ?? []) {
        const projected = q.map((v) => projectPoint(cam, v, { aspect: width / height }));
        if (projected.every(Boolean))
          parts.push(
            `<polygon points="${projected.map((v) => [v.u * width, v.v * height].join(',')).join(' ')}" fill="${card.ink}" stroke="${card.light}" stroke-width="${size * 0.005}" opacity=".75"/>`,
          );
      }
    }
    const rng = streamOf(cinema.seed, 'cinema-sparks', i);
    const pulse = Math.exp(-Math.abs(dt) * (dt < 0 ? 42 : 16));
    const opacity = Math.max(0, 1 - Math.max(0, dt) / 0.72);
    const angle = rng() * 38 - 19;
    parts.push(
      `<g transform="translate(${p.u * width} ${p.v * height}) scale(${size / 500})"><defs><radialGradient id="g${i}"><stop stop-color="white"/><stop offset=".21" stop-color="${card.light}" stop-opacity=".82"/><stop offset="1" stop-color="${card.ink}" stop-opacity="0"/></radialGradient></defs>`,
    );
    parts.push(`<circle r="192" opacity="${pulse * 0.8}" fill="url(#g${i})"/>`);
    if (dt < 0.19)
      for (const origin of e.trails || []) {
        const q = projectPoint(cam, origin, { aspect: width / height });
        if (!q) continue;
        const x = ((q.u - p.u) * width * 500) / size,
          y = ((q.v - p.v) * height * 500) / size;
        const a = Math.max(0, Math.min(1, 1 + dt / 0.13));
        const alpha = (1 - Math.abs(dt) / (dt < 0 ? 0.13 : 0.19)) * gradeStrength(card.grade);
        parts.push(
          `<path d="M${x} ${y} Q${x * 0.2} ${y * 0.88} ${x * (1 - a)} ${y * (1 - a)} Q${x * 0.25} ${y * 0.45} ${x} ${y}Z" fill="${card.light}" opacity="${alpha}"/>`,
        );
      }
    if (dt >= 0) {
      for (let n = 0; n < card.count; n++) {
        const a = rng() * Math.PI * 2,
          v = 160 + rng() * 620;
        const flight = (1.5 * dt) / (1 + dt * 2),
          d = 14 + flight * v * 1.35;
        const x = Math.cos(a) * d,
          y = Math.sin(a) * d + 255 * dt * dt;
        const tail = 1 - (0.16 + 0.65 * pulse) * rng();
        parts.push(
          `<path d="M${x} ${y} L${x * tail} ${y * tail - 20 * dt}" stroke="${n % 3 ? card.light : card.ink}" stroke-width="${0.8 + rng() * 3}" stroke-linecap="round" opacity="${opacity * opacity}"/>`,
        );
      }
    }
    if (card.grade === 'cel' || card.grade === 'print') {
      const rays = streamOf(cinema.seed, 'cinema-lines', i);
      for (let n = 0; n < 52; n++) {
        const a = rays() * 360,
          offset = 130 + rays() * 290;
        parts.push(
          `<path transform="rotate(${a})" d="M${offset} 0 L1150 -6 L1150 8Z" opacity="${0.75 * Math.sqrt(pulse)}" fill="${n % 2 ? card.light : '#121126'}"/>`,
        );
      }
    }
    parts.push(
      `<g transform="rotate(${angle}) scale(${Math.sqrt(pulse)})" fill="white"><path d="M-240 0 L-9 -5 L0 -96 L8 -6 L240 0 L9 6 L0 96 L-8 5Z"/><circle r="13"/></g></g>`,
    );
  }
  return parts.length
    ? Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${parts.join('')}</svg>`)
    : null;
}

const byte = (x) => Math.min(255, Math.max(0, Math.round(x)));
export async function cinemaPNG(png, cinema, cam, t, beat) {
  if (!cinema) return png;
  const {
    data,
    info: { width, height },
  } = await sharp(png).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  const { grade } = treatments[cinema.style];
  // A restrained edge lift near each projected event, using the untouched
  // luminance differences to the right and below the current pixel.
  const lights = cinema.events
    .filter((e) => Math.abs(t - e.at) < 0.42)
    .map((e) => {
      const p = projectPoint(cam, e.point, { aspect: width / height });
      return p && { x: p.u * width, y: p.v * height, amount: Math.exp(-Math.abs(t - e.at) * 7) };
    })
    .filter(Boolean);
  const exposure = Math.max(...cinema.events.map((e) => Math.exp(-Math.abs(t - e.at) * 19)));
  const palette = [
    [22, 19, 42],
    [59, 44, 78],
    [166, 53, 78],
    [255, 177, 67],
    [255, 246, 208],
  ];
  for (let y = 0, k = 0; y < height; y++)
    for (let x = 0; x < width; x++, k += 3) {
      const r = data[k],
        g = data[k + 1],
        b = data[k + 2],
        l = 0.26 * r + 0.62 * g + 0.12 * b;
      const v = 1 - 0.38 * ((x / width - 0.5) ** 2 + (y / height - 0.5) ** 2);
      let R, G, B;
      if (grade === 'mono') {
        const a = (l - 112) * 1.42 + 106;
        R = a + 10;
        G = a + 4;
        B = a - 5;
      } else if (grade === 'print') {
        [R, G, B] = palette[l < 54 ? 0 : l < 103 ? 1 : l < 154 ? 2 : l < 205 ? 3 : 4];
        if ((x % 5) ** 2 + (y % 5) ** 2 < 3) {
          R *= 0.74;
          G *= 0.74;
          B *= 0.74;
        }
      } else if (grade === 'night') {
        const glow = Math.max(0, l - 175);
        R = r * 0.46 + glow;
        G = g * 0.62 + glow;
        B = b * 0.85 + glow + 9;
      } else if (grade === 'cel') {
        R = Math.round(r / 36) * 42 - 15;
        G = Math.round(g / 36) * 42 - 15;
        B = Math.round(b / 36) * 42 - 8;
      } else {
        R = r * 1.12 - 7;
        G = g * 1.04;
        B = b * 0.94 + 6;
      }
      if (lights.length && x + 1 < width && y + 1 < height) {
        const difference = Math.max(Math.abs(g - data[k + 4]), Math.abs(g - data[k + width * 3 + 1]));
        if (difference > 26) {
          let rim = 0;
          for (const p of lights)
            rim = Math.max(rim, p.amount / (1 + (6 * ((x - p.x) ** 2 + (y - p.y) ** 2)) / (height * height)));
          const lift = rim * Math.min(100, difference) * (grade === 'night' ? 1.9 : 0.85);
          R += lift * (grade === 'night' ? 0.52 : 1);
          G += lift;
          B += lift * (grade === 'night' ? 1.6 : 0.65);
        }
      }
      if (beat?.ink && lights.length) {
        const bright = (l > 122 && Math.max(r, g, b) - Math.min(r, g, b) < 90) !== (beat.ink === 'reverse');
        const ink = bright ? [255, 240, 203] : [18, 13, 32];
        data[k] = ink[0];
        data[k + 1] = ink[1];
        data[k + 2] = ink[2];
        continue;
      }
      const gain = v * (1 + 0.18 * exposure);
      data[k] = byte(R * gain);
      data[k + 1] = byte(G * gain);
      data[k + 2] = byte(B * gain);
    }
  const overlay = cinemaOverlay(cinema, cam, t, width, height, beat);
  const image = sharp(data, { raw: { width, height, channels: 3 } });
  const graded = overlay ? image.composite([{ input: overlay }]) : image;
  return (cinema.sakuga ? graded.ensureAlpha() : graded).png().toBuffer();
}

export async function finishCinema(pngs, frames, cinema) {
  if (!cinema) return pngs;
  for (const [i, f] of frames.entries()) {
    const w = f.worldFraming ?? f.framing;
    pngs[i] = await cinemaPNG(
      pngs[i],
      cinema,
      { pos: w.cameraPosition, look: w.lookAt, hfov: w.horizontalFov, roll: f.roll },
      f.world_t,
      f.sakuga,
    );
  }
  return pngs;
}
