// stick-rig.jpg: how a character is rigged, drawn from the primitive itself: figure-vajra's joints, edges, radii and
// LIMITS, figure-posing's words, figure-cast's proportions. Only the flesh rings' girths in panel 4 are a sketch.
//
//   node docs/images/src/stick-rig/run.mjs [workDir]
//
// No database writes. MOJULO_CHROMIUM names the browser when none is found on its own (Playwright draws the SVG).
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { register, createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const control = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../control');
const work = path.resolve(process.argv[2] || path.join(tmpdir(), 'mj-stick-rig'));
mkdirSync(work, { recursive: true });
process.chdir(control);
register(pathToFileURL(path.join(control, 'scripts/mcp-stdio-loader.mjs')).href);
const imp = (p) => import(pathToFileURL(path.join(control, p)).href);
const V = await imp('lib/graph/polygonizer/figure-vajra.js');
const P = await imp('lib/graph/polygonizer/figure-posing.js');
const K = await imp('lib/graph/polygonizer/figure-cast.js');
const OUT = path.join(work, 'stick-rig.svg');

const BG = '#f5f3ef', INK = '#2b2a28', MUTE = '#8a857c', GHOST = '#cfc9bf';
const BONE = { head: '#c0504d', neck: '#d9894a', torso: '#d4a63a', upperArm: '#5b8f5a', forearm: '#3f8f8a', thigh: '#4f6fb0', shin: '#7a5aa8' };
const PW = 380, PH = 560, TOP = 96, GAP = 24, N = 5;
const W = N * PW + (N - 1) * GAP + 80, H = TOP + PH + 150;
const out = [];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const f = (n) => Math.round(n * 10) / 10;

// a camera: azimuth a (0 front, 90 the figure's right side), scale s, the floor at (cx, fy)
const cam = (a, s, cx, fy, el = 0) => {
  const r = a * Math.PI / 180, c = Math.cos(r), n = Math.sin(r), e = el * Math.PI / 180, ce = Math.cos(e), se = Math.sin(e);
  const dd = (q) => q.x * n + q.y * c;
  return { far: (k) => (n >= 0 ? /L$/.test(k) : /R$/.test(k)), p: (q) => [cx - q.x * c * s + q.y * n * s, fy - (q.z * ce - dd(q) * se) * s], depth: (q) => dd(q) * ce + q.z * se, s };
};
const EDGES = V.FIGURE_EDGES.map((e) => e.tri);
const segs = (m) => EDGES.flatMap(([a, b, c]) => [[a, b], [b, c]]);
const isLeft = (k) => /L$/.test(k);

function stick(m, cm, { color = INK, width = 4, joints = true, ghost = false, radii = V.FIGURE_RADII, jointScale = 0.9 } = {}) {
  const list = segs(m).map(([a, b]) => ({ a, b, d: (cm.depth(m[a]) + cm.depth(m[b])) / 2 })).sort((u, v) => u.d - v.d);
  for (const { a, b } of list) {
    const [x1, y1] = cm.p(m[a]), [x2, y2] = cm.p(m[b]);
    const far = !ghost && cm.far(a) && cm.far(b);
    out.push(`<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${ghost ? GHOST : color}" stroke-opacity="${far ? 0.45 : 1}" stroke-width="${width}" stroke-linecap="round"${ghost ? ' stroke-dasharray="6 6"' : ''}/>`);
  }
  if (!joints) return;
  const ks = Object.keys(V.FIGURE_NODES).sort((a, b) => cm.depth(m[a]) - cm.depth(m[b]));
  for (const k of ks) {
    const [x, y] = cm.p(m[k]);
    out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(Math.max(4, radii[k] * cm.s * jointScale))}" fill="${ghost ? BG : '#fffdf8'}" stroke="${ghost ? GHOST : color}" stroke-width="${ghost ? 2 : 3}" stroke-opacity="${!ghost && cm.far(k) ? 0.5 : 1}"/>`);
  }
}
const text = (x, y, s, { size = 15, fill = INK, anchor = 'start', weight = 400, family = 'Inter', style = '' } = {}) =>
  out.push(`<text x="${f(x)}" y="${f(y)}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${style ? ` font-style="${style}"` : ''}>${esc(s)}</text>`);
