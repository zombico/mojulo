// Study 4: a bay horse at the mission wall, last light. Painted from memory with the loaded
// brush (brush.mjs): no asset, no reference picture, no mesh. The mission study's horse is a mesh
// and reads as a toy at any size; this asks what the same subject is when it is simply painted.
// From control:
//   node scripts/from-memory/horse.mjs <out-dir> [stage] [seed] [--reveal] [--map]
// Each stage prints its readings (readings.mjs). `--map` prints the sheet as letters; `--reveal`
// writes the PNGs. The marks below were written, read as text and revised before any was seen.
import { mkdirSync, writeFileSync } from 'node:fs';
import { encodePng } from '../../lib/graph/landscape/surface-textures.js';
import { streamOf } from '../../lib/graph/city/plan/dice.js';
import { canvas } from './brush.mjs';
import { readings, owned } from './readings.mjs';

const [dir = 'horse-out', limit = '99', seedArg = '61', ...flags] = process.argv.slice(2);
const seed = Number(seedArg), scale = 2, sheet = canvas(960, 800, '7d5a44', seed, scale), { count } = sheet, layer = owned(sheet, scale), { stroke } = layer;
const rnd = streamOf(seed, 'hand'), r = (a, b) => a + (b - a) * rnd(), pick = a => a[Math.floor(rnd() * a.length)];
const mark = (c, b, ...p) => stroke(c, b, .94, p, .78);
const sweep = (c, b, ...p) => stroke(c, b, .69, p, .15);
const leaf = (c, b, ...p) => stroke(c, b, .9, p, .08);
function flicks(colors, n, x, y, sx, sy, dx, dy, width, alpha = .6) {
  const palette = colors.split(' ');
  for (let i = 0; i < n; i++) {
    const a = x + r(-sx, sx), b = y + r(-sy, sy), f = r(.4, 1.35), u = dx * f + r(-.18, .18) * Math.abs(dy), v = dy * f + r(-.18, .18) * Math.abs(dx);
    stroke(pick(palette), width * r(.35, 1.4), alpha, [a, b, a + .54 * u + .06 * v, b + .5 * v - .06 * u, a + u, b + v], .03);
  }
}
// Where each thing was meant to be: [x, y, half-width].
const AREAS = { eye: [538, 262, 14], brow: [530, 228, 16], blaze: [640, 318, 14], bridge: [690, 372, 14], cheek: [500, 350, 40], muzzle: [748, 462, 22], nostril: [757, 437, 9],
  jaw: [610, 468, 18], ear: [470, 110, 14], mane: [300, 400, 26], neck: [300, 560, 50], throat: [430, 520, 30], wall: [90, 140, 60], sky: [820, 150, 60], mesa: [860, 545, 30], ground: [820, 720, 50] };
