// Embedded verbatim. Keep the player dependency-free and all state local to its host.
export function mountStudy(root, studies) {
  const $ = (q) => root.querySelector(q);
  root.innerHTML = `<style>
 body{margin:0;background:#09121c;color:#edf4fc;font:16px system-ui}main{max-width:1120px;margin:auto;padding:3vw}
 header,nav,footer,section{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
 header{justify-content:space-between}strong{letter-spacing:3px;font-size:12px;color:var(--ink)}
 button,select{font:inherit;color:inherit;background:#172534;border:1px solid #344658;padding:9px 14px;border-radius:9px;cursor:pointer}
 button:hover,button:focus-visible{border-color:var(--ink)}[aria-pressed=true],#play{background:var(--ink);color:#09121c}
 h1{font-size:clamp(26px,4vw,46px);margin:28px 0 10px;letter-spacing:-1px}
 article{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(430px,100%),1fr));gap:12px;margin:16px 0}
 svg{display:block;width:100%;border-radius:16px}
 footer{margin:12px 0}input{flex:1;min-width:120px;accent-color:var(--ink)}
 small{color:#abc0d1;display:block;line-height:1.6;margin-top:18px}p{font-size:19px;margin:12px 0}aside{border-top:1px solid #344658;margin-top:22px}
 </style><header><strong>MOJULO / FIELD STUDIES</strong><select aria-label="Study">${studies.map((s, i) => '<option value="' + i + '">' + s.title + '</option>').join('')}</select></header>
 <h1></h1><section><span></span><button id="a"></button><button id="b"></button><button id="compare">Compare</button><button id="focus">Focus</button></section>
 <button id="film" style="margin-top:14px" hidden>▶ Watch the swing in 3D</button>
 <dialog style="color:white;background:#101e2d;border:none;border-radius:16px;width:min(90vw,840px);box-sizing:border-box">
 <strong>3D DRAMATIZATION · SLOW MOTION</strong>
 <video style="width:100%;margin:14px 0" controls muted playsinline></video>
 <div id="caption"></div><button style="margin-top:14px" id="back">Return to the measurement</button></dialog>
 <article></article><footer><button id="play">Play</button><button id="reset">Replay</button><input aria-label="Progress" type="range" min="0"><output></output></footer>
 <nav><button>01 Setup</button><button>02 Observe</button><button>03 Explain</button><button id="free">Inspect</button></nav><p></p><small></small>
 <aside><p id="question"></p><section id="guess"><button></button><button></button></section><p role="status"></p></aside>`;
  const palettes = [
    ['#7ce5dc', '#ffbd77'],
    ['#ffbf79', '#99caff'],
    ['#c5acff', '#92ebc9'],
    ['#9ad3ff', '#ff94af'],
  ];
  let s, index, i, last, compare, focus, free, playing, raf, ink, accent;
  const range = $('input'),
    buttons = [...root.querySelectorAll('nav button')];
  const fmt = (v, n = 2) => Number(v).toFixed(n);
  function diagram(r, detail) {
    const orbit = s.id === 'orbit',
      math = s.id === 'derivative',
      slit = s.id === 'double-slit';
    const f = r.frames[i],
      muted = '#9bb1c7',
      bg = '#101e2d',
      white = '#eef6ff';
    let body = '',
      used = [];
    function line(x, y, u, v, c = muted, w = 1, d = '') {
      body += `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${d || 'none'}"/>`;
    }
    function dot(x, y, r, c) {
      body += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
    }
    function text(x, y, t, c = white, size = 15, align = 'start') {
      body += `<text x="${x}" y="${y}" fill="${c}" font-size="${size}" text-anchor="${align}">${t}</text>`;
    }
    function path(points, c, w = 2) {
      body += `<polyline points="${points.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`;
    }
    // Reserve subject marks, then try seeded quadrants in priority order.
    function label([x, y], t, c) {
      const w = t.length * 8 + 16;
      for (let j = 0; j < 4; j++) {
        const k = (j + Math.floor(s.direction * 4)) % 4,
          a = x + (k % 2 ? 22 : -w - 22),
          b = y + (k < 2 ? -45 : 20);
        if (
          a < 8 ||
          a + w > 552 ||
          b < 64 ||
          b > 315 ||
          used.some(([l, u, h, v]) => a < h && a + w > l && b < v && b + 25 > u)
        )
          continue;
        used.push([a, b, a + w, b + 25]);
        line(x, y, k % 2 ? a : a + w, b + 12, c);
        body += `<rect x="${a}" y="${b}" width="${w}" height="25" rx="6" fill="${bg}" stroke="${c}"/>`;
        text(a + w / 2, b + 17, t, c, 13, 'middle');
        break;
      }
    }
    text(22, 32, ['LAB', 'MUSEUM', 'STROBE', 'GRAPHIC'][s.style] + '  /  ' + s.parameter.toUpperCase(), muted, 13);
    text(538, 34, r.name, white, 22, 'end');
    line(22, 51, 538, 51, '#334459');
    let metric, readout;
    if (slit) {
      const w = 488 / 61;
      for (let j = 0; j <= 4; j++) {
        const x = 40 + j * 120;
        line(x, 76, x, 322, '#26394a');
        text(x, 342, j / 2 - 1, muted, 13, 'middle');
      }
      f[2].forEach((v, k) => line(40 + k * w, 322, 40 + k * w, 322 - (v * 232) / s.max, k === f[0] ? accent : ink, 6));
      line(33, 323, 527, 323);
      text(22, 77, s.max + ' counts', muted, 13);
      text(536, 76, 'sin θ', white, 13, 'end');
      if (detail) text(280, 77, 'Latest bin highlighted', accent, 13, 'middle');
      metric = 'DETECTIONS';
      readout = detail === 2 ? 'Model Δsin θ  ' + r.spacing : 'Bin count  ' + f[1];
    } else {
      // A locked common projection for comparisons. Inspection fits both endpoints.
      const scale = math ? 27 : orbit ? 126 : 143;
      const [ax, ay] = r.anchor;
      const zoom =
        focus && !compare
          ? Math.min(scale * 2, 405 / (Math.abs(f[0] - ax) || 0.001), 220 / (Math.abs(f[1] - ay) || 0.001))
          : scale;
      const cx = focus && !compare ? (ax + f[0]) / 2 : 0,
        cy = focus && !compare ? (ay + f[1]) / 2 : math ? 4.5 : orbit ? 0 : 0.8;
      // Keep the same horizontal bias for the entire run and its paired view.
      const center = 280 + (s.direction - 0.5) * (focus ? 40 : 110);
      const project = ([x, y]) => [center + (x - cx) * zoom, 203 - (y - cy) * zoom];
      const A = project(r.anchor),
        B = project(f);
      body += '<g clip-path="url(#plot' + index + r.name.replace(/[^0-9]/g, '') + ')">';
      for (let n = -10; n <= 10; n++) {
        if (n && s.style === 1 && !math) continue;
        const [x, y] = project([n, n]);
        line(x, 60, x, 346, n ? '#203244' : '#495e70');
        line(10, y, 550, y, n ? '#203244' : '#495e70');
      }
      if (math) {
        path(r.curve.map(project), ink, 3);
        const slope = (m) => line(...project([-5, ay + (-5 - ax) * m]), ...project([5, ay + (5 - ax) * m]), accent, 2);
        slope(f[2]);
        if (detail === 2 && i !== last)
          line(...project([-5, ay + (-5 - ax) * r.slope]), ...project([5, ay + (5 - ax) * r.slope]), white, 1, '6 5');
        metric = i === last ? 'TANGENT SLOPE' : 'SECANT SLOPE';
        readout = 'h = ' + fmt(f[3]);
      } else {
        if (s.style === 2) for (let j = 0; j < i; j += Math.ceil(last / 28)) dot(...project(r.frames[j]), 3, muted);
        path(r.frames.slice(0, i + 1).map(project), ink, s.style === 3 ? 4 : 2);
        line(...A, ...B, orbit ? muted : white, orbit ? 1 : 3, orbit ? '5 5' : '');
        if (orbit) dot(...A, 22, accent + '26');
        metric = orbit ? 'RELATIVE SPEED' : 'KINETIC ENERGY';
        readout = orbit ? fmt(Math.hypot(f[0], f[1])) + ' AU' : fmt(f[1]) + ' m high';
      }
      dot(...A, orbit ? 12 : 6, accent);
      dot(...B, math ? 5 : 10, ink);
      body += '</g>';
      used = [A, B].map(([x, y]) => [x - 14, y - 14, x + 14, y + 14]);
      if (!focus) used.push([12, 302, 85, 340]);
      if (detail) {
        label(B, math ? (i === last ? 'limit' : 'a + h') : orbit ? 'planet' : 'bob', ink);
        if (Math.hypot(A[0] - B[0], A[1] - B[1]) > 35) label(A, math ? 'a' : orbit ? 'Sun' : 'pivot', accent);
      }
      if (!focus) {
        line(24, 334, 24 + scale * (math ? 1 : 0.25), 334, white, 2);
        text(24, 325, math ? '1' : orbit ? '0.25 AU' : '0.25 m', muted, 12);
      }
    }
    line(22, 357, 538, 357, '#334459');
    text(22, 383, metric, muted, 13);
    text(22, 416, slit ? i + 1 : fmt(f[2]) + (orbit ? ' km/s' : math ? '' : ' J'), ink, 26);
    text(538, 415, readout, white, 18, 'end');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 440" role="img" aria-label="${s.title} ${r.name} ${metric} ${readout}" font-family="DejaVu Sans,sans-serif"><defs><clipPath id="plot${index + r.name.replace(/[^0-9]/g, '')}"><rect x="10" y="60" width="540" height="286"/></clipPath></defs><rect width="560" height="440" fill="${bg}"/>${body}</svg>`;
  }
  const modal = $('dialog'),
    video = $('video');
  $('#film').onclick = () => {
    const run = s.runs[index];
    pause();
    video.src = run.film;
    $('#caption').textContent =
      run.name + ' · Where is the bob moving fastest? Both films fit the rod to the dial, enlarge the bob and slow the descent to five seconds. Compare actual times on the graph.';
    modal.showModal();
    video.play().catch(() => {
      /* Native controls remain available. */
    });
  };
  video.onended = $('#back').onclick = () => modal.close();
  modal.onclose = () => {
    video.pause();
    free = false;
    focus = false;
    seek(s.runs[index].event);
  };
  function draw() {
    const r = s.runs[index],
      step = i === last ? 2 : i >= r.event ? 1 : 0;
    $('#film').hidden = !r.film;
    $('#film').textContent = '▶ Watch the ' + r.name + ' swing in 3D';
    range.value = i;
    $('article').innerHTML = (compare ? s.runs : [r]).map((v) => diagram(v, free ? 2 : step)).join('');
    $('output').textContent =
      s.id === 'double-slit'
        ? i + 1 + ' hits'
        : s.id === 'derivative'
          ? 'h = ' + fmt(r.frames[i][3])
          : fmt(r.frames[i][3]) + (s.id === 'orbit' ? ' days' : ' s');
    $('p').textContent = free ? 'Inspect any frame with the slider.' : (compare ? r.name + ' · ' : '') + s.beats[step];
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', j === (free ? 3 : step)));
    for (const [q, on] of [
      ['#a', index === 0],
      ['#b', index === 1],
      ['#compare', compare],
      ['#focus', focus],
    ])
      $(q).setAttribute('aria-pressed', on);
    $('#focus').disabled = compare || s.id === 'double-slit';
    $('#focus').hidden = s.id === 'double-slit';
    $('small').textContent =
      s.note +
      (s.id === 'derivative' && free && i !== last ? ' • solid secant, dashed tangent' : '') +
      (focus ? ' • adaptive magnification' : '');
  }
  function pause() {
    playing = false;
    cancelAnimationFrame(raf);
    $('#play').textContent = 'Play';
  }
  function seek(n) {
    pause();
    i = n;
    draw();
  }
  function play() {
    if (playing) return pause();
    if (i === last) i = 0;
    playing = true;
    $('#play').textContent = 'Pause';
    const start = performance.now(),
      base = i;
    function tick(now) {
      const stop = !free && base < s.runs[index].event ? s.runs[index].event : last;
      const next = Math.min(stop, base + Math.floor((Math.max(0, now - start) * last) / 10000));
      if (i !== next) {
        i = next;
        draw();
      }
      if (i === stop) pause();
      else raf = requestAnimationFrame(tick);
    }
    draw();
    raf = requestAnimationFrame(tick);
  }
  $('#play').onclick = play;
  $('#reset').onclick = () => {
    seek(0);
    play();
  };
  range.oninput = () => seek(+range.value);
  buttons.forEach(
    (b, j) =>
      (b.onclick = () => {
        free = j === 3;
        seek([0, s.runs[index].event, last, i][j]);
      }),
  );
  $('#compare').onclick = () => {
    compare = !compare;
    focus = false;
    draw();
  };
  $('#focus').onclick = () => {
    focus = !focus;
    draw();
  };
  function load() {
    s = studies[+$('select').value];
    [ink, accent] = palettes[s.style];
    root.style.setProperty('--ink', ink);
    index = 0;
    compare = free = focus = false;
    range.max = last = s.runs[0].frames.length - 1;
    $('h1').textContent = s.title;
    $('span').textContent = s.parameter;
    $('small').textContent = s.note;
    $('#question').textContent = 'Predict · ' + s.question;
    $('[role=status]').textContent = '';
    s.runs.forEach((r, j) => {
      const b = $(j ? '#b' : '#a'),
        guess = $('#guess').children[j];
      b.textContent = guess.textContent = r.name;
      b.onclick = () => {
        pause();
        index = j;
        draw();
      };
      guess.onclick = () => {
        const k =
          s.id === 'derivative'
            ? +(s.runs[1].slope > s.runs[0].slope)
            : s.id === 'double-slit'
              ? +(s.runs[1].spacing < s.runs[0].spacing)
              : +(s.runs[1].event < s.runs[0].event);
        index = k;
        compare = true;
        free = true;
        focus = false;
        seek(s.id === 'derivative' || s.id === 'double-slit' ? last : s.runs[k].event);
        $('[role=status]').textContent =
          (j === k ? 'Correct. ' : 'Check the two readings. ') +
          s.runs[k].name +
          ' is the answer. ' +
          s.runs
            .map(
              (v) =>
                v.name +
                ' → ' +
                (s.id === 'derivative'
                  ? 'slope ' + v.slope
                  : s.id === 'double-slit'
                    ? 'Δsin θ ' + v.spacing
                    : fmt(v.frames[v.event][3]) + (s.id === 'orbit' ? ' days' : ' s')),
            )
            .join('  /  ');
      };
    });
    seek(0);
  }
  $('select').onchange = load;
  load();
}