function caption(i, title, lines) {
  const x0 = 40 + i * (PW + GAP);
  out.push(`<circle cx="${x0 + 16}" cy="${TOP - 34}" r="15" fill="${INK}"/>`);
  text(x0 + 16, TOP - 29, String(i + 1), { size: 16, fill: '#fff', anchor: 'middle', weight: 700 });
  text(x0 + 42, TOP - 28, title, { size: 21, weight: 600 });
  lines.forEach((l, k) => text(x0 + 4, TOP + PH + 34 + k * 22, l, { size: 15.5, fill: '#4a4741' }));
}
const panel = (i) => {
  const x0 = 40 + i * (PW + GAP);
  out.push(`<rect x="${x0}" y="${TOP}" width="${PW}" height="${PH}" rx="14" fill="#fffdf8" stroke="#e4ded3"/>`);
  return x0;
};

// the pose every panel from 3 on plays, in the posing words
const SPEC = { armL: 'up', elbowL: 'slight', armR: 'outward', elbowR: 'bent', legR: 'forward', kneeR: 'bent', spine: { twist: ['right', 0.3] } };
const rest = V.basePositions();
const posed = V.articulate(P.resolvePose(SPEC));

// 1 · the stick
{
  const x0 = panel(0), cm = cam(0, 500, x0 + 172, TOP + PH - 50);
  stick(rest, cm, { width: 5, jointScale: 0.5 });
  const L = [['headTop', 'head', 1], ['neckHub', 'neck hub', 1], ['navel', 'navel', 1], ['pelvisHub', 'pelvis hub', 1],
    ['shoulderR', 'shoulder', 0], ['elbowR', 'elbow', 0], ['wristR', 'wrist', 0], ['hipR', 'hip', 0], ['kneeR', 'knee', 0], ['ankleR', 'ankle', 0]];
  for (const side of [0, 1]) {
    const items = L.filter((l) => l[2] === side).map(([k, lab]) => ({ k, lab, y: cm.p(rest[k])[1] })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < items.length; i++) items[i].ty = Math.max(items[i].y, (items[i - 1].ty ?? items[i - 1].y) + 22);
    for (const it of items) {
      const [x, y] = cm.p(rest[it.k]), ty = it.ty ?? it.y;
      if (side === 0) { out.push(`<polyline points="${x0 + 96},${f(ty)} ${f(x - 30)},${f(ty)} ${f(x - 9)},${f(y)}" fill="none" stroke="${GHOST}" stroke-width="1.5"/>`); text(x0 + 18, ty + 5, it.lab, { size: 14, fill: '#4a4741' }); }
      else { out.push(`<polyline points="${f(x + 9)},${f(y)} ${f(x + 30)},${f(ty)} ${x0 + PW - 84},${f(ty)}" fill="none" stroke="${GHOST}" stroke-width="1.5"/>`); text(x0 + PW - 80, ty + 5, it.lab, { size: 14, fill: '#4a4741' }); }
    }
  }
  caption(0, 'The stick', ['The same named joints under every body,', 'each a hub joined to its neighbours', 'by bones: head, trunk, two girdles,', 'two arms and two legs.']);
}

// 2 · each joint has its range (the figure's right side, seen from that side)
{
  const x0 = panel(1), cm = cam(90, 470, x0 + 150, TOP + PH - 40);
  const fan = (at, from, sweep, r, col) => {
    // a fan in the side view: angles in screen degrees, 0 = screen right (the figure's front), 90 = down
    const [cx, cy] = cm.p(at); const a0 = from * Math.PI / 180, a1 = (from + sweep) * Math.PI / 180;
    const p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)], p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
    const large = Math.abs(sweep) > 180 ? 1 : 0, sweepFlag = sweep > 0 ? 1 : 0;
    out.push(`<path d="M${f(cx)},${f(cy)} L${f(p0[0])},${f(p0[1])} A${r},${r} 0 ${large} ${sweepFlag} ${f(p1[0])},${f(p1[1])} Z" fill="${col}" fill-opacity="0.16" stroke="${col}" stroke-opacity="0.7" stroke-width="2"/>`);
  };
  const Lm = V.LIMITS;
  fan(rest.shoulderR, 90, -Lm.shoulder, 96, BONE.upperArm);   // down, swung forward and up
  fan(rest.elbowR, 90, -Lm.elbow, 62, BONE.forearm);          // the forearm folds forward only
  fan(rest.hipR, 90 - Lm.hip, 2 * Lm.hip, 118, BONE.thigh);   // a cone about the hang
  fan(rest.kneeR, 90, Lm.knee, 74, BONE.shin);                // the shin folds back only
  stick(rest, cm, { width: 5, jointScale: 0.5 });
  const lab = (k, x, dy, s1, s2, col) => { const y = cm.p(rest[k])[1] + dy; text(x, y, s1, { size: 14.5, weight: 600, fill: col }); text(x, y + 18, s2, { size: 13.5, fill: '#5a564f' }); };
  lab('shoulderR', x0 + 236, -64, `shoulder ${Lm.shoulder}°`, 'a ball, the widest', BONE.upperArm);
  lab('elbowR', x0 + 236, 30, `elbow ${Lm.elbow}°`, 'a hinge, forward only', BONE.forearm);
  lab('hipR', x0 + 236, 120, `hip ${Lm.hip}°`, 'a ball, kept for balance', BONE.thigh);
  lab('kneeR', x0 + 20, 70, `knee ${Lm.knee}°`, 'a hinge, back only', BONE.shin);
  text(x0 + 18, TOP + 32, 'front →', { size: 13, fill: MUTE });
  caption(1, 'Every joint has a range', ['Balls turn in a cone, hinges fold one', 'way. Ask an elbow for 220° and it stops', 'at 150°, so no pose can break the body', 'or bend a knee the wrong way.']);
}

