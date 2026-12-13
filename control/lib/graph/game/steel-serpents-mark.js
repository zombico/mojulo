// Steel Serpents title plate. The front and the README card share these outlines.
// All coordinates are native drawing units. No fonts or external images at runtime.
const glyphs = {
  S: 'M0 16L16 0H74V22H24V39H58L74 55V97L59 112H0V90H50V70L0 54Z',
  T: 'M0 0H74V23H50V112H24V23H0Z',
  E: 'M0 0H74V22H25V44H65V65H25V90H74V112H0Z',
  L: 'M0 0H25V89H74V112H0Z',
  R: 'M0 0H58L74 16V56L60 70L76 112H50L35 72H25V112H0ZM25 22V51H50V22Z',
  P: 'M0 0H58L74 16V58L59 73H25V112H0ZM25 22V51H50V22Z',
  N: 'M0 0H24L51 62V0H74V112H51L23 51V112H0Z',
};

function line(word, y) {
  return `<g transform="translate(0 ${y})">${[...word].map((c, i) =>
    `<path transform="translate(${84 * i} 0)" d="${glyphs[c]}"/>`).join('')}</g>`;
}

// A tapering polygon mesh sweeps from the neck to the brow, then folds under the jaw.
function viper() {
  const sections = [
    [416, 108, 420, 103, 422, 112], [435, 70, 451, 67, 469, 98],
    [461, 35, 484, 38, 508, 76], [502, 13, 516, 25, 548, 66],
    [552, 3, 552, 21, 576, 72], [592, 6, 581, 25, 598, 74],
    [627, 20, 612, 35, 621, 65], [654, 43, 648, 52, 646, 62],
  ];
  const point = (s, k) => s.slice(k, k + 2).join(',');
  const edge = k => sections.map(s => point(s, k)).join(' ');
  const faces = sections.slice(1).map((s, i) => {
    const a = sections[i];
    return `M${point(s, 0)}L${point(s, 2)} ${point(s, 4)}M${point(a, 2)}L${point(s, 0)}M${point(a, 4)}L${point(s, 2)}`;
  }).join('');
  return `<g stroke-linejoin="round" stroke="#87bab6" stroke-width="1.6" fill="none">
    <path d="M416 108L435 70 461 35 502 13 552 3 592 6 627 20 654 43 646 62 609 63 626 77 650 81 642 94 600 92 548 66 508 76 469 98 422 112Z" fill="#11353b" stroke="#c6eeea" stroke-width="3"/>
    <path d="${faces}M${edge(2)}M${edge(4)}M576 72L600 92 598 74 642 94 626 77 598 74"/>
    <path d="M581 25L616 36 599 49 589 43Z" fill="#ff533d" stroke="#ff533d"/>
    <path d="M573 18L618 33 599 32Z M623 64L636 63 627 78Z" fill="#ecfff8" stroke="none"/>
    <path d="M637 73L669 72 687 63M669 72L684 80" stroke="#ff533d" stroke-width="3"/>
    <path d="M424 34H456M431 23H471M439 12H492" stroke="#ff533d" stroke-width="4"/>
  </g>`;
}

export function steelMark() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 736 254" role="img" aria-label="Steel Serpents">
  <defs>
    <linearGradient id="alloy" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".58" stop-color="#d9eeea"/><stop offset="1" stop-color="#85b1af"/></linearGradient>
    <pattern id="mesh" width="16" height="14" patternUnits="userSpaceOnUse"><path d="M0 14V0H16L0 14" stroke="#23474c" stroke-width=".8" fill="none"/></pattern>
    <g id="type" fill-rule="evenodd">${line('STEEL', 0)}${line('SERPENTS', 125)}</g>
  </defs>
  <g transform="translate(46 3) skewX(-9)">
    <use href="#type" x="-5" y="9" fill="#051217" stroke="#709b99" stroke-width="1.6"/>
    <use href="#type" x="-2.5" y="4.5" fill="none" stroke="#709b99"/>
    <use href="#type" fill="url(#alloy)" stroke="#eafff9" stroke-width="2"/>
    <use href="#type" fill="url(#mesh)" opacity=".28"/>
    ${viper()}
  </g></svg>`;
}

export function steelMarkCss() {
  const title = '#mana .mana-screen[data-key=title] [data-role=display]';
  // Keep the text in the accessibility tree and restore it when forced colours suppress art.
  return `@media (forced-colors:none){
    ${title}{display:block;width:min(46vw,78vh);height:auto;aspect-ratio:736/254;max-width:none;
      background:url("data:image/svg+xml,${encodeURIComponent(steelMark())}") left center/contain no-repeat;
      font-size:0;color:transparent;text-shadow:none;overflow:hidden}
    @media(max-aspect-ratio:1/1){${title}{width:82vw}}
  }`;
}
