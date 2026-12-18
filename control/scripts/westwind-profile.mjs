import { drawSurface } from '../lib/graph/animation2d/drawing.js';
import { lightCel } from '../lib/graph/animation2d/lighting.js';
export function profileShot({ createCanvas, Path2D }, sprites) {
  const W = 1920,
    H = 816,
    stage = createCanvas(1600, 900),
    ctx = stage.getContext('2d'),
    out = createCanvas(W, H),
    g = out.getContext('2d'),
    ticks = { 150: 1, 151: 2, 152: 2, 153: 1 },
    images = [];
  let breath = 0;
  function draw(f) {
    const t = Math.floor(f / 2) / 12;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, 1600, 900);

    ctx.translate(632, -72 + breath);
    ctx.scale(1.105, 1.105);
    function path(d, col, w = 0, line = '#16121f') {
      let z = new Path2D(d);
      ctx.fillStyle = col;
      ctx.fill(z);
      if (w) {
        ctx.lineWidth = w;
        ctx.strokeStyle = line;
        ctx.stroke(z);
      }
    }
    function wave(l) {
      return (0.75 * Math.sin(t * 3.14 - l) + 0.25 * Math.sin(t * 6.28 - 1.5 * l)) * (1 + 0.28 * Math.cos(t * 2.3));
    }
    {
      ctx.save();
      let q = wave(0.75) * 26,
        h = wave(2) * 45;
      let d = `M468 174 Q558 ${39 + q} 672 ${137 + q} L853 ${218 + h} L758 ${232 + h} L846 ${334 + h} Q699 ${345 + h} 588 ${261 + q} L519 217 L480 210Z`;
      path(d, '#02030a', 6, '#02030a');
      path(
        `M515 161 Q571 ${78 + q} 666 ${160 + q} L760 ${202 + h} L638 ${175 + q} L667 ${206 + q} L552 ${155 + q}Z`,
        '#005075',
      );
      ctx.restore();
    }
    {
      ctx.save();
      let a = wave(2) * 23,
        b = wave(3.6) * 48;
      path(
        `M430 556 L565 568 L702 ${502 + a} L861 ${552 + b} L785 ${565 + b} L856 ${652 + b} L698 ${602 + a} L573 663 L435 633Z`,
        '#ed1304',
        8,
        '#060308',
      );
      path(`M458 627 L565 609 L698 ${568 + a} L786 ${568 + b} L840 ${643 + b} L698 ${596 + a} L573 658Z`, '#8b0804');
      ctx.restore();
    }
    {
      ctx.drawImage(images[1], 0, 0, 887, 887);
      if (ticks[f]) {
        ctx.save();
        path('M184 342 L217 325 L281 303 L242 344 L196 362 Z', '#da7a2c');
        if (ticks[f] === 1) path('M196 346L252 325L202 352Z', '#fffaf0');
        path('M188 340 Q214 353 266 322 L279 312 L247 339 Q215 359 189 347Z', '#06030a');
        ctx.restore();
      }
    }
  }
  let previous;
  const plate = createCanvas(2450, 1100),
    b = plate.getContext('2d');
  const pole = createCanvas(680, 1040),
    p = pole.getContext('2d');
  p.filter = 'blur(16px)';
  for (let [x, w, c] of [
    [70, 520, '#391e26'],
    [93, 367, '#612a24'],
    [110, 15, '#ba5630'],
    [472, 8, '#2e1721'],
  ]) {
    p.fillStyle = c;
    p.fillRect(x, 0, w, 1040);
  }
  return (f, view) => {
    images[1] = sprites[view.cast[0].drawings[0].key];
    const background = sprites[view.plates[0].key];
    if (background !== previous) {
      b.clearRect(0, 0, 2450, 1100);
      b.filter = 'blur(8px)';
      b.drawImage(background, -60, -50, 2570, 1445);
      previous = background;
    }
    const t = f - 115,
      dx = (f - 94) * 0.056,
      settle = Math.max(0, f - 152),
      drift = settle < 16 ? settle ** 2 / 32 : settle - 8,
      travel = t - drift;
    g.drawImage(plate, -60 - travel * 5, -102);
    if (view.light?.mode === 'back') {
      const [u, v] = view.light.from,
        x = u * W,
        y = v * H;
      const glow = g.createRadialGradient(x, y, 25, x, y, 440);
      glow.addColorStop(0, '#fff9c8');
      glow.addColorStop(1, (view.light.color ?? '#ffca71') + '00');
      g.fillStyle = glow;
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#fff6cb';
      g.beginPath();
      g.arc(x, y, 80, 0, Math.PI * 2);
      g.fill();
    }
    for (let x of [-1.3, 2.55, 6.4]) {
      let u = 872 + (x - dx + drift * 0.056) * 610;
      g.drawImage(pole, u - 175, -90, 350, 1090);
    }
    g.fillStyle = '#ffd69028';
    g.fillRect(0, 0, W, H);
    drawSurface(g, view, 'vista');
    breath = Math.cos((f * Math.PI) / 6) * 12;
    draw(f);
    ctx.resetTransform();
    const anchor = 735 + 4 * travel + drift * 64 + 6 * Math.sin(f * 0.29);
    if (view.light) {
      const pixels = ctx.getImageData(0, 0, 1600, 900),
        accent = new Uint8Array(1600 * 900),
        data = pixels.data;
      for (let k = 0; k < 1600 * 480 * 4; k += 4) {
        const r = data[k],
          v = data[k + 1],
          blue = data[k + 2];
        if (v > 12 && blue > v && v > r * 1.65) {
          accent[k / 4] = Math.min(255, 3 * v);
          data[k] = 2;
          data[k + 1] = 3;
          data[k + 2] = 9;
        }
      }
      const [x, y] = view.light.from;
      const from =
        view.light.mode === 'rim'
          ? [-x, y]
          : [(anchor + 1.27 * 895 - x * W) / (1.27 * 1600), (y * H + 83) / (1.27 * 900)];
      lightCel(pixels, { ...view.light, from }, { accent });
      ctx.putImageData(pixels, 0, 0);
    }
    drawSurface(ctx, view, 'cast');
    g.save();
    g.translate(anchor + 1.27 * 895, -83);
    g.scale(-1.27, 1.27);
    g.drawImage(stage, 0, 0);
    g.restore();
    let grad = g.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#1b123553');
    grad.addColorStop(0.5, '#53243806');
    grad.addColorStop(1, '#ffc56833');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    for (let j = 0; j < 14; j++) {
      let x = ((j * 451 + 2750 - t * (5 + j * 0.7)) % 2220) - 100,
        y = ((j * 151 + t * 3) % 900) - 40;
      g.fillStyle = j % 2 ? '#ffcf78c0' : '#be411dc4';
      g.beginPath();
      g.ellipse(x, y, 8 + 4 * Math.sin(t * 0.2 + j), 3, j + t * 0.12, 0, Math.PI * 2);
      g.fill();
    }
    const near = 735 + 4 * travel + (2.55 - dx + drift * 0.056) * 1560;
    g.drawImage(pole, near - 376, -105, 770, 1100);
    return out;
  };
}