// 3 · words make the pose
{
  const x0 = panel(2), cm = cam(50, 360, x0 + PW / 2 + 10, TOP + PH - 30, 14);
  stick(rest, cm, { ghost: true, width: 3, jointScale: 0.5 });
  stick(posed, cm, { width: 5, jointScale: 0.55 });
  const code = ['armL: up,               elbowL: slight', 'armR: outward,          elbowR: bent', 'legR: forward,          kneeR: bent', 'spine: twist right'];
  out.push(`<rect x="${x0 + 14}" y="${TOP + 14}" width="${PW - 28}" height="${code.length * 21 + 18}" rx="8" fill="#f1ede5"/>`);
  code.forEach((l, k) => text(x0 + 26, TOP + 38 + k * 21, l, { size: 13, family: 'DejaVu Sans Mono, monospace', fill: '#3b3934' }));
  caption(2, 'Words make the pose', ['Say where a limb points and how far a', 'hinge bends; the words become joint', 'angles, held to each range. A clip is', 'poses over time: a walk, a jump, a swing.']);
}

// 4 · the body rides its bones
{
  const x0 = panel(3), cm = cam(50, 370, x0 + PW / 2 + 30, TOP + PH - 34, 18);
  const m = posed, R = V.FIGURE_RADII, G = 2.6;
  // a girth per bone (stand units) at its two ends: a sketch of flesh, the binding is the point
  const parts = [
    ['headBase', 'headTop', 'head', [0.05, 0.075, 0.07, 0.03], 5], ['neckHub', 'headBase', 'neck', [0.034, 0.03], 2],
    ['neckHub', 'navel', 'torso', [0.075, 0.1, 0.085], 5], ['navel', 'pelvisHub', 'torso', [0.085, 0.09], 3],
    ['shoulderR', 'elbowR', 'upperArm', [0.04, 0.03], 4], ['elbowR', 'wristR', 'forearm', [0.03, 0.022], 4],
    ['shoulderL', 'elbowL', 'upperArm', [0.04, 0.03], 4], ['elbowL', 'wristL', 'forearm', [0.03, 0.022], 4],
    ['hipR', 'kneeR', 'thigh', [0.06, 0.04], 5], ['kneeR', 'ankleR', 'shin', [0.04, 0.026], 5],
    ['hipL', 'kneeL', 'thigh', [0.06, 0.04], 5], ['kneeL', 'ankleL', 'shin', [0.04, 0.026], 5],
  ];
  const girth = (g, t) => { const k = (g.length - 1) * t, i = Math.min(g.length - 2, Math.floor(k)); return g[i] + (g[i + 1] - g[i]) * (k - i); };
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }), lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
  const rings = [];
  for (const [a, b, bone, gs, n] of parts) {
    const u = V.normalize3(sub(m[b], m[a]));
    const ref = Math.abs(u.z) < 0.9 ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 };
    const e1 = V.normalize3(V.cross3(u, ref)), e2 = V.cross3(u, e1);
    for (let i = 0; i <= n; i++) {
      const t = i / n, c = lerp(m[a], m[b], t), r = girth(gs, t);
      const pts = []; for (let k = 0; k <= 32; k++) { const th = k / 32 * 2 * Math.PI; pts.push({ x: c.x + r * (Math.cos(th) * e1.x + Math.sin(th) * e2.x), y: c.y + r * (Math.cos(th) * e1.y + Math.sin(th) * e2.y), z: c.z + r * (Math.cos(th) * e1.z + Math.sin(th) * e2.z) }); }
      const joint = (i === 0 && !['head', 'neck'].includes(bone) && !(bone === 'torso' && a === 'neckHub')) ? true : false;
      rings.push({ pts, col: BONE[bone], d: cm.depth(c), left: cm.far(a) || cm.far(b), joint, end: i === n, shared: i === 0 && a === 'elbowR' });
    }
  }
  stick(m, cm, { color: '#b9b2a6', width: 3, joints: false });
  rings.sort((p, q) => p.d - q.d);
  for (const r of rings) {
    const d = r.pts.map((q, k) => `${k ? 'L' : 'M'}${f(cm.p(q)[0])},${f(cm.p(q)[1])}`).join('');
    out.push(`<path d="${d}" fill="none" stroke="${r.col}" stroke-width="2.6" stroke-opacity="${r.left ? 0.4 : 0.95}"/>`);
    if (r.shared) out.push(`<path d="${d}" fill="none" stroke="${BONE.upperArm}" stroke-width="3.2" stroke-dasharray="5 5"/>`);
  }
  // the shared ring at a joint: the elbow's, drawn in both its bones' colours
  const [ex, ey] = cm.p(m.elbowR);
  const lx = x0 + 22, ly = TOP + PH - 118;
  out.push(`<polyline points="${lx + 112},${ly + 12} ${f(ex)},${f(ey + 16)}" fill="none" stroke="${MUTE}" stroke-width="1.3"/>`);
  text(lx, ly, 'the elbow ring,', { size: 13.5, fill: '#4a4741' });
  text(lx, ly + 18, 'half upper arm,', { size: 13.5, fill: BONE.upperArm, weight: 600 });
  text(lx, ly + 36, 'half forearm', { size: 13.5, fill: BONE.forearm, weight: 600 });
  // the key
  const keys = [['head', 'head'], ['torso', 'trunk'], ['upperArm', 'upper arm'], ['forearm', 'forearm'], ['thigh', 'thigh'], ['shin', 'shin']];
  keys.forEach(([b, l], k) => { const x = x0 + 20 + (k % 3) * 118, y = TOP + 30 + Math.floor(k / 3) * 22; out.push(`<rect x="${x}" y="${y - 10}" width="14" height="4" fill="${BONE[b]}"/>`); text(x + 20, y - 3, l, { size: 13, fill: '#4a4741' }); });
  caption(3, 'The body rides its bones', ['The skin is rings, each bound to a bone', 'by name; at a joint a ring is shared by', 'weight, so it bends instead of creasing.', 'Nothing is bound by guesswork.']);
}

