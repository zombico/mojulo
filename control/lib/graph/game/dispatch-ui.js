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

export const workApps = `
.moj-phone {--signal:#ffc447;--night:#002131;--tile:0 0}
.moj-phone[data-app=taskfu]{--signal:#ff927c;--night:#36040f;--tile:100% 0}
.moj-phone[data-app=cityline]{--signal:#ffab62;--work-art:var(--civic)}
.moj-phone[data-app=contacts]{--signal:#ffad98;--night:#36040f;--tile:100% 0;--work-art:var(--civic)}
.moj-phone[data-app=field]{--signal:#74e3bd;--night:#02311e;--tile:0 100%}
.moj-phone[data-app=placeholder]{--signal:#c6a6ff;--night:#1d0b31;--tile:100% 100%}
.moj-phone .mana-tabs>.mana-stack>[data-role=title] {
  display:flex;align-items:center;position:relative;isolation:isolate;box-sizing:border-box;
  min-height:clamp(68px,12cqh,106px);border-radius:7px;overflow:hidden;
  color:var(--signal);background:var(--night);padding:0 40% 0 13px;
  font:italic 950 clamp(18px,3.1cqh,27px)/1 system-ui;letter-spacing:-.04em;
  white-space:normal;overflow-wrap:anywhere;text-transform:none;text-shadow:none
}
.moj-phone .mana-tabs>.mana-stack>[data-role=title]::after {
  content:"";position:absolute;right:0;top:0;height:100%;aspect-ratio:1.78;z-index:-1;
  background:var(--work-art) var(--tile)/201% 201% no-repeat;
  mask-image:linear-gradient(90deg,transparent,#000 37%)
}
.moj-phone:not(:is([data-app=jobsified],[data-app=field],[data-app=placeholder],[data-app=taskfu],[data-app=contacts],[data-app=cityline])) .mana-tabs>.mana-stack>[data-role=title]{display:none}
.moj-phone .mana-tabs .mana-list{max-height:clamp(90px,21cqh,208px);scrollbar-width:thin;scrollbar-color:var(--signal) transparent}
.moj-phone .mana-tabs .mana-list .mana-row[data-st=focus]{background:var(--signal);box-shadow:none}
.moj-phone .mana-tabs .mana-list .mana-row{font:600 14px/1.2 system-ui;padding:9px}
.moj-phone .mana-tabs .mana-list .mana-row .mana-text{white-space:normal;overflow-wrap:anywhere}
.moj-phone .mana-tabs .mana-tabstrip {position:sticky;top:0;z-index:2;background:#092631;flex-wrap:wrap;margin-bottom:8px}
.moj-phone .mana-tabs .mana-tablabel {padding:6px;font-size:11px;letter-spacing:0}
.moj-phone .mana-tabs .mana-tablabel[data-st=active]{color:var(--signal);box-shadow:inset 0 -3px var(--signal);border-color:transparent}
.moj-phone .mana-tabs [data-role=heading]{color:var(--signal);font:800 15px system-ui}
.moj-phone .mana-tabs .mana-each .mana-text{font-size:14px;line-height:1.25}
.moj-phone .mana-tabs .mana-each [data-role=caption]{color:var(--signal);font:700 11px system-ui;letter-spacing:.07em;text-transform:uppercase;margin-top:5px}
.moj-phone .mana-tabs>.mana-stack>.mana-stack{padding:0 6px 14px}
@container (max-height:560px) {
  .moj-phone .mana-tabs>.mana-stack>[data-role=title]{display:none}
}
`;