// The outline the head and neck were meant to fill.
const OUTLINE = [[130, 790], [300, 470], [440, 235], [500, 175], [560, 205], [765, 415], [775, 470], [740, 510], [690, 498], [560, 452], [492, 472], [470, 790]];
function stage(index, name) {
  const read = readings(sheet, scale), stats = Object.fromEntries(Object.entries(AREAS).map(([label, at]) => [label, read.sample(at)]));
  const stands = { 'head on sky': read.stands(AREAS.cheek, AREAS.sky), 'neck on wall': read.stands(AREAS.neck, AREAS.wall), 'blaze on bridge': read.stands(AREAS.blaze, AREAS.cheek), 'eye in head': read.stands(AREAS.eye, AREAS.cheek), 'mane on neck': read.stands(AREAS.mane, AREAS.neck) };
  const whole = read.shapes(OUTLINE, layer, 'horse');
  const report = { index, name, seed, marks: count(), stats, stands, whole };
  console.log(JSON.stringify({ index, name, marks: count(), stands }));
  console.log(`   the horse fills ${Math.round(whole.covered * 100)}% of its outline in ${whole.pieces} piece${whole.pieces === 1 ? '' : 's'}` + (whole.breaks.length ? '' : ', unbroken'));
  for (const b of whole.breaks) console.log(`   break   like the ${b.like} at ${b.at.join(',')}  ${b.wide} wide ${b.tall} tall  ${b.open ? 'open to the edge' : 'closed in'}`);
  for (const [label, s] of Object.entries(stats)) console.log(`   ${label.padEnd(8)} mean ${String(s.mean).padStart(5)}  ${String(s.low).padStart(5)}..${String(s.high).padEnd(5)}  edge ${String(s.edge).padStart(4)}  warm ${s.warm}`);
  if (flags.includes('--map')) console.log(read.map());
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/${index}-${name}.json`, JSON.stringify(report, null, 2));
  if (flags.includes('--reveal')) writeFileSync(`${dir}/${index}-${name}.png`, encodePng(Buffer.from(sheet.rgb), sheet.w, sheet.h));
  if (index >= Number(limit)) process.exit(0);
}

layer.as('sky');
// The evening behind: a cooling sky going to peach at the horizon, a far mesa, warm ground.
mark('7d92b0', 330, 480, 90, 1010, 110);
sweep('8ea0ba', 210, 1010, 60, 520, 70);
mark('a9adb8', 200, 500, 300, 1010, 310);
sweep('e2bfa4', 150, 520, 440, 1010, 450);
sweep('f6d3a0', 70, 560, 505, 1010, 500);
layer.as('mesa');
mark('6e5169', 60, 600, 548, 760, 536, 1010, 552);
sweep('8b6278', 22, 640, 522, 800, 515, 980, 528);
layer.as('ground');
mark('9c6a45', 240, 420, 700, 1010, 700);
sweep('b8834f', 80, 560, 610, 1010, 606);
flicks('8a5a3c b07c4c 6f4a36 c08f58', 40, 760, 700, 220, 80, 60, 6, 16, .35);
layer.as('wall');
// The wall on the left, still in the sun, its foot in the horse's shade.
mark('c08a55', 300, 120, -60, 130, 860);
mark('cf9b62', 190, 330, -60, 345, 860);
sweep('e0b176', 110, 90, -40, 110, 520);
sweep('ebc48a', 46, 395, -30, 405, 600);
sweep('7a513c', 120, 60, 640, 420, 760);
flicks('b9824f d8a468 a8744a e6bd84', 60, 200, 300, 200, 300, 4, 90, 16, .2);
layer.as('horse');
// The horse in four masses: neck, cheek, the long wedge of the face, the muzzle.
mark('4f2a1b', 250, 70, 860, 215, 590, 350, 370, 455, 235);
mark('472619', 210, 290, 860, 390, 580, 450, 410);
mark('3a2018', 130, 330, 860, 395, 640, 455, 470);
mark('643520', 200, 480, 215, 500, 330, 515, 415);
mark('6f3d22', 150, 495, 200, 620, 320, 745, 445);
mark('4c3530', 92, 715, 415, 762, 468);
mark('663823', 64, 545, 405, 640, 440, 715, 470);
mark('5a3120', 70, 520, 425, 625, 472, 718, 506);
leaf('43261b', 40, 456, 190, 448, 78);
leaf('54301f', 40, 490, 185, 502, 70);
stage(1, 'masses');
// The head turned into planes. Light comes low from the right: the front of the face and the
// top of the cheek take it, the hollow behind the jaw and the underside of the neck lose it.
mark('8a4a26', 96, 505, 235, 560, 300, 640, 365);
sweep('a55f2e', 60, 540, 215, 640, 305, 725, 392);
sweep('c27a3a', 30, 552, 205, 655, 300, 742, 396);
mark('7a4022', 120, 470, 290, 495, 360, 540, 410);
sweep('9a5528', 70, 500, 300, 535, 355, 575, 395);
sweep('2f1b16', 60, 438, 300, 452, 390, 490, 450);
sweep('3a2118', 22, 500, 446, 580, 470, 660, 492);
mark('2c1a15', 90, 380, 520, 420, 640, 440, 800);
sweep('7a4424', 110, 230, 600, 330, 440, 420, 300);
sweep('965428', 54, 250, 640, 345, 470, 430, 320);
// The white blaze runs down the front of the face and widens over the nose.
sweep('e8dcc8', 26, 548, 190, 650, 290, 730, 380);
mark('f1e6d2', 20, 600, 245, 690, 335, 742, 392);
sweep('b9a58e', 12, 560, 222, 650, 310, 722, 396);
// Muzzle: soft dark skin, a nostril like a comma, the line of the mouth.
mark('3d302e', 70, 728, 418, 768, 458, 760, 492);
sweep('5d4d49', 34, 742, 408, 782, 446, 778, 480);
sweep('e9d9c2', 16, 735, 398, 768, 426);
mark('120f10', 13, 748, 430, 760, 436, 766, 446);
sweep('0f0d0e', 7, 762, 446, 754, 450, 746, 444);
sweep('1b1514', 7, 700, 494, 740, 490, 772, 480);
mark('3a2a26', 44, 690, 500, 730, 514, 752, 502);
// Eye: a dark almond set high and well back, its lid catching the light.
mark('5a3018', 46, 505, 262, 540, 248, 572, 262);
sweep('b06a32', 22, 508, 240, 540, 228, 574, 244);
mark('160f0e', 17, 520, 264, 538, 256, 556, 264);
mark('0e0b0b', 13, 530, 262, 546, 266);
sweep('8a5a34', 6, 518, 272, 540, 276, 560, 268);
mark('fff1d0', 4.5, 541, 258, 545, 258);
// Ears, each a dark cup with a lit rim.
leaf('20140f', 18, 458, 178, 451, 96);
sweep('b0683a', 7, 470, 180, 458, 84);
leaf('2a1912', 18, 492, 176, 501, 88);
sweep('c98447', 7, 505, 172, 508, 80);
stage(2, 'drawing');
// The coat: black mane falling from the crest, a forelock, broken warm lights where the sun rakes.
flicks('171313 241c1b 0f0d0d 33241f', 110, 395, 265, 46, 46, -10, 74, 9, .66);
flicks('171313 2a2020 100e0e 33241f', 110, 295, 375, 50, 50, -12, 80, 10, .64);
flicks('171313 2a2020 100e0e', 90, 185, 500, 50, 50, -14, 84, 10, .62);
flicks('1a1414 2e2220 0f0d0d', 26, 478, 188, 20, 16, 30, 62, 11, .66);
sweep('3a2a26', 9, 440, 215, 380, 290, 300, 360);
flicks('8a4a26 a55f2e 6f3a20 b9702f', 70, 300, 640, 80, 100, 37, -48, 10, .3);
flicks('c27a3a d89a55 a55f2e', 40, 350, 540, 40, 70, 30, -40, 6, .4);
flicks('a55f2e c27a3a 8a4a26', 46, 520, 335, 36, 30, 30, 26, 10, .4);
flicks('d89a55 e8b06a c27a3a', 30, 620, 318, 60, 44, 40, 38, 7, .55);
flicks('2a1915 3a2118 1f1412', 40, 430, 620, 30, 110, 14, 120, 20, .5);
flicks('f6ead6 e6d8c0 fff4e0', 26, 650, 300, 34, 30, 22, 22, 4, .55);
stage(3, 'coat');
// Last light: a warm rim along the brow, the bridge and the crest, the shade the horse throws on
// the wall, and a few hairs of the chin against the sky.
sweep('f0b062', 6, 500, 196, 548, 186);
sweep('ffd08a', 4, 556, 196, 650, 284, 736, 380);
sweep('e9a45a', 5, 450, 205, 390, 262, 318, 330);
sweep('ffcf8c', 3, 506, 168, 510, 86);
layer.as('shade on the wall');
sweep('6b4636', 150, 150, 560, 60, 760);
sweep('5d3d31', 90, 230, 480, 110, 660);
layer.as('horse');
flicks('1a1414 2a2020', 14, 300, 330, 60, 30, -16, 60, 3, .6);
flicks('4a3a36 2a2222', 9, 722, 516, 16, 5, 4, 16, 2, .6);
mark('0e0b0b', 12, 529, 262, 547, 266);
mark('fff6dc', 5, 541, 258, 546, 258);
sweep('caa27a', 3, 522, 274, 542, 278, 560, 270);
stage(4, 'evening');