// 5 · one stick, every body
{
  const x0 = panel(4);
  const casts = [['canonical', 'adult'], ['brute', 'brute'], ['chibi', 'chibi']];
  const s = 300, fy = TOP + PH - 60;
  casts.forEach(([name, label], i) => {
    const base = K.castArmature(K.CAST_PRESETS[name].dials);
    const m = V.articulate(P.resolvePose(SPEC, base), base);
    const cx = x0 + 88 + i * 118;
    const cm = cam(50, s, cx, fy, 14);
    stick(m, cm, { width: 3.5, jointScale: 0.45 });
    text(cx, fy + 32, label, { size: 14, fill: '#4a4741', anchor: 'middle' });
  });
  const outs = ['the World page in a browser', 'a GLB with its skeleton', 'Blender · Godot · Unity · Unreal'];
  text(x0 + 20, TOP + 36, 'the same pose on each, and out to', { size: 14, fill: '#4a4741' });
  outs.forEach((l, k) => text(x0 + 30, TOP + 60 + k * 21, '→ ' + l, { size: 14, fill: INK, weight: 500 }));
  caption(4, 'One stick, every body', ['Proportions are a dial on the same joints,', 'so every move plays on every body, and', 'the skeleton travels with the model to', 'your engine and 3D tools.']);
}

const head = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${BG}"/>`;
writeFileSync(OUT, head + out.join('\n') + '</svg>');
// drawn at twice the size, then written as the README's JPEG
const { chromium } = createRequire(path.join(control, 'package.json'))('playwright');
const browser = await chromium.launch({ ...(process.env.MOJULO_CHROMIUM ? { executablePath: process.env.MOJULO_CHROMIUM } : {}) });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
await page.goto(pathToFileURL(OUT).href);
const jpg = path.join(work, 'stick-rig.jpg');
await page.screenshot({ path: jpg, type: 'jpeg', quality: 88 });
await browser.close();
console.log(jpg);
