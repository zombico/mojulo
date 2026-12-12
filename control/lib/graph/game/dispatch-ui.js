import { ILLUSTRATED_MENU_CSS } from '../../mana-ui/illustrated-menu.js';

// A route interchange drawn like the bars of an H. All lettering stays live.
const svg = (box, paths) => 'url("data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + box + '">' + paths + '</svg>') + '")';
const crest = svg('64 64', '<rect width="64" height="64" rx="13" fill="#ffc447"/><path stroke="#092631" stroke-width="8" fill="none" d="M17 10v44M47 10v44M17 43l30-22"/><g fill="#fff8e9"><circle cx="17" cy="43" r="3"/><circle cx="47" cy="21" r="3"/></g>');
const rule = 'linear-gradient(90deg,#ffc447 0 54%,#092631 54% 55%,#65dec6 55% 85%,#092631 85% 86%,#ff7656 86%)';

export const dispatchTheme = {
  from: 'downtown', icons: 'solid', focus: 'fill',
  tokens: { ink:'#fff8e9', panel:'#092631', line:'#51838a', accent:'#ffc447', accent2:'#65dec6', hp:'#65dec6' },
};

// Diagrammatic route art, independent of the navigable district map.
const routes = svg('640 800', `
  <defs><pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
    <path d="M0 48V0H48" stroke="#27505a" fill="none"/></pattern></defs>
  <rect width="640" height="800" fill="url(#grid)"/>
  <path fill="#1c4754" d="M640 352L425 567v86l-147 147h362Z"/>
  <g fill="none" stroke-width="15" stroke-linejoin="round">
    <path stroke="#ff7656" d="M640 546H508L231 269V0"/>
    <path stroke="#65dec6" d="M122 800V631L409 344V224L640 -7"/>
    <path stroke="#ffc447" d="M720 286H354L122 518v113L-50 803"/>
  </g>
  ${[[231,93],[231,188],[300,338],[508,546],[595,546],[122,730],[219,534],[409,344],[483,150],[557,76],[122,518],[208,432],[354,286],[501,286],[592,286]].map(([x,y]) =>
    '<circle cx="'+x+'" cy="'+y+'" r="9" fill="#092631" stroke="#fff8e9" stroke-width="5"/>').join('')}
  <g stroke="#092631" stroke-width="7" fill="#fff8e9">
    <circle cx="409" cy="286" r="17"/><circle cx="373" cy="380" r="17"/>
    <rect x="105" y="549" width="34" height="82" rx="17"/>
  </g>`);

// Only an enumerated menu id crosses the recipe boundary.
export const dispatchMenu = `
#mana {
  --signal:#ffc447;--ink-ui:#fff8e9;--trim:#51838a;--selected:#092631;--wash:#ffc447;
  --paper:#092631f5;--frame:1px solid var(--trim);--edge:0 10px 38px #00141d77;
  --face:system-ui,sans-serif;--heading:900 clamp(24px,5cqh,72px)/1 var(--face);
  --spacing:.025em;--case:uppercase;--shadow:0 2px 12px #00141d;--curve:6px;
  --crest:${crest};--rule:${rule};--meter:linear-gradient(90deg,#65dec6,#ffc447);
}
${ILLUSTRATED_MENU_CSS}
#mana .mana-screen:is([data-key=attract],[data-key=title]) > .mana-image[data-ratio=backdrop]:not([data-painted]){display:none}
#mana .mana-screen:is([data-key=title],[data-key=attract]) [data-st=focus]{text-shadow:none}
#mana .mana-screen[data-key=levels] .mana-list .mana-row[data-st=focus]::before{color:var(--selected)}
#mana .mana-screen:is([data-key=attract],[data-key=title]):not([data-illustrated]) {
  background:linear-gradient(90deg,#092631 42%,transparent 72%),${routes} right center/auto 105% no-repeat,#092631;
}
#mana .mana-screen[data-key=title]>.mana-scenery::after {
  background:linear-gradient(90deg,#051f2aad,#06232ed4 34%,transparent 62%);
}
#mana .mana-screen[data-illustrated=loading] {align-items:flex-start}
#mana .mana-screen[data-illustrated=loading]>.mana-stack {max-width:55cqw}
@media(max-aspect-ratio: 1/1) {
  #mana .mana-screen[data-key=title][data-illustrated] {
    justify-content:flex-end;padding-bottom:11cqh;
  }
  #mana .mana-screen[data-key=title]>.mana-scenery::after {
    background:linear-gradient(180deg,transparent 32%,#06232e99 52%,#06232ee8 83%);
  }
  #mana .mana-screen[data-illustrated=loading]>.mana-stack {max-width:100%}
  #mana .mana-screen:is([data-key=attract],[data-key=title]) [data-role=display]{width:88cqw;overflow-wrap:anywhere;font-size:11cqw!important}
  #mana .mana-screen:is([data-key=attract],[data-key=title]):not([data-illustrated]) {
    background:linear-gradient(#092631 30%,#092631aa),${routes} right bottom/90% auto no-repeat,#092631;
  }
}
#mana .mana-screen:is([data-key=attract],[data-key=title]) [data-role=display] {
  font:950 clamp(30px,min(7.25cqw,10.7cqh),160px)/.98 var(--face);letter-spacing:-.018em;
  color:var(--ink-ui);text-transform:uppercase;text-shadow:0 5px #06212b;
}
#mana .mana-screen:is([data-key=attract],[data-key=title]) [data-role=display]::before {
  content:"";position:static;translate:none;z-index:auto;opacity:1;font-size:1em;display:inline-block;background:var(--crest) center/contain no-repeat;
  width:.86em;height:.86em;margin-right:.2em;vertical-align:-.06em;
}
#mana .mana-screen:is([data-key=attract],[data-key=title]) [data-role=display]::after {
  content:"";display:block;height:.075em;background:var(--rule);margin:.13em auto;
}
`;

export const dispatchPhone = `
.moj-phone .mana-screen[data-place=right]>.mana-window {
  background:${rule} left 46px/100% 4px no-repeat,#092631!important;
  padding:60px 16px 16px!important;color:#fff8e9
}
.moj-phone .mana-window>.mana-layers{display:none}
.moj-phone .mana-window>.mana-tabs{max-height:100%;overflow:auto;scrollbar-width:thin}
.moj-phone .mana-list .mana-row>.mana-stack{width:100%;gap:8px;min-width:0}
.moj-phone .mana-list .mana-badge{margin-left:auto;white-space:nowrap;flex:none}
.moj-phone .mana-tabs [data-role=heading]{margin-top:6px;color:#65dec6}
.moj-phone .mana-tabstrip{overflow-x:auto;scrollbar-width:thin;border-bottom:1px solid #51838a}
.moj-phone .mana-tablabel{font:750 13px system-ui;letter-spacing:.02em}
.moj-phone .mana-list .mana-row{border-radius:5px;padding:.55em .7em;background:#143843;color:#fff8e9}
.moj-phone .mana-list .mana-row[data-st=focus]{background:#ffc447;color:#092631;text-shadow:none}
.moj-phone .mana-list .mana-row[data-st=focus] .mana-text{color:inherit}
`;
