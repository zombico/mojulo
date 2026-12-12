// Recipes name stash items. The runtime receives only the exported URLs.
// A shared image is language-neutral. Localized variants never borrow an
// unrelated language's lettering.
export function readArtwork(art, where = 'ui.art') {
  const object = v => v && typeof v === 'object' && !Array.isArray(v);
  const picture = v => object(v) && typeof v.stash === 'string' && v.stash && Number.isInteger(v.item) && Object.keys(v).length === 2;
  if (!object(art)) return [where + ' takes a table of named pictures'];
  const errors = [];
  for (const [key, entry] of Object.entries(art)) {
    const at = where + '.' + key;
    if (!/^(loading|(?:loading|screen|preview|image|portrait|icon)\.[^/\x00-\x1f]+)$/.test(key)) errors.push(at + ' needs a loading, screen, preview, image, portrait or icon slot');
    if (!object(entry) || Object.keys(entry).some(k => !['image', 'locales', 'focus'].includes(k)) ||
        (entry.image !== undefined && !picture(entry.image)) ||
        (entry.locales !== undefined && (!object(entry.locales) || Object.entries(entry.locales).some(([code, ref]) => !/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(code) || !picture(ref)))) ||
        (!entry.image && !Object.keys(entry.locales || {}).length)) errors.push(at + ' takes image or locales with { stash, item } pictures and optional focus');
    const f = entry?.focus;
    if (f !== undefined && !(Array.isArray(f) && f.length === 2 && f.every(x => Number.isFinite(x) && x >= 0 && x <= 1))) errors.push(at + '.focus takes [x,y] from 0 to 1');
  }
  return errors;
}

// Inlined only for an illustrated page. Decorate the same form tree that the
// DOM patcher and the HTML reader use. Never replace an interactive node.
export function withArtwork(ui, art, context = {}) {
  const resolve = (failed, code, ...keys) => {
    for (const key of keys) {
      const a = art[key];
      if (!a) continue;
      for (const src of [a.locales?.[code], a.locales?.[code.split('-')[0]], a.image]) {
        if (typeof src === 'string' && src && !failed.has(src)) return { src, focus: a.focus || [.5, .5] };
      }
    }
  };
  const runtime = (spec, host = {}) => {
    let rt;
    const word = (key, fallback) => {
      const code = rt?.state().language || spec.language || 'en';
      return spec.languages?.[code]?.[key] || spec.languages?.[code.split('-')[0]]?.[key] || fallback;
    };
    rt = ui.runtime(spec, { ...host, read(path) {
      const value = host.read?.(path);
      if (path === 'ui.load.place') {
        const level = context.current?.();
        if (level && level.title === value) return word('level.' + level.ref, value);
      }
      if (path === 'ui.levelsTitle') return word('levels', value);
      if (path === 'ui.optionsTitle') return word('options', value);
      if (path === 'ui.menu' && Array.isArray(value)) return value.map(row => ({
        ...row, label: row.then?.emit === 'levels' ? word('levels', row.label) : row.label,
      }));
      if (path === 'ui.levels' && Array.isArray(value)) return value.map(row => ({
        ...row, name: word('level.' + row.id, row.name),
        about: row.about || word('about.' + row.id, row.about),
      }));
      return value;
    } });
    const nativeTree = rt.tree, failed = new Set();
    const get = (...keys) => resolve(failed, rt.state().language, ...keys);
    const loading = () => {
      const level = context.current?.();
      return (level && get('loading.' + level.ref)) || get('loading', 'screen.loading');
    };
    context.hasLoading = () => !!loading();
    function image(a, cls, alt = '') {
      const [x, y] = a.focus;
      return ['img', { class: cls, src: a.src, alt, 'data-picture': 'yes', style: 'object-position:' + (x * 100) + '% ' + (y * 100) + '%' }];
    }
    function paint(node, screen) {
      if (!Array.isArray(node)) return node;
      const [tag, attrs, ...children] = node;
      const cls = attrs?.class;
      if (cls === 'mana-screen') screen = attrs['data-key'];
      const parts = children.map(child => paint(child, screen));
      let a;
      if (cls === 'mana-screen') {
        const isLoad = screen === 'loading' || spec.screens?.[screen]?.use === 'loading-screen';
        a = isLoad ? loading() : get('screen.' + screen);
        if (a) return [tag, { ...attrs, 'data-illustrated': isLoad ? 'loading' : 'screen' }, ...parts,
          ['div', { class: 'mana-scenery', 'aria-hidden': 'true' }, image(a, 'mana-paint')]];
      }
      // Only opt in to row art with an explicit preview. Keep the live row,
      // its disabled state and its input key, including on a failed download.
      if (screen === 'levels' && cls === 'mana-row' && attrs['data-id']) {
        a = get('preview.' + attrs['data-id']);
        if (a) return [tag, { ...attrs, 'data-thumbnail': 'yes' }, image(a, 'mana-thumb'), ...parts];
      }
      if (cls === 'mana-image') {
        const label = children[0]?.[2] || '';
        const level = screen === 'levels' && context.preview?.(label);
        a = level ? get('preview.' + level.ref, 'loading.' + level.ref, 'image.' + label) : get('image.' + label);
        if (a) return [tag, { ...attrs, 'data-painted': 'yes' }, image(a, 'mana-paint', level ? word('level.' + level.ref, level.title) : label)];
      }
      if (cls === 'mana-portrait') {
        const src = children[0]?.[1]?.src;
        const name = children[1]?.[2] || children[0]?.[1]?.alt;
        if (src && !src.startsWith('art:')) return node;
        const key = src ? src.slice(4) : name;
        a = key && get('portrait.' + key);
        if (a) return [tag, attrs, image(a, 'mana-art', name || key), ...parts.slice(1)];
        if (src) return [tag, attrs, ['span', { class: 'mana-ph' }, (name || key).slice(0, 2)], ...parts.slice(1)];
      }
      if (cls === 'mana-icon' && attrs['data-icon']) {
        a = get('icon.' + attrs['data-icon']);
        if (a) return [tag, { ...attrs, 'data-icon': null, 'data-painted': 'yes' }, image(a, 'mana-paint', attrs.title || attrs['data-icon'])];
      }
      return [tag, attrs, ...parts];
    }
    rt.tree = () => paint(nativeTree());
    rt.view = () => ui.toHtml(rt.tree());
    rt.pictureFailed = src => failed.add(src);
    return rt;
  };
  function mount(el, rt, opts) {
    const view = ui.mount(el, rt, opts);
    const language = rt.language;
    rt.language = code => { language(code); rt.tick(); view.paint(); };
    el.addEventListener('error', e => {
      if (e.target.getAttribute?.('data-picture') !== 'yes') return;
      rt.pictureFailed(e.target.getAttribute('src'));
      view.paint();
    }, true);
    return view;
  }
  return { ...ui, runtime, mount };
}

