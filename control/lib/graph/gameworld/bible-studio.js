// The Studio layout is a view on existing review/production data, not another game manifest.
import { chapterBook, chapterById, DEPARTMENTS } from './chapters.js';
import { hasGameScript } from './script-book.js';

const STATE = { settled: 'Settled', advised: 'Needs attention', open: 'Open', written: 'Written' };

export function bibleStudio(world, stamps, esc) {
  const rows = chapterBook(world, { stamps });
  const name = (id) => chapterById(id)?.name ?? id;
  const departments = DEPARTMENTS.flatMap(({ id, name: label }) => {
    const own = rows.filter(row => row.department === id);
    if (!own.length) return [];
    return [`<div class="studio-dept"><h3>${esc(label)}</h3><ul>${own.map(row =>
      `<li id="chapter-${esc(row.id)}"><div><b>${esc(name(row.id))}</b><span class="studio-state" data-state="${esc(row.state)}">${esc(STATE[row.state])}</span></div>${row.parts ? `<small>${esc(row.parts)} review parts settled</small>` : ''}${row.waits?.length ? `<small>Waiting on ${row.waits.map(id => `<a href="#chapter-${esc(id)}">${esc(name(id))}</a>`).join(', ')}</small>` : ''}</li>`).join('')}</ul></div>`];
  });
  const reviewCount = statuses => stamps.filter(stamp => statuses.includes(stamp.status)).length;
  const adopted = reviewCount(['approved', 'auto']), waiting = reviewCount(['proposed', 'changed', 'revise']);
  return {
    chapterIds: new Set(rows.map(row => row.id)),
    section: `<section class="part studio-production" id="production" aria-labelledby="production-title">
<div class="part-h"><span class="eyebrow">Studio · Review overview</span><h2 id="production-title">Production desk</h2><p>What has been written, what has been reviewed, and what is waiting on another chapter.</p></div>
<div class="studio-summary"><a href="#gate"><strong>${adopted}</strong><span>Review parts settled</span></a><a href="#gate"><strong>${waiting}</strong><span>Review parts need attention</span></a><a href="#map"><strong>${Object.keys(world.levels ?? {}).length}</strong><span>Levels in this bible</span></a></div>
<div class="studio-depts">${departments.join('')}</div></section>`,
  };
}

export function studioCompanionBooks(world) {
  return [
    ['atlas', 'Atlas', true],
    ['characters', 'Character book', !!world.characters],
    ['script', 'Script book', hasGameScript(world)],
    ['sound', 'Sound book', world.sound != null && world.sound !== false],
    ['score', 'Score book', world.music != null && world.music !== false],
  ].filter(([, , shown]) => shown);
}

// Accept generated sections, not recipe-supplied HTML or destinations. Empty sections get no dead tab.
export function bibleIndex({ sections, levels, live, world }, esc) {
  const sectionsHtml = sections.filter(({ html }) => html).map(({ id, title }) =>
    `<a href="#${esc(id)}">${esc(title)}</a>`).join('');
  const levelsHtml = levels.map(({ id, name }, i) =>
    `<li><a href="#level-${esc(id)}"><span>${String(i + 1).padStart(2, '0')}</span> ${esc(name)}</a></li>`).join('');
  const companion = live ? studioCompanionBooks(world) : [];
  return `<nav class="studio-index" aria-label="Game Bible contents">
<div class="studio-index-section"><span class="eyebrow">Contents</span><div>${sectionsHtml}</div></div>
<div class="studio-index-levels"><span class="eyebrow">Play order</span><ol>${levelsHtml}</ol></div>
${companion.length ? `<div class="studio-index-section"><span class="eyebrow">Live companion books</span><div>${companion.map(([id,title]) => `<a href="?book=${id}">${title}</a>`).join('')}</div></div>` : ''}</nav>`;
}

