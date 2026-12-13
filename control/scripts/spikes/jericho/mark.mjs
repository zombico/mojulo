// Rebuild the GitHub template card with node scripts/spikes/jericho/mark.mjs.
import { writeFileSync } from 'node:fs';
import { steelMark } from '../../../lib/graph/game/steel-serpents-mark.js';

const contours = Array.from({ length: 20 }, (_, i) =>
  `<use href="#coast" transform="scale(${(1 + i / 15).toFixed(3)})"/>`).join('');
const card = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
<title>Steel Serpents · Tactical Stealth Action</title>
<defs>
  <radialGradient id="sea"><stop stop-color="#173838"/><stop offset="1" stop-color="#051216"/></radialGradient>
  <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M0 60V0H60" fill="none" stroke="#649b99" opacity=".28"/></pattern>
  <path id="coast" d="M-130 -100Q-240 -6 -167 62T-268 169T-330 350T-620 490"/>
</defs>
<path fill="url(#sea)" d="M0 0H1200V630H0Z"/>
<path fill="url(#grid)" d="M0 0H1200V630H0Z"/>
<g fill="none" stroke="#519591" opacity=".38">
  <g transform="translate(1300 -80)">${contours}</g>
  <g transform="translate(-100 710) rotate(180)">${contours}</g>
</g>
<path d="M42 86V42H86M1114 42H1158V86M42 544V588H86M1114 588H1158V544" fill="none" stroke="#90bfbb" stroke-width="3"/>
<g transform="translate(81 98) scale(1.41)">${steelMark().replace('<svg ', '<svg width="736" height="254" ')}</g>
<path fill="#ff503c" d="M115 490H220L216 504H111ZM980 490H1085L1081 504H976Z"/>
<text x="600" y="512" fill="#dcf2ec" font-family="monospace" font-size="43" letter-spacing="4" font-weight="bold" text-anchor="middle">TACTICAL STEALTH ACTION</text>
</svg>\n`;
writeFileSync(new URL('../../../../docs/images/steel-serpents.svg', import.meta.url), card);