export const ARTWORK_CSS = `
.mana-root .mana-thumb{width:clamp(46px,8cqw,144px);height:clamp(32px,7cqh,88px);object-fit:cover;pointer-events:none;flex:none}
.mana-root .mana-scenery{position:absolute;inset:0;pointer-events:none;z-index:-1;background:var(--mana-panel)}
.mana-root .mana-paint{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none}
.mana-root .mana-scenery::after{content:"";position:absolute;inset:0;background:color-mix(in srgb,var(--mana-panel) 63%,transparent)}
.mana-root .mana-screen[data-illustrated=loading]>.mana-scenery::after{background:linear-gradient(180deg,transparent 24%,color-mix(in srgb,var(--mana-panel) 20%,transparent) 46%,var(--mana-panel) 100%)}
.mana-root .mana-screen[data-illustrated=loading]{justify-content:flex-end;padding-bottom:max(8cqh,env(safe-area-inset-bottom))}
.mana-root .mana-screen[data-illustrated=loading] .mana-text[data-role=title]{font-size:calc(clamp(1.6rem,5.2cqh,5rem) * var(--mana-text));letter-spacing:.02em}
.mana-root .mana-screen[data-illustrated=loading] .mana-text[data-role=heading]{color:var(--mana-accent);letter-spacing:.18em}
.mana-root .mana-screen[data-illustrated=loading]::after{background:none}
.mana-root .mana-screen[data-illustrated] .mana-portrait>.mana-art[data-picture]{background:none;border:0;object-fit:contain}
.mana-root .mana-screen[data-illustrated=loading]>.mana-stack{max-height:100%;overflow:auto}
.mana-root .mana-screen[data-illustrated=loading] .mana-image,.mana-root .mana-screen[data-illustrated]>.mana-image[data-ratio=backdrop]{display:none}
#mana .mana-screen .mana-image[data-painted=yes]:not([data-ratio=backdrop]){display:block;position:relative;overflow:hidden;padding:0;background:none}
.mana-root .mana-image[data-painted]{overflow:hidden}
.mana-root .mana-image[data-painted]>.mana-paint{position:absolute;inset:0}
.mana-root .mana-icon[data-painted]{background:none;border:none}
.mana-root .mana-icon>.mana-paint{object-fit:contain}
`;
