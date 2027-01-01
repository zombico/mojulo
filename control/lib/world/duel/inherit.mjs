// Narrow migration for one known offline edition. Never run code from an input page.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {headroom, admission} from '../../machine/wake.mjs';
import {ironGuard} from './guard.mjs';

export const firstEdition = 'daf4583f19618ceb10ea5507cbc322ca874c85362dd807dbebddeb8176d915af';
export function inheritMaple(source, {budget=Infinity,measure=headroom}={}) {
  const decision = admission(measure(),budget,40);
  if (!decision.fits) return {status:'deferred',decision};
  if (typeof source!=='string'||createHash('sha256').update(source).digest('hex')!==firstEdition)
    throw Error('Expected the unmodified phase 16 edition of The Last Maple.');
  // The fingerprint fixes the meaning of every insertion point. Preserve the
  // two old recipes, controls, clock, controller and renderer in place.
  let html=source;
  function edit(anchor,replacement){
    const i=html.indexOf(anchor);
    if(i<0 || html.indexOf(anchor,i+anchor.length)!==-1) throw Error('Unexpected page structure.');
    html=html.slice(0,i)+replacement+html.slice(i+anchor.length);
  }
  edit('<title>The Last Maple · Mojulo</title>', '<title>The Last Maple · Iron Guard</title>');
  edit('<option value="0">Close duel', '<option value="2" selected>Iron Guard · 21 HP</option><option value="0">Close duel');
  edit('</style>',readFileSync(new URL('counter.css',import.meta.url),'utf8')+'\n</style>');
  edit('<section id="panel">','<div id="counter" role="status" hidden><span></span><i></i></div><section id="panel">');
  const intro='const held=new Set(),pulse=new Set()';
  edit(intro,ironGuard.toString()+'\n'+readFileSync(new URL('counter-view.mjs',import.meta.url),'utf8')+'\n'+intro);
  edit("recipe=setups[Number($('encounter').value)].recipe;\n game=startSwordGame(recipe);",
       "const iron=$('encounter').value==='2';\n recipe=setups[iron?0:Number($('encounter').value)].recipe;\n game=iron?ironGuard(startSwordGame,live,recipe):startSwordGame(recipe);\n clearCounter();");
  edit('prev=s;hud();','counterEvent(prev,s);prev=s;hud();');
  edit('renderer.render(scene,camera);','paintCounter(s);renderer.render(scene,camera);');
  return {status:'ok',html,decision:{...decision,after:measure().rss}};
}
