// Optional play-shell layout. The export supplies its palette and crest as
// CSS variables and may embed the result without a runtime dependency.
export const ILLUSTRATED_MENU_CSS = `
/* Live Mana screens. Scope the treatment away from the opening and story slides. */
#mana .mana-screen:is([data-key=levels],[data-key=options],[data-key=pause],[data-key=controls],[data-key=credits],[data-key=end],[data-key=result],[data-key=loading]) {
  --mana-accent:var(--signal);
  --mana-ink:var(--ink-ui);
  color:var(--ink-ui);
  font-family:var(--face);
  & .mana-title {
    display:flex;align-items:center;gap:.45em;background:none;padding:0;
    font:var(--heading);letter-spacing:var(--spacing);text-transform:var(--case);
    color:var(--ink-ui);text-shadow:var(--shadow);width:auto;
  }
  & .mana-title::before,  & >.mana-stack:has(>[data-role=display],>.mana-banner)::before {
    content:"";position:static;translate:none;z-index:auto;opacity:1;display:block;flex:none;width:clamp(42px,9cqh,112px);aspect-ratio:1;
    background:var(--crest,none) center/contain no-repeat;
  }
  & .mana-window:not([data-variant=ghost]), & >.mana-stack:has(>[data-role=display],>.mana-banner) {
    background:var(--paper);border:var(--frame);box-shadow:var(--edge);
    padding:clamp(14px,2.5cqh,36px);border-radius:var(--curve);
  }
  & .mana-window>.mana-layers {display:none}
  & .mana-button,& .mana-toggle,& .mana-row {
    color:var(--ink-ui);font-family:var(--face);font-weight:600;
    font-size:clamp(15px,2.6cqh,30px);text-shadow:none;letter-spacing:var(--spacing);
  }
  & .mana-button {background:var(--paper);border:1px solid var(--trim);padding:.52em 1em;border-radius:var(--curve)}
  & :is(.mana-row,.mana-button,.mana-toggle)[data-st=focus] {
    color:var(--selected);background:var(--wash);box-shadow:inset 4px 0 var(--signal);
  }
  & .mana-toggle {padding:.75em}
  & .mana-tabstrip {margin-bottom:1em}
  & .mana-tablabel {letter-spacing:.12em;text-transform:uppercase;font:600 clamp(13px,2cqh,24px) var(--face)}
  & .mana-key {border:1px solid var(--trim);background:var(--paper);color:var(--ink-ui)}
  & .mana-legend {font-size:clamp(12px,1.8cqh,21px)}
}
#mana .mana-screen[data-key=levels] {
  padding:4cqh 5cqw 9cqh;gap:2.2cqh;
  &>.mana-title {border-bottom:1px solid var(--trim);padding-bottom:1.3cqh}
  &>.mana-title::after {content:"";flex:1;height:7px;background:var(--rule)}
  & .mana-split {grid-template-columns:36% minmax(0,1fr);gap:3cqw}
  & .mana-window[data-variant=ghost] {padding:0;background:none;overflow:auto;border:none;box-shadow:none}
  & .mana-list {counter-reset:entry;display:flex;flex-direction:column;gap:1cqh;max-height:100%;overflow:auto}
  & .mana-list .mana-row {
    counter-increment:entry;display:flex;align-items:center;gap:.7em;flex:none;
    font-size:clamp(15px,2.65cqh,32px);line-height:1.12;padding:.48em .7em;
    border:1px solid var(--trim);border-radius:var(--curve);min-height:9cqh;
  }
  & .mana-row:not([data-st=focus]) {background:var(--paper)}
  & .mana-row[data-st=disabled] {opacity:.85}
  & .mana-row[data-st=disabled] .mana-thumb {filter:grayscale(.72) brightness(.82)}
  & .mana-list .mana-row::before {
    position:static;content:counter(entry,decimal-leading-zero);transform:none;opacity:1;
    font:600 .76em var(--face);color:var(--signal);background:none;animation:none;flex:none;
  }
  & .mana-thumb {width:clamp(48px,7cqw,160px);height:clamp(32px,7.2cqh,90px)}
  & .mana-row .mana-text {white-space:normal;overflow-wrap:anywhere}
  & .mana-window[data-variant=plain] {padding:1.5cqh;min-width:0;overflow:auto}
  & .mana-window>.mana-stack {height:100%;gap:1.2cqh}
  & .mana-image[data-painted] {flex:1;min-height:9cqh;width:100%;aspect-ratio:auto;border:1px solid var(--trim)}
  & .mana-stack>.mana-text {padding:0 .4rem;background:none;text-shadow:none;flex:none}
  & [data-role=title] {font:var(--heading);font-size:clamp(21px,4cqh,50px)}
  & [data-role=body] {font-size:clamp(15px,2.3cqh,26px);line-height:1.3;padding-bottom:.3em}
  & >.mana-button {align-self:flex-start;min-width:9em}
}
body #mana .mana-root[data-open=loading] .mana-screen[data-key=loading] {
  padding:5cqw 6cqw 7cqh;
  & .mana-loader {position:relative;padding-top:.4em}
  /* During the first load the stage can still be marked as the title. */
  & >.mana-stack {
    position:relative;left:auto;top:auto;max-height:100%;align-items:stretch;text-align:left;
    background:var(--paper)!important;padding:clamp(14px,2.3cqh,32px)!important;width:min(100%,660px);
    border-left:4px solid var(--signal);gap:1cqh;box-shadow:var(--edge)}
  & [data-role=heading] {display:flex;align-items:center;gap:.75em}
  & [data-role=heading]::before {content:"";width:clamp(27px,5cqh,60px);aspect-ratio:1;background:var(--crest) center/contain no-repeat}
  & [data-role=title] {font:var(--heading);font-size:clamp(22px,4.6cqh,58px);text-shadow:var(--shadow)}
  & .mana-track {height:clamp(7px,1.25cqh,16px);border:1px solid var(--trim);background:var(--paper)}
  & .mana-track i {background:var(--meter)}
}
#mana .mana-screen:is([data-key=options],[data-key=credits])>.mana-title {
  padding:.22em .55em;background:var(--paper);border-bottom:2px solid var(--trim)
}
#mana .mana-screen[data-key=result] {
  & .mana-banner {background:none;box-shadow:none;padding:0;text-align:center}
  & .mana-banner [data-role=display] {font:var(--heading);font-size:clamp(24px,4.6cqh,50px);color:var(--ink-ui);text-shadow:none}
  & .mana-list {min-width:min(65cqw,300px)}
  & .mana-row {padding:.55em 1.25em}
}
#mana .mana-screen:is([data-key=pause],[data-key=controls]) {
  & >.mana-window, & >.mana-region[data-at=right], & >.mana-title {
    background:var(--paper);border:var(--frame);box-shadow:var(--edge);
    padding:clamp(12px,2cqh,28px);border-radius:var(--curve);
  }
  & >.mana-window {max-height:64cqh;overflow:auto;width:min(70cqw,480px)}
  & .mana-row {padding:.55em 1.4em}
  & .mana-text[data-role=label] {font:700 clamp(16px,2.5cqh,28px) var(--face);color:var(--signal)}
}
@media(max-width:700px),(max-aspect-ratio:4/5) {
  #mana .mana-screen[data-key=pause]>.mana-region[data-at=right] {
    position:static;transform:none;translate:none;align-self:flex-start;
    & .mana-each {flex-direction:row;gap:2em}
  }
  #mana .mana-screen[data-key=levels] {
    padding:3cqh 4cqw 8cqh;gap:1.4cqh;
    & .mana-split {grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,auto) minmax(0,1fr);gap:2cqh}
    & .mana-window[data-variant=ghost] {max-height:32cqh}
    & .mana-list {gap:.45cqh}
    & .mana-list .mana-row {font-size:clamp(14px,1.92cqh,21px);min-height:5.2cqh;padding:.28em .6em}
    & .mana-thumb {width:13cqw;height:3.8cqh}
    & .mana-stack>[data-role=title] {font-size:clamp(18px,2.6cqh,28px)}
    & .mana-stack>[data-role=body] {font-size:14px}
    & .mana-title {font-size:clamp(22px,4cqh,38px)}
    & .mana-title::before {width:5.5cqh}
    & >.mana-button {font-size:15px}
  }
}
`;

// Level pages have independent Mana roots. Install only in the shell's own
// same-origin level frame. A remote or sandboxed level retains its native HUD.
export function installLevelHud(css) {
  const frame = document.getElementById('frame');
  frame.addEventListener('load', () => {
    const doc = frame.contentDocument;
    if (!doc?.head || doc.URL === 'about:blank') return;
    const sheet = doc.createElement('style');
    sheet.dataset.manaHud = 'game';
    sheet.textContent = css;
    doc.head.appendChild(sheet);
  });
}
