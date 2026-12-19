// A found book. All marks are ordinary vector figures over the same stock.
import { mulberry32 } from '../city/plan/dice.js';

function dial() {
  const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
  const ticks = repeat(120, i => `<path transform="rotate(${3 * i})" d="M0 -122v${i % 5 ? 4 : 10}"/>`);
  const points = repeat(16, i => {
    const r = i % 2 ? 60 : i % 4 ? 86 : 107;
    return `<g transform="rotate(${i * 22.5})"><path d="M-11 -23L0 -${r} 11 -23Z"/><path fill="${i % 4 ? '#45301e' : '#983f24'}" d="M0 -23V-${r}L11 -23Z"/></g>`;
  });
  const random = mulberry32(71);
  const sea = repeat(35, i => repeat(5, () => {
    const x = 8 + random() * 512;
    return `<path d="M${x} ${110 + i * 4}h${2 + random() * 54}"/>`;
  }));
  return `<svg data-ink="mono" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 308" fill="none" stroke="#503722" stroke-width="1.1">
    <g opacity=".7">${sea}</g>
    <g transform="translate(300 155)" data-ground="" fill="#fffdf5">
    <circle r="132"/><circle r="129"/><circle r="122"/>${ticks}<circle r="111"/>
    <circle r="74" stroke="#a24d2a"/><circle r="71"/>${points}
    <circle r="28"/><circle r="24" fill="#422d1c"/><path data-ground="" fill="#fff8dc" d="M-6 -20A21 21 0 1 1 -6 20Q22 0 -6 -20"/>
    </g><g fill="#77311f" stroke="none" font-size="21" text-anchor="middle">
    <text x="300" y="19">N</text><text x="300" y="306">S</text><text x="150" y="162">W</text><text x="450" y="162">E</text></g></svg>`;
}

export const tideBook = {
  kind: 'notebook', title: 'The Drowned Bell', subtitle: 'Sailing directions for the North Reach',
  by: 'Mara Venn  ·  Keeper of the Light', parchment: { seed: 38, wear: .8 },
  chapters: [
    { title: 'The ninth bearing', blocks: [
      { p: 'Eight bearings are cut into the brass. The ninth was scratched in with a nail by my father, who could never be persuaded to explain it.', drop: true },
      { figure: dial(), caption: 'Fig. I.   The keeper’s dial, set for the ebb.' },
      { p: 'Lay the dial flat on the thwart. When the moon slips into the cup of the little crescent, turn the boat until the red point covers the light.' },
      { margin: 'I was twelve before I thought to look on the back.' },
    ] },
    { title: 'Soundings at low water', blocks: [
      { p: 'Pay out the lead by hand. The numbers below were taken on a still night, with the lantern hooded.', drop: true },
      { table: { title: 'Passage from the outer buoy', head: 'Depth', rows: [
        ['9 fathoms', 'Black sand with flecks of mica.'], ['6 fathoms', 'White clay. Take in the sail.'],
        ['4 fathoms', 'Roof slates. Ship the oars.'], ['2 fathoms', 'The lip of the bell.'],
      ] } },
      { note: 'If the line comes up dry, cut it. Leave the weight where it is.', label: 'In another hand' },
    ] },
    { title: 'A correction', blocks: [
      { p: 'There is no ninth bearing. The scratch is a date.', drop: true },
      { p: 'I took a rubbing of the back of the dial this morning. Beneath the green was a list of names in two columns, the first headed Out and the second Home.' },
      { p: 'My father’s name occurs in both. Mine is there only once.' },
      { margin: 'Leave room for the return passage.' }, { lines: 5 },
    ] },
  ],
};
