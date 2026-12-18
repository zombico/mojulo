// Bounded, read-only rehearsal. Never serialize raw game manifests or user text into script.
import { schoolPoses } from './temple-room.js';
import { graduate, runTemple, rehearseWeapon, templeRecipe } from './temple.js';
import { surfaces } from '../versus/strike-surface.js';
import { swordString } from '../versus/rail-swings.js';
import { resolveSwings } from '../versus/hit.js';
import { world } from '../versus/crossing.js';

const rails = ['fable-of-artesia', 'ebon-spirits', 'fallen-angel'];
const limbs = [
  'headTop headBase neckHub navel pelvisHub',
  'neckHub shoulderL elbowL wristL fistL',
  'neckHub shoulderR elbowR wristR fistR',
  'pelvisHub hipL kneeL ankleL toeL',
  'pelvisHub hipR kneeR ankleR toeR',
].map((s) => s.split(' '));
function outline(f) {
  if (!f.strike) return [];
  const { point, direction, kind } = f.strike;
  const o = f.p.fistR,
    d = f.tip.map((x, i) => x - o[i]),
    len = Math.hypot(...d);
  const at = (t, w) => o.map((v, i) => v + (t * d[i]) / len + w * direction[i]);
  if (kind === 'hammer face')
    return [
      [at(len - 68, -165), at(len - 68, 165), 26],
      [at(len - 145, 165), at(len + 9, 165), 6],
    ];
  if (kind === 'axe bit')
    return [
      [at(len - 68, 0), point, 17],
      [at(len - 180, 145), point, 9],
      [point, at(len + 45, 145), 9],
    ];
  if (kind === 'spear point')
    return [
      [at(len - 215, -40), point, 6],
      [at(len - 215, 40), point, 6],
    ];
  return [
    [at(90, -100), at(90, 100), 6],
    [at(100, 29), at(len * 0.8, 21), 4],
    [at(len * 0.8, 21), f.tip, 4],
  ];
}
function figure(f) {
  const p = f.p;
  return {
    outline: outline(f),
    bones: limbs.map((keys) => keys.map((k) => p[k])),
    shaft: f.tip ? [f.butt ?? f.pommel ?? p.fistR, f.tip] : null,
    mark: f.strike?.eligible ? f.strike.point : null,
  };
}
export function templeStudy(options = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw Error('Expected Temple options');
  const { weapon, rail, ...settings } = options;
  if (rail !== undefined) {
    if (!rails.includes(rail) || weapon !== undefined || Object.keys(settings).length)
      throw Error('Use one supported rail alone');
    const d = swordString(rail, { weighted: true });
    const poses = Array.from({ length: d.frames * 2 + 1 }, (_, i) => d.pose(i / 2));
    const target = world(poses[0], [0, 2030, 0], Math.PI);
    const events = resolveSwings(poses, target).map((e) => ({ ...e, frame: e.frame / 2 }));
    return {
      title: rail,
      report: { rail, frames: d.frames, hz: 60, events, stationaryTargetMm: 2030 },
      hz: 120,
      rows: poses.map((f, i) => ({
        actors: [figure(f), figure(target)],
        label: f.phase,
        hit: events.find((e) => e.frame === i / 2)?.point,
      })),
    };
  }
  const r = templeRecipe(settings);
  if (weapon !== undefined) {
    if (
      !Object.hasOwn(surfaces, weapon) ||
      typeof weapon !== 'string' ||
      Object.keys(settings).some((k) => !['student', 'rank'].includes(k))
    )
      throw Error('Use a supported weapon with optional student and rank');
    const clip = rehearseWeapon(r, schoolPoses(), weapon, { surface: true });
    const active = clip.frames.filter((f) => f.strike.active);
    const rows = clip.frames.map((_, i) => {
      const f = clip.frames[clip.indexAt((i / 156) * clip.spec.seconds)];
      return {
        actors: [figure(f)],
        label: f.strike.active ? 'Strike · ' + f.strike.degrees.toFixed(1) + '°' : clip.spec.form,
      };
    });
    return {
      title: weapon,
      report: {
        weapon,
        student: r.student,
        rank: r.rank,
        surface: active[0].strike.kind,
        eligible: active.filter((f) => f.strike.eligible).length,
        active: active.length,
        seconds: clip.spec.seconds,
      },
      hz: 156 / clip.spec.seconds,
      rows,
    };
  }
  const trial = runTemple(r, schoolPoses());
  const rows = trial.plan.flatMap((beat, i) =>
    beat.states.map((state, j) => ({
      actors: state.map(figure),
      label: i + 1 + ' / ' + beat.move,
      hit: j === beat.event?.u ? beat.event.point : null,
      fx: state.fx?.center,
    })),
  );
  const report = graduate(trial);
  return { title: report.chief + ' · ' + r.discipline, report, hz: 30 * r.tempo, rows };
}

