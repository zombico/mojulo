import { installTitleArt } from './title-art.js';
import { titleGround, titleLookCss } from '../../mana-ui/title-look.js';

// Resolve once so CSS placement and the runtime's measured title share a box.
// A plate already has a slot on the card. Only a picture can move the subject.
export function directCard(card, direction, picture) {
  if (!card || !direction) return card;
  const { wide, tall } = card.frames;
  const [x, , w] = wide.subjects[0];
  const focus = (picture && direction.focus) || [(x + w / 2) / 100, 0.5];
  const right = focus[0] < 0.5;
  const frame = (F, title, menu) => ({ ...F, title: { ...F.title, ...title }, menu: { ...F.menu, ...menu } });
  const align = right ? 'end' : 'start';
  return { ...card, direction: { style: direction.style, focus }, frames: {
    wide: frame(wide, { box: [right ? 52 : 6, 20, 42, 27], align }, { box: [right ? 56 : 6, 52, 38, 38], align }),
    tall: frame(tall, { box: [6, 6, 88, 16], align: 'center' }, { box: [8, 73, 84, 21], align: 'center' }),
  } };
}

export function directionCss(card, mana, picture, tall) {
  const { style, focus: [x, y] } = card.direction;
  const menu = mana ? 'body[data-screen=title] #mana .mana-screen' : null;
  const rules = [titleLookCss(style, '#stage .st-title', menu)];
  if (!picture) rules.push(`#stage .st-ground::after{content:"";position:absolute;inset:0;--mana-du:calc(100vh / 1080);background:${titleGround(style)};mask-image:linear-gradient(90deg,transparent 12%,black 62%)}`);
  if (menu) rules.push(`${menu}>.mana-stack{max-height:38%;overflow:auto}${menu} .mana-list[data-variant=menu]{flex-shrink:0;max-width:100%}@media ${tall}{${menu}>.mana-stack{max-height:21%}}`);
  if (picture) {
    const shade = 'color-mix(in srgb,var(--bg) var(--st-shade,76%),transparent)';
    const pic = '#stage .st-ground.pic';
    rules.push(`${pic}{background:linear-gradient(${x < .5 ? 270 : 90}deg,${shade} 0% 32%,transparent 68%),var(--st-pic) ${x * 100}% ${y * 100}%/cover no-repeat}`,
      `@media ${tall}{${pic}{background-image:linear-gradient(180deg,${shade} 0% 14%,transparent 37% 51%,${shade} 73%),var(--st-pic)}}`);
  }
  return rules.join('\n');
}

// Inlined only for a directed picture. Sample the visible crop, not the full
// source. Local file URLs can deny canvas reads, so keep the CSS fallback.
function shadePicture(src, x, y) {
  const ground = document.querySelector('#stage .st-ground.pic');
  if (!ground) return;
  const image = new Image(), canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  function sample() {
    const w = innerWidth, h = innerHeight, tall = w <= h * .8;
    const scale = Math.max(w / image.width, h / image.height);
    const dw = image.width * scale, dh = image.height * scale;
    const left = Math.max(w - dw, Math.min(0, w * (tall ? .55 : x) - x * dw));
    const top = Math.max(h - dh, Math.min(0, h * .45 - y * dh));
    ground.style.backgroundPosition = 'center,' + left + 'px ' + top + 'px';
    try {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.clearRect(0, 0, 32, 32);
      ctx.drawImage(image, left * 32 / w, top * 32 / h, dw * 32 / w, dh * 32 / h);
      const pixels = ctx.getImageData(0, 0, 32, 32).data;
      const ink = getComputedStyle(document.querySelector('#stage .st-title')).color.match(/\d+/g).map(Number);
      const darkInk = .21 * ink[0] + .72 * ink[1] + .07 * ink[2] < 128;
      const light = [];
      for (let i = 0; i < pixels.length; i += 4) {
        const col = (i / 4) % 32, row = Math.floor(i / 128);
        if (tall ? row < 8 || row >= 23 : x < .5 ? col >= 17 : col < 15) {
          const value = (pixels[i] * .21 + pixels[i + 1] * .72 + pixels[i + 2] * .07) / 255;
          light.push(darkInk ? 1 - value : value);
        }
      }
      light.sort((a, b) => a - b);
      const risk = light[Math.floor(light.length * .9)];
      ground.style.setProperty('--st-shade', Math.round(26 + 64 * risk) + '%');
    } catch { ground.style.removeProperty('--st-shade'); }
  }
  image.onload = () => { sample(); window.addEventListener('resize', sample); };
  image.src = src;
}

export function stageSource(runtime, card, background, titleArt = null, uiArt = null) {
  const calls = [];
  if (card.direction && background) {
    const [x, y] = card.direction.focus;
    calls.push(`(${shadePicture.toString()})(cfg.stage.background, ${JSON.stringify(x)}, ${JSON.stringify(y)});`);
  }
  if (titleArt) calls.push(`(${installTitleArt.toString()})(cfg, typeof __manaUi === 'undefined' ? null : __manaUi);`);
  // An illustrated level uses Mana's live loader. Other levels keep the
  // original transition from the staged title.
  if (uiArt) calls.push('const load = stage.loading; stage.loading = place => __manaArt.hasLoading?.() ? false : load(place);');
  if (!calls.length) return runtime.toString();
  return `cfg => { const stage = (${runtime.toString()})(cfg); ${calls.join(' ')} return stage; }`;
}
