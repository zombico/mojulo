// Authoring surface for game publications. Resolve the links once per edition.
// book.json stays ordinary publication data that play.library can read directly.
import { readPublication, compilePublication, publicationBook } from './publication.js';
import { readerHtml } from './reader.js';
import { bestiaryOf, grimoireOf } from './from-lore.js';
import { gameSources } from './game-sources.js';
import { stillLife, PROP_IDS } from './props.js';
import { esc } from '../book/book-press.js';

export const forms = { 'lore-book':'notebook', manual:'manual', 'stat-sheet':'manual', bestiary:'bestiary', grimoire:'grimoire' };
const allowed = ['h','p','note','margin','facts','stat','table','lines'];
const object = o => o !== null && typeof o === 'object' && !Array.isArray(o);
function only(o, keys) {
  if (!object(o) || Object.keys(o).some(k => !keys.includes(k))) throw Error('Expected a record using ' + keys.join(', '));
}
function props(items) {
  if (!Array.isArray(items) || !items.length || items.length > 4 || items.some(p=>!PROP_IDS.includes(p)))
    throw Error('Choose 1–4 props from ' + PROP_IDS.join(', '));
  return items;
}

export function gameBookCard(manifest) {
  const body = [
    'Ask who carries the document and what they need to decide. Write the voice, the advice and the fiction yourself. Separate rumor from rules. Use a field note to make a place memorable, a stat sheet to compare, a manual to teach a turn.',
    'publish_game_book({form,title,subtitle?,by?,ref?,chapters:[{title,blocks:[...]}],parchment?,ink?,cover?}). Form is lore-book, manual, stat-sheet, bestiary or grimoire. No game required for authored blocks.',
    'Blocks by example: {p:"..."}, {p:"...",drop:true}, {h:"..."}, {margin:"..."}, {note:"...",label:"Rumor"}, {facts:[["Range","2"]]},{stat:{name:"Scout",pairs:[["Guard",3]],note:"..."}},{table:{head:"Roll",rows:[["1","Fog"]]}},{lines:3}. Use only known numbers. Leave room for the player to write.',
    'Illustrate with {props:["vial","tome"],caption:"..."} or cover:["crystal"]. Pick 1–4 of ' + PROP_IDS.join(', ') + '. Optional parchment:{stock:"laid",seed:4,wear:0.25} and ink:{medium:"gall"}.',
    'With an existing game ref, add {from:"how-to-play"}, {from:"pieces"}, {from:"board"}, {from:"stalls"} or {from:"example",moves:["D1xD3","D5xD3"]} only if listed in sources.blocks. Use actual move names. Inspect with get_game_vocab({id:"game-publications",ref}). Reissue after game edits and recheck authored prose.',
    'Optional Lorecube sources for a bestiary or grimoire. Examples: manual:{name:"Marsh",polarity:"classical-four",creatures:[{id:"wick",element:"fire",role:"harrier"}],affinity:{wick:{weak:["water"]}},levels:{wick:2}} or tree:{id:"rain",name:"Rain",element:"water",techniques:[{id:"rill",does:"bolt"}],order:{rill:{at:1}},costs:{rill:{mp:3}}}. These generate chapters before any you write. Unknown numbers stay absent.',
    'Keep recipe.json to revise. book.json fits play.library as book. book.html prints and reader.html turns pages. Check the final layout. No game is edited.',
  ].join('\n');
  return { id:'game-publications', name:'Game publications', body, ...(manifest ? {sources:gameSources(manifest).sources} : {}) };
}

export function gamePublication(input, manifest) {
  only(input,['ref','form','title','subtitle','by','cover','parchment','ink','chapters','manual','tree']);
  const {form,title,chapters=[],manual,tree,...rest} = input;
  if (!Object.hasOwn(forms,form) || typeof title !== 'string' || !title.trim() || title.length>150 || /[<>]/.test(title))
    throw Error('Give a plain title of 1–150 characters and form ' + Object.keys(forms).join(', '));
  if (!Array.isArray(chapters) || chapters.length>32 || JSON.stringify(input).length>100000)
    throw Error('Use up to 32 chapters and 100000 characters.');
  if (manual !== undefined && form !== 'bestiary' || tree !== undefined && form !== 'grimoire')
    throw Error('manual is a bestiary source. tree is a grimoire source.');
  if (input.ref !== undefined && !manifest) throw Error('Unknown game ref.');
  if ((manual?.creatures?.length || 0)>32 || (tree?.techniques?.length || 0)>64)
    throw Error('Use up to 32 creatures or 64 techniques per volume.');
  const source = manifest && gameSources(manifest);
  let plates = 0;
  const base = manual !== undefined ? bestiaryOf(manual) : tree !== undefined ? grimoireOf(tree) : {};
  const linked = [];
  function expand(block) {
    if (!object(block)) throw Error('Write each block as an object.');
    if ('from' in block) {
      only(block,['from','moves']);
      if (!source) throw Error('A linked block needs a game ref.');
      linked.push(block.from);
      return source.expand(block);
    }
    if ('props' in block) {
      only(block,['props','caption']);
      if (++plates > 16) throw Error('Use up to 16 illustrations per volume.');
      return [{plate:stillLife(props(block.props)),caption:block.caption}];
    }
    if (!allowed.some(k=>Object.hasOwn(block,k))) throw Error('Choose a text, stat, table, lines, props or linked block.');
    return [block];
  }
  const authored = chapters.map(c=>{
    only(c,['title','blocks']);
    if (!Array.isArray(c.blocks)) throw Error('A chapter needs blocks.');
    return {title:c.title,blocks:c.blocks.flatMap(expand)};
  });
  const {ref,cover,...words} = rest;
  const book = readPublication({ ...base, kind:forms[form], title, ...words,
    ...(cover !== undefined ? {cover:{props:props(cover)}} : {}),
    ...(form === 'stat-sheet' ? {style:{style:'dossier',format:'sheet'}} : {}),
    chapters:[...(base.chapters || []),...authored] });
  return { book, linked };
}

