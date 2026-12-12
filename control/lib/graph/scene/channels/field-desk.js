import { workSheet } from '../../game/dispatch-art.js';
import { assessPhoto, fieldSession } from '../../gameworld/fieldwork.js';

// The report is another application at the same workstation. The timed temp
// shift starts only when selected, leaving unlimited time to edit a report.
export function fieldDesk(album, assess, pay, art = 'none') {
  const panel = document.createElement('div');
  panel.className = 'moj-field-desk';
  const style = document.createElement('style');
  style.textContent = `
.moj-field-desk {position:fixed;inset:0;display:grid;place-items:center;z-index:48;background:#081e26cc;color:#112f35;font:15px/1.45 system-ui;pointer-events:auto}
.moj-field-desk section{width:min(880px,94vw);max-height:90vh;overflow:auto;background:#f5f4ed;border-radius:12px;box-shadow:0 18px 75px #0006}
.moj-field-desk header,.moj-field-desk footer{display:flex;align-items:center;gap:12px;padding:14px 22px;flex-wrap:wrap;background:#211031;color:#fff8e9}
.moj-field-desk header{border-bottom:4px solid #c6a6ff}
.moj-field-desk header b::before{content:"";display:inline-block;vertical-align:middle;background:${art} 100% 100%/201% 201% no-repeat;width:96px;height:54px;margin-right:12px;border-radius:6px}
.moj-field-desk :focus-visible{outline:3px solid #15867a;outline-offset:2px}
.moj-field-desk header b{letter-spacing:2px;font-size:12px;margin-right:auto}
.moj-field-desk main{padding:20px 24px}
.moj-field-desk h2{margin:3px 0 8px;font:600 25px system-ui}
.moj-field-desk small{color:#35655f;font-weight:700;letter-spacing:1px}
.moj-field-desk [data-count]{float:right;border-radius:4px;background:#e9ddff;color:#402460;font:700 13px system-ui;padding:6px 10px}
.moj-field-desk figure:has([aria-pressed=true]){box-shadow:inset 0 0 0 2px #68448d}
.moj-field-desk [aria-pressed=true]{background:#472b65;color:white}
.moj-field-desk article{display:flex;gap:14px;flex-wrap:wrap;margin:16px 0}
.moj-field-desk figure{flex:1;min-width:185px;margin:0;background:white;border:1px solid #bdd0cb;padding:8px}
.moj-field-desk img{width:100%;max-height:27vh;object-fit:contain;background:#122d32}
.moj-field-desk button,.moj-field-desk select,.moj-field-desk input{font:inherit;padding:8px 12px;border-radius:5px;border:1px solid #85a69d;background:white;color:#133d44}
.moj-field-desk button{cursor:pointer;font-weight:650}
.moj-field-desk button:hover{background:#dbf2dc}
.moj-field-desk button:disabled{opacity:.5;cursor:default}
.moj-field-desk [data-send]{background:#ffc447;border:0;margin-left:auto}
.moj-field-desk [data-note]{width:min(390px,90%);margin:6px}
.moj-field-desk figcaption{display:flex;justify-content:space-between;align-items:center;gap:6px}
`;
  document.head.append(style);
  let shift, uploaded = [], note = '', category = '', view = null;
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#'+c.charCodeAt(0)+';');
  function close() {
    panel.remove(); window.__mojMenuOpen = window.__mojFreeze = false;
  }
  function check() {
    const a = album.data, b = a.active;
    if (!b || a.filed.includes(b.id)) return 'No open report';
    if (a.photos.length !== b.views) return 'Collect the remaining evidence outside';
    if (uploaded.length !== b.views) return 'Attach all requested photographs';
    const previous = [];
    for (const i of uploaded) {
      const p = a.photos[i], error = assess(b,p,previous);
      if (error) return error;
      if (b.key && p.stage !== a.stages[b.key]) return 'The site changed. Take current photos.';
      previous.push(p);
    }
    if (category !== b.category) return 'Choose the correct department';
    if (note.trim().length < 5) return 'Add a short caption';
    return '';
  }
  function update() {
    const issue = check();
    panel.querySelector('[data-send]').disabled = !!issue;
    panel.querySelector('[data-help]').textContent = issue || 'Ready to file';
  }
  function draw() {
    const a = album.data, b = view?.brief || a.active, photos = view?.photos || a.photos;
    const options = ['Construction','Transit','Property'].map(k => '<option '+(k === category ? 'selected' : '')+'>'+k+'</option>').join('');
    panel.innerHTML = '<section><header><b>SYNERGETICS / FIELD OFFICE</b><button data-shift>Temp shift</button><button data-close>Log out</button></header><main>' +
      (b ? (view ? '' : '<span data-count>'+uploaded.length+' / '+b.views+' attached</span>')+'<small>'+esc(b.role.toUpperCase())+' · '+b.pay+' COIN</small><h2>'+esc(b.title)+'</h2>'+esc(b.goal) +
        '<article>'+photos.map((p,i) => '<figure><img alt="Field photograph '+(i+1)+'" src="'+esc(p.image)+'"><figcaption>'+Math.round(p.range)+' m · '+Math.round(p.angle*180/Math.PI)+'°'+
          (view ? '' : '<button aria-pressed="'+uploaded.includes(i)+'" data-upload="'+i+'">'+(uploaded.includes(i) ? 'Attached '+(uploaded.indexOf(i)+1)+' · remove' : 'Upload photo')+'</button>')+'</figcaption></figure>').join('')+'</article>' +
        (view ? '<p><b>Filed · '+esc(b.category)+'</b> &nbsp; '+esc(view.note)+'</p><button data-back>Inbox</button>' :
          '<select aria-label="Department"><option value="">Department</option>'+options+'</select><input data-note aria-label="Caption" maxlength="140" placeholder="Caption or inspection note" value="'+esc(note)+'">') :
        '<h2>Field reports</h2>Choose an assignment on your phone outside, then bring the photos here.') +
      '<p>Filed reports · '+a.filed.length+'</p>'+(a.reports || []).map((r,i) => '<button data-file="'+i+'">'+esc(r.brief.title)+'</button>').join(' ') +
      '</main>'+(b && !view ? '<footer><span data-help></span><button data-send>'+esc(b.action)+'</button></footer>' : '')+'</section>';
    if (b && !view) update();
  }
  panel.oninput = e => {
    if (e.target.matches('select')) category = e.target.value;
    if (e.target.hasAttribute('data-note')) note = e.target.value;
    update();
  };
  panel.onclick = e => {
    const d = e.target.dataset, a = album.data;
    if ('close' in d) return close();
    if ('shift' in d) { close(); shift(); return; }
    if ('file' in d) view = a.reports[Number(d.file)];
    else if ('back' in d) view = null;
    else if ('upload' in d) {
      const i = Number(d.upload);
      uploaded = uploaded.includes(i) ? uploaded.filter(x => x !== i) : [...uploaded,i];
    } else if ('send' in d && !view && !check()) {
      const b = a.active;
      view = { brief:b, photos:uploaded.map(i => a.photos[i]), note:note.trim() };
      (a.reports ||= []).push(view);
      a.filed.push(b.id);
      if (b.key) a.stages[b.key] = Math.min(3, a.stages[b.key]+1);
      a.active = null; a.photos = [];
      album.save(); if (b.pay) pay(b.pay);
    } else return;
    draw();
  };
  window.addEventListener('keydown', e => {
    if (!panel.isConnected) return;
    e.stopImmediatePropagation();
    if (e.code === 'Escape') { e.preventDefault(); close(); }
  },true);
  return function open(startShift) {
    shift = startShift; uploaded = []; category = note = ''; view = null;
    window.__mojMenuOpen = window.__mojFreeze = true;
    document.exitPointerLock?.();
    document.body.append(panel);
    const load = () => {
      if (!panel.isConnected) return;
      if (album.ready) draw(); else setTimeout(load,100);
    };
    panel.innerHTML = '<section><header>Opening field reports… <button data-close>Log out</button></header></section>';
    load();
  };
}

export function fieldDeskScript() {
  return `window.__mojFieldDesk = (${fieldDesk.toString()})((${fieldSession.toString()})(), ${assessPhoto.toString()}, function(n) {
    const v = __busState.vars;
    v['held:bag:coin'] = (Number(v['held:bag:coin']) || 0) + n;
    __inputQueue.push({ type:'in:bag:coin:' + n });
  }, ${JSON.stringify(workSheet(true))});`;
}
