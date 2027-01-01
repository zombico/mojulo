// Rehearse a composition against a disposable host. Record what the game would
// hear. No callback, write, game ref or simulated win is part of this study.
import { manaUi, IDIOMS, SAMPLE_STATE, THEME_IDS, coverageOverlap } from '../../../mana-ui/index.js';
import { gameStage, stageSpec } from './game-interface.js';

const known = id => typeof id === 'string' && Object.hasOwn(IDIOMS,id);
const obj = v => v && typeof v === 'object' && !Array.isArray(v);
const only = (v,keys) => obj(v) && Object.keys(v).every(k=>keys.includes(k));
const verbs = ['up','down','left','right','accept','back','tabPrev','tabNext'];

export function interfaceCard(id) {
  if (id !== 'game-interface') {
    const use = id.slice('ui-idiom-'.length);
    if (!known(use)) throw Error('Unknown game interface part. Read get_play_vocab with id game-interface.');
    const {kind,shelf,about,reads,emits,coverage,example} = IDIOMS[use];
    return {id,name:use,kind,shelf,reads,emits,coverage:!!coverage,body:about,example:{use,props:example}};
  }
  const shelves = new Map();
  for (const [use,{shelf}] of Object.entries(IDIOMS)) {
    if (!shelves.has(shelf)) shelves.set(shelf,[]);
    shelves.get(shelf).push(use);
  }
  return {id,name:'Game interface',body:[
    'Name the next player decision. Keep action in view. Choose a glance during play, a scan between turns, or study while paused. Choose a familiar part before composing another.',
    'Read get_play_vocab with id ui-idiom-<name> for its bindings and effects. For layout and pace see ui-board and ui-pace.',
    'Try design_game({rehearse:{study:"interface",interface:{parts:["vitals","pause-menu"],press:["back"]}}}). One screen plus up to six HUD parts. Use a name for sample data, or {use,props} to replace its props. Supply state for your own bindings. An explicit state replaces the entire sample.',
    'The game owns facts and decides whether an action succeeds. The screen owns focus and drafts. Give disabled actions a why. The study records effects only. It never performs purchases, writes settings or saves a game.',
    'Add broadcast:true when TV owns coverage. Remove duplicate coverage. Verify the same actions under greybox and the chosen theme. Keep live text, scores, prompts and controls separate from art. Check keys, pad, touch, language and viewing distance on the actual host.',
    'Optional press (up to 24): '+verbs.join(', ')+'. Supply languages and language for word bindings. Theme: '+THEME_IDS.join(', ')+'.',
    ...[...shelves].map(([name,parts])=>name+' · '+parts.join(' '))
  ].join('\n')};
}

// A sample can point to a neighbouring screen in the full game. In an
// isolated study turn that destination into a request the author can see.
function standalone(v) {
  if (Array.isArray(v)) return v.map(standalone);
  if (!obj(v)) return v;
  if (typeof v.open === 'string' && Object.keys(v).length===1) return {emit:'open:'+v.open};
  return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,standalone(x)]));
}

export function interfaceStudy(input) {
  if (!only(input,['parts','state','press','theme','broadcast','languages','language']) || JSON.stringify(input).length>48000)
    throw Error('Use parts, optional state, press, theme, broadcast, languages and language. Limit 48000 characters.');
  const {parts,press=[],theme='greybox',broadcast=false,languages,language}=input;
  if (!Array.isArray(parts)||!parts.length||parts.length>7||!THEME_IDS.includes(theme)||typeof broadcast!=='boolean'||
      !Array.isArray(press)||press.length>24||press.some(x=>!verbs.includes(x))||(input.state!==undefined&&!obj(input.state)))
    throw Error('Choose game interface parts, a preset theme, optional state and up to 24 menu presses. Read get_play_vocab with id game-interface.');
  const hud=[], screens={}, uses=new Set();
  for(const item of parts) {
    const part=typeof item==='string'?{use:item}:item;
    if(!only(part,['use','props'])||!known(part.use)||uses.has(part.use))
      throw Error('Use a distinct installed part name or {use,props}. See game-interface.');
    const {use}=part, src=IDIOMS[use], props=part.props===undefined?src.example:part.props;
    if(!only(props,src.params)) throw Error(use+' accepts '+src.params.join(', ')+'. Keep style in the theme.');
    if(use==='phone-buttons' && props.pause!=='pause') throw Error('Use pause:"pause" in the phone preview.');
    const node={use,props:standalone(props)};
    uses.add(use);
    if(src.kind==='hud') hud.push(node);
    else if(screens.main) throw Error('One question at a time. Rehearse each screen separately.');
    else screens.main=node;
  }
  if(hud.length>6) throw Error('Choose at most six HUD parts.');
  const spec={screens,...(screens.main?{start:'main'}:{}),...(hud.length?{hud:{use:'hud',children:hud}}:{}),
    ...(languages!==undefined?{languages}:{}),...(language!==undefined?{language}:{})};
  const overlap=coverageOverlap(spec);
  if(broadcast && overlap.length) throw Error('Already shown by the broadcast. Remove '+overlap.join(', ')+'.');
  // The phone HUD's built-in pause button has a real destination.
  if (uses.has('phone-buttons')) screens.pause={use:'pause-menu',props:standalone(IDIOMS['pause-menu'].example)};
  const state=standalone(input.state===undefined?SAMPLE_STATE:input.state);
  const effects=[], reads=new Set(), missing=new Set();
  const rt=manaUi.runtime(stageSpec(spec),{read:p=>{
    const v=manaUi.readPath(state,p);
    reads.add(p);
    if(v===undefined)missing.add(p);
    return v;
  },act:(effect,from)=>effects.push({effect,from}),cues:'silent',now:()=>0});
  function observe(action) {
    const {screen,focus,focusables,kind}=rt.state();
    return {action,screen,focus,focusables,kind};
  }
  const trace=[observe('start')];
  for (const action of press) {
    rt.press(action);
    trace.push(observe(action));
  }
  const report={source:input.state===undefined?'sample':'supplied',parts:[...uses],theme,coverage:overlap,
    reads:[...reads],missing:[...missing],trace,effects};
  const stage=gameStage(spec,theme);
  const html=`<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Game interface · ${report.parts.join(' · ')}</title>
<style>body{margin:0;background:#344147;color:white}#events{position:fixed;bottom:1%;left:2%;max-width:96%;font:13px monospace;pointer-events:none;background:#12161b;z-index:50}${stage.css}</style>
<body><div id="stage"></div><output id="events"></output><script>
const data=JSON.parse(${JSON.stringify(JSON.stringify(state)).replaceAll('<','\\u003c')});
window.__manaUi=(${stage.source})(document.querySelector('#stage'),data,(e,from)=>{
 document.querySelector('#events').textContent='Seat '+(from.seat+1)+' · '+JSON.stringify(e);
}).rt;
</script></body></html>`;
  return {report,html};
}
