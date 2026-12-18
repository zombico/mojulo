import { plan2D } from './studio.js';

const escape = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const list = (rows, draw) => rows.map(draw).join('');
export function book2D(recipe) {
  const plan = plan2D(recipe),
    { order, bible } = recipe,
    h = escape;
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${h(order.title)} · Production bible</title>
<style>
*{box-sizing:border-box}body{background:#f7f1df;color:#242338;font:16px/1.5 system-ui;margin:0}main{max-width:1040px;margin:auto;padding:4vw}header{background:#22213b;color:#fff6dc;padding:4%;border-radius:12px}h1,h2{font:normal clamp(27px,4vw,46px)/1.1 Georgia;margin:16px 0}h2{font-size:32px;margin-top:36px}small,summary{font:bold 13px/1.6 monospace;letter-spacing:1px}header small,strong{color:#ffbb7f}section{padding:15px 0;border-bottom:1px solid #beaf97}summary{cursor:pointer}article{background:#fffaf0;padding:16px;margin:10px 0;border-left:4px solid #597765}article.generate,article.render{border-color:#bc4433}article.review{border-color:#c58920}code{overflow-wrap:anywhere}p{margin:8px 0}figure{margin:12px 0}img{width:100%;border-radius:8px}details{margin:10px 0}b{color:#923a29}
</style><main><header><small>MOJULO / 2D &nbsp; • &nbsp; PRODUCTION BIBLE</small>
<h1>${h(order.title)}</h1>${h([order.from, order.for, order.deliver, order.fps + ' fps'].filter(Boolean).join(' · '))}
<p>${list(Object.entries(plan.counts), ([action, count]) => `<strong>${count}</strong> ${action} &nbsp; `)}</p></header>
<!-- stills -->
<h2>01 / Direction</h2><p>${h(bible.finish)}</p>
${plan.direction ? `<article><b>${h([plan.direction.drawing, plan.direction.paint, plan.direction.timing].join(' / '))}</b><p>${h(plan.direction.paintNotes)}</p></article>` : ''}
${list(
  Object.entries(bible.cast),
  ([name, c]) => `<section><b>${h(name)} · ${h(c.revision)}</b><p>${h(c.identity)}</p>
<details><summary>Model sheet and registration</summary>${list(c.parts ?? [], (p) => `<p><b>${h(p.part)}</b> &nbsp; ${h(p.design)}. ${h(p.rule)}</p>`)}
${list(Object.entries(c.views??{}), ([k, v]) => `<p><b>${h(k)}</b> &nbsp; ${h(v.brief)}</p>`)}</details></section>`,
)}
${list(bible.motion ?? [], (m) => `<p>${h(m)}</p>`)}
<h2>02 / Exposure sheets</h2>
${list(plan.events, (e, i) => {
  const src = order.events[i];
  return `<section><small>${h(e.id)} / ${src.frames} frames / ${h(src.camera)} / ${h(src.place)}${e.look ? ' · '+h(e.look) : ''}</small>
<p>${h(src.notes)}</p>${list(src.lines ?? [], (l) => `<p><code>[${h(l.start)}, ${h(l.end)})</code> &nbsp; ${h(l.text)}</p>`)}
<b>${e.assetsReady ? 'Inventory covered' : 'Waiting for ' + h(e.waiting.join(', '))}</b>
${e.shots ? list(e.shots, (s) => `<p><code>[${s.start}, ${s.end})</code> &nbsp; <b>${h(s.camera)}</b>${s.rigRegister?' · rig '+h(s.rigRegister):''} · ${h(s.place ?? 'No plate')} · ${h(s.light?.mode ?? 'Unlit cel')}${s.look ? ' · '+h(s.look) : ''}</p>`) : ''}
${list(e.rigs??[], r=>`<p><code>[${r.start}, ${r.end})</code> ${h(r.who)} · ${h(r.clip)} · ${h(r.register??e.rigRegister??r.native??'cel')} · ${h(r.ref)}</p>`)}
<details><summary>${e.exposures.length} holds</summary>${list(e.exposures, (x) => `<p><code>[${x.start}, ${x.end}) &nbsp; ${h(x.layers.join(' + '))}</code></p>`)}</details></section>`;
})}
<h2>03 / Asset desk</h2>
${list(
  plan.commissions,
  (sheet) => `<article class="generate"><small>COMMISSION / ${h(sheet.key)}</small>
<p><b>${sheet.waitingFor ? 'Wait for ' + h(sheet.waitingFor) : sheet.reference ? 'Reference ' + h(sheet.reference) : 'New drawing'}</b></p>
<p>${h(sheet.brief)}</p><ol>${list(sheet.items, (item) => `<li>${h(item.instruction)}</li>`)}</ol></article>`,
)}<p>Coverage uses declared approvals. Check the files, registration and playback before delivery.</p>
${list(['generate', 'render', 'review', 'reuse'], (action) =>
  list(
    plan.assets.filter((a) => a.action === action),
    (
      a,
    ) => `<article class="${action}"><small>${action.toUpperCase()} / ${h(a.events.join(' + '))}</small><p><code>${h(a.key)}</code> &nbsp; ${h(a.ref)}</p>${a.dependency ? 'Register to ' + h(a.dependency) : ''}
<details ${action === 'reuse' ? '' : 'open'}><summary>Brief</summary>${h(a.brief)}</details></article>`,
  ),
)}
</main></html>`;
}