// Orthographic inspection with a common floor and rotatable view.
function player({ rows, title, hz }) {
  const $ = (id) => document.getElementById(id),
    canvas = $('stage'),
    g = canvas.getContext('2d'),
    slider = $('time');
  $('title').textContent = title;
  slider.max = rows.length - 1;
  let theta = 0.36,
    clock = 0,
    run = true,
    last = 0,
    drag = null;
  const points = rows.flatMap((row) =>
    row.actors.flatMap((f) => [...f.bones.flat(), ...(f.shaft || []), ...f.outline.flatMap(([a, b]) => [a, b])]),
  );
  const mid = [0, 1, 2].map((i) => {
    let a = 0,
      b = 0;
    for (const p of points) {
      a = Math.min(a, p[i]);
      b = Math.max(b, p[i]);
    }
    return (a + b) / 2;
  });
  const scale = Math.min(
    500 / (2 * mid[2]),
    490 / Math.max(...points.map((p) => Math.hypot(p[0] - mid[0], p[1] - mid[1]))),
  );
  function xy([x, y, z]) {
    x -= mid[0];
    y -= mid[1];
    return [
      600 + scale * (y * Math.cos(theta) - x * Math.sin(theta)),
      335 - scale * (z - mid[2] - 0.13 * (x * Math.cos(theta) + y * Math.sin(theta))),
    ];
  }
  function line(a, b, c, w) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(...xy(a));
    g.lineTo(...xy(b));
    g.stroke();
  }
  function dot(p, c, r) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(...xy(p), r, 0, 7);
    g.fill();
  }
  function draw() {
    const i = Math.floor(clock),
      row = rows[i];
    g.fillStyle = '#0a151e';
    g.fillRect(0, 0, 1200, 680);
    g.lineCap = 'round';
    for (let k = -4000; k <= 4000; k += 400) {
      line([k, -4000, 0], [k, 4000, 0], '#1c3342', 1);
      line([-4000, k, 0], [4000, k, 0], '#1c3342', 1);
    }
    row.actors.forEach((f, j) => {
      const color = j ? '#ff9461' : '#50ddcd';
      for (const [n, path] of f.bones.entries())
        for (let k = n ? 1 : 2; k < path.length; k++) {
          line(path[k - 1], path[k], color, n ? 13 : 25);
          dot(path[k], '#e0edf7', 6);
        }
      const [top, base] = f.bones[0];
      dot(
        top.map((x, k) => (x + base[k]) / 2),
        color,
        Math.max(15, scale * 106),
      );
      if (f.shaft) line(...f.shaft, '#f5e8bf', 6);
      for (const [a, b, w] of f.outline) line(a, b, '#ffc361', w);
      if (f.mark) dot(f.mark, '#ffb832', 10);
    });
    if (row.fx) dot(row.fx, '#c5adff', 13);
    for (let k = 0; k <= Math.min(6, i); k++) if (rows[i - k].hit) dot(rows[i - k].hit, '#ffcf55', 14 - k);
    slider.value = i;
    $('beat').textContent = row.label + '  ·  ' + (i / hz).toFixed(2) + ' s';
  }
  function toggle() {
    run = !run;
    $('play').textContent = run ? 'Pause' : 'Play';
  }
  $('play').onclick = toggle;
  slider.oninput = () => {
    if (run) toggle();
    clock = +slider.value;
    draw();
  };
  canvas.onpointerdown = (e) => {
    drag = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (drag !== null) {
      theta += 0.009 * (e.clientX - drag);
      drag = e.clientX;
      draw();
    }
  };
  canvas.onlostpointercapture = () => (drag = null);
  function tick(t) {
    if (run) {
      clock = (clock + (Math.min(80, t - last) * hz * Number($('rate').value)) / 1000) % rows.length;
      draw();
    }
    last = t;
    requestAnimationFrame(tick);
  }
  draw();
  requestAnimationFrame(tick);
}
export function templePage({ rows, title, hz }) {
  const json = JSON.stringify({ rows, title, hz }, (k, v) =>
    typeof v === 'number' ? Math.round(v * 1000) / 1000 : v,
  ).replaceAll('<', '\\u003c');
  return `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Temple rehearsal</title>
<style>body{background:#071018;color:#e6f2f5;margin:auto;max-width:1150px;font:16px system-ui}header,nav{padding:16px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}b{color:#64decf;text-transform:uppercase;letter-spacing:2px}canvas{width:100%;touch-action:none;cursor:grab}input{flex:1;accent-color:#64decf}button,select{font:inherit;color:inherit;background:#163040;border:0;padding:8px 14px;border-radius:6px}span{margin-left:auto}</style>
<header><b>Temple</b><strong id=title></strong><span id=beat></span></header><canvas id=stage width=1200 height=680></canvas>
<nav><button id=play>Pause</button><input id=time type=range min=0 aria-label="Frame"><select id=rate aria-label="Speed"><option value=1>1×</option><option value=.5>½×</option><option value=.25>¼×</option></select>Drag to orbit</nav><script>(${player.toString()})(${json})</script>`;
}
