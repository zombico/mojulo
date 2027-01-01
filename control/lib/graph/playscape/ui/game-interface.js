// A stage takes a real host or a read-only fixture. Both use the installed
// game controls and only carry the compositions used by these screens.
import { manaUi, manaUiSource, manaCss, themeCss, IDIOMS } from '../../../mana-ui/index.js';
import { manaControls, manaGlyphs, manaHostSource, padLayoutSource } from '../../controls/mana-controls.js';

export function stageSpec(spec) {
  const defs = {};
  function visit(v) {
    if (!v || typeof v !== 'object') return;
    if (typeof v.use === 'string' && Object.hasOwn(IDIOMS,v.use) && !Object.hasOwn(defs,v.use)) {
      const {params,node} = IDIOMS[v.use];
      defs[v.use] = {params,node};
      visit(node);
    }
    for (const child of Object.values(v)) visit(child);
  }
  visit(spec.screens);
  visit(spec.hud);
  const full = {...spec,defs};
  manaUi.readSpec(full);
  return full;
}

const json = v => JSON.stringify(v).replaceAll('<','\\u003c');

export function gameStage(spec, theme) {
  const {keys,pad} = manaControls();
  return {
    css: manaCss() + '\n' + themeCss(theme),
    source: `(...args)=>(${mountStage.toString()})( ${manaUiSource()},${manaHostSource()},${json(stageSpec(spec))},${json(manaGlyphs())},{keys:${json(keys)},pad:${json(pad)},padLayout:(${padLayoutSource()})},...args)`
  };
}

function mountStage(ui,host,spec,glyphs,controls,el,data,act,manual=false) {
  const rt = ui.runtime(spec, {read:p=>ui.readPath(data,p),act,now:()=>performance.now()/1000,cues:'silent'});
  rt.glyphs(glyphs);
  rt.reduceMotion(matchMedia('(prefers-reduced-motion: reduce)').matches);
  const view = ui.mount(el,rt,{auto:!manual});
  let driver;
  function wake() { driver ??= host.connect(rt,view,controls); }
  function sleep() { driver?.stop(); driver=null; }
  if (!manual) wake();
  return {rt,wake,sleep,paint:view.paint};
}