export const STUDIO_CSS = `
:root{--display:ui-serif,Georgia,serif;--body:system-ui,sans-serif;--mono:ui-monospace,monospace}
.bible-studio .wrap{max-width:1320px;padding-inline:clamp(16px,4vw,56px)}
.bible-studio :is(h1,h2,h3){text-transform:none;letter-spacing:-.025em;line-height:1.06}
.bible-studio .mast{padding-block:32px 14px}.bible-studio .mast .t{font-size:19px}
.bible-studio .cover{grid-template-columns:minmax(0,5fr) minmax(0,7fr);align-items:center}
.bible-studio .cover h1{font-size:clamp(36px,6vw,84px)}
.bible-studio .part{grid-template-columns:minmax(0,1fr);padding-top:clamp(36px,5vw,70px);scroll-margin-top:22px}
.bible-studio :is(.part,[id^="chapter-"],#gate):target{outline:2px solid var(--c-trail);outline-offset:6px}
.bible-studio :is(a,summary):focus-visible{outline:2px solid var(--c-trail);outline-offset:3px}
/* Stamp colors follow the printed sheet, not map inks or the device theme. */
.bible-studio .st-changed{color:var(--local)}.bible-studio .st-auto{color:var(--ink)}
.bible-studio :is(.level-grid,.walk,.places,.local,.strip,.many){min-width:0}
.bible-studio :is(.civ,.nature,.strips){grid-template-columns:minmax(0,1fr);min-width:0}
.bible-studio :is(.civ>*,.nature>*,.land-hero,.strip-row,.fort,.things){min-width:0}
.bible-studio :is(.level-grid>*,.land-hero>*){min-width:0}
@media(max-width:860px){.bible-studio :is(.cover,.level-grid,.fort,.cards,.places,.land-hero){grid-template-columns:minmax(0,1fr)}.bible-studio dl.vocab{grid-template-columns:minmax(0,42%) minmax(0,1fr);overflow-wrap:anywhere}}
.studio-index{display:grid;gap:14px;margin-block:24px 0;padding:16px 20px;background:var(--sheet);border:1px solid var(--rule);border-left:3px solid var(--c-trail)}
.studio-index-section>div,.studio-index-levels ol{display:flex;flex-wrap:wrap;gap:6px 14px;margin:4px 0 0;padding:0}
.studio-index-levels li{list-style:none}.studio-index-levels a span{font:12px var(--mono);color:var(--muted)}
.studio-index a{color:var(--ink);text-underline-offset:.18em;display:inline-block;padding:4px 0}
.studio-summary,.studio-depts{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr))}
.studio-summary a,.studio-dept{display:block;background:var(--sheet);border:1px solid var(--rule);padding:16px;color:var(--ink)}
.studio-summary a{text-decoration:none;border-top:3px solid var(--c-trail)}.studio-summary a:hover span{text-decoration:underline}
.studio-summary strong{display:block;font:700 clamp(34px,4vw,64px)/1 var(--display);margin-bottom:6px}
.studio-summary span,.studio-dept small{color:var(--muted)}.studio-dept h3{font-size:21px}
.studio-dept ul{list-style:none;margin:12px 0 0;padding:0}.studio-dept li{border-top:1px solid var(--rule);padding:8px 0}
.studio-dept li>div{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:baseline}.studio-dept small{display:block}
.studio-dept small a{color:inherit;text-underline-offset:.18em}.studio-state{font:10px var(--mono);border:1px solid var(--rule);border-radius:8px;padding:2px 6px;white-space:nowrap}
.studio-state[data-state="advised"]{border-color:var(--local)}.studio-state[data-state="settled"]{border-color:var(--c-trail)}
@media print{.bible-studio{--paper:#fff!important;--sheet:#fff!important;--ink:#000!important;--muted:#333!important;--rule:#ccc!important;--c-trail:#32513d!important;--local:#533!important}
body.bible-studio{background:#fff!important;color:#000!important}.bible-studio::after{display:none!important}
.bible-studio .wrap{max-width:none;padding:0}.bible-studio .studio-index{display:none}.bible-studio .part{grid-template-columns:minmax(0,1fr);padding-top:24px}
.bible-studio :is(.studio-summary a,.studio-dept,figure){break-inside:avoid}.bible-studio :target{outline:none!important}}
`;
