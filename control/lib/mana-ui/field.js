// A chart for the front end only. Nested contour lines and the survey grid are static,
// built once at export. No texture fetch or animation loop in the level.
function chart({ accent, accent2, panel, line }) {
  const rings = Array.from({ length: 32 }, (_, i) => {
    const r = 0.1 + i * 0.056;
    return `<use href="#shore" transform="scale(${r.toFixed(3)})" opacity="${i === 16 ? 1 : i % 4 ? 0.26 : 0.54}" stroke-width="${i === 16 ? 2 : 1}"/>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">
    <defs>
      <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M0 50V0H50" stroke="${line}" fill="none"/><path d="M0 4V0H4" stroke="${accent2}" fill="none"/></pattern>
      <path id="shore" vector-effect="non-scaling-stroke" d="M-205 -42Q-191 -69 -126 -74T-58 -114L-44 -161Q-34 -179 -11 -172T29 -205Q40 -239 105 -240L154 -263Q184 -277 168 -222T179 -148Q204 -135 166 -100L143 -77Q134 -64 149 -33T115 24L94 37Q51 68 42 57T15 73L-11 114Q-30 142 -79 150T-144 205Q-185 249 -191 224L-169 138Q-162 115 -203 109T-216 65L-180 21Q-162 8 -197 -12Z"/>
    </defs>
    <rect width="800" height="800" fill="url(#grid)" opacity=".5"/>
    <g transform="translate(400 400)" fill="none" stroke="${accent2}">
      <use href="#shore" fill="${line}" opacity=".48"/>${rings}
      <circle r="308" opacity=".52"/><circle r="300" stroke-width="5" stroke-dasharray="1 12"/>
      <path d="M-355 0H355M0 -355V355" stroke-dasharray="3 7"/>
      <g stroke="${accent}"><path d="M-223 380L-132 283L-110 111L0 0" stroke-dasharray="6 5" stroke-width="2"/>
      <circle r="34"/><circle r="18" fill="${panel}"/><path d="M0 -9L9 0L0 9L-9 0Z" fill="${accent}"/>
      <path d="M24 -24L72 -72H172M-110 104l7 7 -7 7 -7 -7Z"/></g>
    </g>
  </svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function fieldCss(s, k) {
  const title = `${s} .mana-screen[data-key=title]`, level = `${s} .mana-screen[data-key=levels]`;
  const hud = `${s} .mana-hud`;
  return `
${s}{--field-map:${chart(k)};--field-panel:linear-gradient(120deg,${k.panel}f5,${k.panel}ce)}
${title},${level}{background:linear-gradient(90deg,${k.panel} 4%,${k.panel}ea 31%,transparent 66%),var(--field-map) right center/auto 108% no-repeat,radial-gradient(ellipse at 70% 42%,${k.line},${k.panel} 74%)}
${s} .mana-screen:is([data-key=loading],[data-key=options],[data-key=credits],[data-key=result]){background:linear-gradient(90deg,${k.panel} 10%,${k.panel}ee 45%,${k.panel}88),var(--field-map) right center/auto 115% no-repeat,${k.panel}}
${s} .mana-screen[data-key=loading] [data-role=heading],${s} .mana-screen[data-key=pause] [data-role=label]{color:${k.accent};letter-spacing:.14em;font-family:var(--mana-mono);text-transform:uppercase}
${s} .mana-screen[data-key=options] .mana-window{min-width:min(74vw,32em);padding:1.4em}
${title}>.mana-stack{gap:clamp(16px,4vh,50px);padding-left:3vw}
${title} [data-role=display]{font:italic 1000 min(9.4vw,14vh)/.84 system-ui,sans-serif;text-transform:uppercase;letter-spacing:-.065em;max-width:5.6em;text-shadow:0 5px 24px #0007;white-space:normal}
${title} [data-role=label]{font:700 clamp(11px,1.18vw,19px)/1.4 var(--mana-mono);color:var(--mana-accent);letter-spacing:.15em;text-transform:uppercase;margin-top:1.2em}
${title} [data-role=label]:not(:empty)::before{content:"";display:inline-block;width:2.6em;height:.78em;transform:skewX(-25deg);background:repeating-linear-gradient(90deg,currentColor 0 .4em,transparent .4em .6em);margin-right:.9em}
${s} .mana-screen :is(.mana-title,.mana-heading){text-transform:uppercase;letter-spacing:.09em}
${s} .mana-screen .mana-window:not([data-variant=ghost]){background:var(--field-panel);box-shadow:none;border-top:2px solid var(--mana-accent2)}
${s} .mana-screen .mana-row{font-weight:700;letter-spacing:.1em;text-transform:uppercase;border-bottom:1px solid ${k.line}80}
${s} .mana-screen .mana-list[data-variant=menu] .mana-row{padding:.58em 1em;min-width:min(76vw,17em);font-size:clamp(14px,1.4vw,23px)}
${s} .mana-screen .mana-row[data-st=focus]{background:linear-gradient(105deg,${k.accent} 0 84%,${k.accent}ca 84% 86%,${k.accent}96 86% 88%,${k.accent}30 88%);color:${k.panel};box-shadow:none;text-shadow:none}
${s} .mana-screen .mana-row[data-st=focus] .mana-text{color:inherit;text-shadow:none}
${s} .mana-screen .mana-legend .mana-key{background:${k.panel};color:${k.accent};border:1px solid ${k.line};padding:.28em .6em}
${level} .mana-split>.mana-window:first-child>.mana-heading{display:none}
${level} .mana-split>.mana-window:last-child{background:linear-gradient(180deg,${k.panel}f7,${k.panel}22 40%);border:0;backdrop-filter:none}
${level} .mana-stat:has(.mana-num:empty),${level} .mana-badge:empty{display:none}
${level} .mana-list{counter-reset:chapter}
${level} .mana-row{counter-increment:chapter;display:flex;align-items:center;gap:1em}
${level} .mana-row::before{content:counter(chapter,decimal-leading-zero);font:600 .9em var(--mana-mono);opacity:.72}
${s} .mana-screen:is([data-key=pause],[data-key=controls]){background:linear-gradient(90deg,${k.panel}ed,transparent)}
${hud} .mana-minimap[data-scope=yes]{background-color:${k.panel}cc;box-shadow:0 0 0 1px ${k.accent2}88,0 4px 18px #0006}
${hud} .mana-magazine{padding:.65em 1em;background:var(--field-panel);border-right:3px solid ${k.accent}}
${hud} .mana-bar[data-variant=hp] .mana-track{height:9px;background:#132427;box-shadow:0 0 0 1px #ffffff36}
${hud} .mana-bar[data-variant=hp] .mana-track i{mask:repeating-linear-gradient(90deg,#000 0 17px,transparent 17px 19px)}
${title}>.mana-image[data-ratio=backdrop]{background:transparent}
${s} .mana-screen .mana-row .mana-text{text-transform:uppercase}
${level} .mana-row[data-st]::before{position:static;transform:none;content:counter(chapter,decimal-leading-zero);color:inherit}
${level} .mana-list .mana-row{padding:.6em .85em}
${hud} .mana-place>.mana-region[data-variant=scrim][data-at=top-left]:has([data-role=heading]){
 background:linear-gradient(90deg,${k.panel}f5,${k.panel}b8 85%,transparent);border-left:3px solid ${k.accent};
 padding:.72em 2.2em .82em 1em;max-width:min(46vw,26em);white-space:normal}
${hud} .mana-region[data-at=top-left] .mana-text{white-space:normal;text-shadow:none;line-height:1.25}
${hud} .mana-region[data-at=top-left] [data-role=label]{font:700 clamp(10px,.85vw,16px) var(--mana-mono);color:${k.accent};letter-spacing:.11em;text-transform:uppercase}
${hud} .mana-region[data-at=top-left] [data-role=heading]{font:750 clamp(15px,1.45vw,24px)/1.25 var(--mana-font);letter-spacing:0}
${hud} .mana-region[data-at=top-left] [data-role=body]{font-size:clamp(12px,1vw,18px);color:${k.ink}cc;letter-spacing:0}
${hud} .mana-region[data-at=bottom-left] .mana-bar[data-variant=hp]{background:var(--field-panel);padding:.75em 1em;border-left:3px solid ${k.hp};min-width:min(27vw,19em);gap:.75em}
${hud} .mana-bar[data-variant=hp] .mana-label:empty::before{content:"+";font:900 1.55em/.7 var(--mana-mono);color:${k.hp}}
${hud} .mana-bar[data-variant=hp][data-low] .mana-label::before{color:${k.harm}}
${hud} .mana-region .mana-gun{text-transform:uppercase;font-weight:750;letter-spacing:.1em}
${hud} .mana-region .mana-magazine .mana-call{color:${k.harm};letter-spacing:.08em;animation:none}
${hud} .mana-region .mana-mode{color:${k.accent2}}
#moj-mana-hud ${hud} .mana-minimap[data-scope=yes][data-shape=square]{background:linear-gradient(${k.line}55 1px,transparent 1px) 0 0/20% 20%,linear-gradient(90deg,${k.line}55 1px,transparent 1px) 0 0/20% 20%,${k.panel}bc;box-shadow:inset 0 0 0 1px ${k.accent2}aa,0 6px 24px #0004;border-radius:0}
@media(max-width:650px){
#moj-mana-hud ${hud} .mana-minimap[data-scope=yes]{max-width:31vw;max-height:31vw}
${hud} .mana-region[data-at=bottom-left] .mana-bar[data-variant=hp]{min-width:36vw;padding:.65em .72em}
${hud} .mana-region .mana-magazine{font-size:12px}

${hud} .mana-place>.mana-region[data-variant=scrim][data-at=top-left]:has([data-role=heading]){padding:.52em .7em;max-width:51vw}
${hud} .mana-region[data-at=top-left] [data-role=body]{display:none}
}
@media(max-aspect-ratio:1/1){
${title},${level}{background:linear-gradient(0deg,${k.panel} 10%,${k.panel}bb 56%,transparent),var(--field-map) center top/110% auto no-repeat,${k.panel}}
${title} [data-role=display]{font-size:15vw}
${title} [data-role=label]{letter-spacing:.04em;max-width:none}
${title} [data-role=label]:not(:empty)::before{display:none}
}
@media(max-height:490px){
${title}>.mana-stack{gap:12px}
${title} [data-role=label]{margin-top:.35em}
${s} .mana-screen .mana-list[data-variant=menu] .mana-row{padding:.3em .8em}
}
`;
}
