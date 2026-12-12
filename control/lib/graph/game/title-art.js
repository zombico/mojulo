// A transparent mark occupies the card's existing title box. Only its pixels
// receive the highlight. The native heading remains in the accessibility tree.
export const TITLE_ART_CSS = `
#stage .st-title[data-painted] > span {visibility:hidden}
#stage .st-title[data-painted=front] {z-index:3}
#stage .st-title[data-painted=behind-subject] {z-index:1}
#stage .st-mark {position:absolute;inset:0;pointer-events:none}
#stage .st-mark img {display:block;width:100%;height:100%;object-fit:contain}
#stage .st-mark[data-effect=glow] {filter:drop-shadow(0 0 .45rem var(--accent))}
@media (prefers-reduced-motion:no-preference) {
  #stage .st-mark[data-enter=fade] {animation:st-fade .45s ease both}
  #stage .st-mark[data-enter=impact] {animation:st-impact .52s cubic-bezier(.2,.8,.2,1) both}
  #stage .st-mark[data-effect=sheen]::after {content:"";position:absolute;inset:0;mask:var(--mark) center/contain no-repeat;background:linear-gradient(112deg,transparent 40%,#ffffffb3 50%,transparent 60%) 100% 0/300% 100%;animation:st-polish 1.25s .55s both}
}
@keyframes st-impact {from{opacity:0;transform:scale(1.28)}70%{transform:scale(.97)}to{opacity:1;transform:none}}
@keyframes st-polish {from{background-position:100% 0}to{background-position:0 0}}
`;

// Inlined in a staged game only when it has titles. A newly selected language
// immediately gets its own text, even while its image decodes.
export function installTitleArt(cfg, mana) {
  const S = cfg.stage, art = S.titleArt;
  const title = document.querySelector('#stage .st-title'), text = title.firstElementChild;
  const mini = document.querySelector('#stage .st-mini');
  const tables = cfg.mana?.spec.languages || {};
  let active, words, name, pending;
  function select(code) {
    if (active === code) return;
    active = code;
    const base = code.split('-')[0];
    words = { ...tables[base], ...tables[code] };
    name = words.gameTitle || S.title;
    document.title = name;
    title.lang = mini.lang = code;
    text.dir = mini.dir = 'auto';
    mini.textContent = text.textContent = name;
    // The stage also fits on show and resize. Refit in place when the
    // language changes while the stage is already visible.
    if (title.clientWidth && title.clientHeight) {
      text.style.fontSize = '100px';
      const scale = Math.min(title.clientWidth / (text.scrollWidth || 1), title.clientHeight / (text.scrollHeight || 1));
      text.style.fontSize = Math.max(1, Math.floor(100 * scale)) + 'px';
    }
    title.removeAttribute('data-painted');
    title.querySelector('.st-mark')?.remove();
    pending = null;
    // Never use an unrelated language's logo. A regional title with
    // different wording also needs its own image.
    const src = art.locales[code] || (name === (tables[base]?.gameTitle || S.title) && art.locales[base]);
    if (!src) return;
    const img = pending = new Image();
    img.alt = '';
    img.onload = () => {
      if (pending !== img) return;
      const mark = document.createElement('div');
      mark.className = 'st-mark';
      mark.dataset.enter = art.entrance || 'fade';
      mark.dataset.effect = art.effect || 'none';
      mark.style.setProperty('--mark', 'url(' + JSON.stringify(src) + ')');
      mark.appendChild(img);
      title.dataset.painted = art.depth || (S.behind ? 'behind-subject' : 'front');
      title.appendChild(mark);
    };
    img.src = src;
  }
  if (!mana || !cfg.mana) { select('en'); return; }

  // The shell's sound adapter also decorates this host. Keep its handlers,
  // and use the runtime's resolved locale (including restored preferences).
  const run = mana.runtime, mount = mana.mount;
  let view;
  mana.mount = (el, rt, options) => {
    mana.mount = mount;
    view = mount(el, rt, options);
    return view;
  };
  mana.runtime = (spec, host) => {
    mana.runtime = run;
    const rt = run(spec, { ...host,
      read(path) {
        const value = host.read(path);
        if (path === 'ui.title') return name || value;
        if (path === 'ui.press') return words?.titlePress || value;
        if (path === 'ui.menu' && Array.isArray(value)) return value.map((row) => {
          const key = 'title' + row.label.split(' ').map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('');
          return words?.[key] ? { ...row, label: words[key] } : row;
        });
        return value;
      },
      act(e, from) {
        if (e.emit === 'language') select(e.to);
        host.act(e, from);
      },
    });
    select(rt.state().language);
    const language = rt.language;
    rt.language = (code) => {
      language(code);
      select(rt.state().language);
      rt.tick();
      view?.paint();
    };
    return rt;
  };
}