// Compact press headers leave the first sheet usable at the table. The game
// reader keeps its own title leaf, controls, paper simulation and pagination.
function press(compiled, form, cover) {
  const sheet = form === 'stat-sheet';
  const compact = form === 'bestiary' || form === 'grimoire';
  const [front,...chapters] = compiled.chapters;
  const title = cover ? front.body : '<p class="imprint">' + esc(form.replace('-', ' ')) + '</p>' + front.body;
  const css = `
    .book{overflow-wrap:anywhere}
    .book .title{min-height:0;padding:0 0 1em;border-bottom:2px solid var(--ink)}
    .book .title p.imprint,.contents a{font:700 .9em var(--mono);letter-spacing:.12em;text-transform:uppercase;color:var(--accent)}
    .book .title h1{font-size:2.9em;margin:.12em 0}
    .book .title .sub{font-size:1.1em}
    .book .title .mark{font-size:.85em}
    .book .chapter.is-title{margin-bottom:0;padding-bottom:0}
    .book .chapter.is-title+.chapter{margin-top:0;padding-top:6mm;break-before:auto}
    .book .flow>h3:first-child{margin-top:0}
    .book .flow>figure.plate svg{max-height:${sheet?'76mm':'90mm'}}
    .book .flow .facts div{justify-content:space-between;border-bottom:.4pt dotted var(--rule);padding:.16em 0}
    .book .facts dd{text-align:right}
    .book .flow .stat{padding:.8em;background:var(--tint)}
    .book .flow table.roll{margin:.6em 0 1em;break-inside:auto}
    .book table.roll tr{break-inside:avoid}
    .book table.roll td{padding:.32em .52em}
    .book table.roll td:first-child{white-space:normal;width:30%}
    .book h2{font-size:1.6em}
    ${compact ? `
      .book .title{border:none}
      .book .flow{columns:1}
      .book .specimen{display:flow-root}
      .book .specimen .illustration{float:left;width:35%;margin:0 1.6em 1.6em 0}
      .book .specimen .illustration svg{max-height:54mm}
      .book .chapter .flow>figure.plate svg{max-height:54mm}
      .book .chapter.is-flow+.chapter.is-flow{break-before:auto;margin-top:0;padding-top:3mm}
      .book .chapter.is-flow:not(:last-child){margin-bottom:0;padding-bottom:3mm}
      .book .chapter.is-title+.chapter.is-flow{break-before:page}
      @media screen and (max-width:600px){.book .specimen .illustration{float:none;width:100%}}
    ` : ''}
    .contents{display:flex;gap:1em;justify-content:center;flex-wrap:wrap;margin-top:1em}
    .contents a{text-decoration:none;letter-spacing:.03em}
    @media screen{html{background:#282d2c}.book>section.chapter{max-width:100%;font-size:16px;margin:24px auto;box-shadow:none}}
    @media screen and (max-width:720px){.book>section.chapter{padding:24px 20px;margin:0 auto}.book .flow{columns:1}.book .title h1{font-size:2.1em}}
    @media print{.contents{display:none}.book>section.chapter.is-title+.chapter{break-before:auto}.book .chapter.is-title{break-after:avoid}}
  `;
  const nav = chapters.length < 2 ? '' : '<nav class="contents">' + chapters.map((c,i) =>
    `<a href="#${esc(c.id)}">${String(i+1).padStart(2,'0')} · ${esc(c.title || 'Chapter')}</a>`).join('') + '</nav>';
  const print = {...compiled,chapters:[{...front,body:title+nav},...chapters]};
  return publicationBook(print).replace('</style>', css+'</style>');
}

export function gameEditions(input, manifest) {
  const { book,linked } = gamePublication(input,manifest);
  const compiled = compilePublication(book);
  return { book, linked, html:press(compiled,input.form,book.cover), reader:readerHtml(compiled) };
}
