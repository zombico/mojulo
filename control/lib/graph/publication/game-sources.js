// A book borrows public positions, never serialized game state or the designer's log.
import { resolveTabletop } from '../tabletop/tabletop-manifest.js';
import { tabletopGame } from '../tabletop/tabletop.js';
import { buildTabletop } from '../tabletop/tabletop-kernel.js';
import { esc } from '../book/book-press.js';

const pool = bag => Object.entries(bag || {}).map(([k, v]) => v + ' ' + k).join(', ') || 'Free';
const paints = ['#a43b21','#185866','#77641d','#583961'];
function diagram(G, K, state) {
  const { cols, rows } = G.board;
  if (G.board.shape !== 'square' || Math.max(cols, rows) > 16 || K.players.length > paints.length)
    throw Error('Use board for a square grid up to 16 × 16 and four players.');
  const pieces = new Map();
  for (const p of state.pieces.filter(p => p.at >= 0)) {
    if (pieces.has(p.at)) throw Error('The printed board supports one piece per square.');
    pieces.set(p.at, p);
  }
  const colors = K.players.map((_,i) => {
    const color = G.players[i].colour;
    return /^#[a-f0-9]{6}$/i.test(color) ? color : paints[i];
  });
  const cells = K.L.cells.map(({name, v:[x,y]}, i) => {
    const p = pieces.get(i), mark = p && (G.pieces[p.kind].glyph || p.kind[0]);
    return `<g transform="translate(${x*60+6} ${(rows-1-y)*60+6})">
      <rect width="58" height="58" rx="3" fill="${(x+y)%2 ? '#e5dcc4' : '#faf4e4'}" stroke="#bdae8d"/>
      <text x="4" y="13" font-size="11" fill="#413a31">${esc(name)}</text>
      ${p ? `<circle cx="30" cy="34" r="19" fill="${colors[p.side] || '#555'}"/>
      <text x="30" y="41" font-size="21" text-anchor="middle" font-weight="bold" fill="white" stroke="#292820" stroke-width="1.7" paint-order="stroke">${esc(mark)}</text>
      <text x="53" y="13" text-anchor="end" font-size="12" font-weight="bold" fill="#40352c">${colors[p.side] ? p.side+1 : '–'}</text>` : ''}</g>`;
  });
  const width = cols*60+12, height = rows*60+12;
  const legend = K.players.map((p,i) => (i+1) + ' · ' + p.id);
  for (const kind of new Set([...pieces.values()].map(p => p.kind))) legend.push((G.pieces[kind].glyph || kind[0]) + ' · ' + kind);
  return { figure: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" font-family="sans-serif" role="img" aria-label="Board position">${cells.join('')}</svg>`,
    caption: legend.join('   /   ') };
}

function stalls(G) {
  const R = G.round;
  const rows = Object.entries(R.spaces).map(([id, space]) => {
    const rewards = space.gives.map(e => {
      if (Object.keys(e).length === 1) {
        if (e.get) return pool(e.get);
        if (Number.isFinite(e.points)) return e.points + (e.points === 1 ? ' point' : ' points');
        if (Number.isInteger(e.worker)) return e.worker + (e.worker === 1 ? ' worker' : ' workers');
        if (e.first === true) return 'next opening move';
      }
      throw Error('Write a note for special stall effects. Automatic stalls support get, worker, points and first.');
    });
    return [space.name || id, pool(space.cost) + ' → ' + rewards.join(' + ') + (space.holds > 1 ? ' · ' + space.holds + ' places' : '')];
  });
  return [{facts:[['Rounds', R.rounds],['Starting workers per side',R.workers.n],['Starting supplies',R.pools ? pool(R.pools) : 'None']]},
    {table:{head:'Stall',rows}}];
}

export function gameSources(manifest) {
  if (manifest?.kind !== 'game') throw Error('Supply an existing game ref.');
  const sources = { title:manifest.title, blocks:[] };
  const entries = {};
  if (manifest.engine === 'tabletop') {
    const { G, opts } = resolveTabletop(manifest.tabletop);
    if (opts.ui?.howToPlay) entries['how-to-play'] = () => [{note:opts.ui.howToPlay,label:'How to play'}];
    const { K } = tabletopGame(G), T = buildTabletop();
    const board = !K.card && !K.tile && !K.euro && !K.round && !G.piles && !G.decks && !G.cards;
    const workers = G.round?.workers && !G.piles && !G.decks && !G.cards && !G.round.deck && !G.round.decks && !G.round.cards &&
      G.round.phases.every(p => p.who === 'auto' || (p.who === 'turns' && p.move === 'place'));
    if (workers) entries.stalls = () => stalls(G);
    if (board || workers) {
      const initial = T.start(K);
      const names = K.players.map(p => p.id);
      sources.players = names;
      sources.opening = T.legal(K,initial).map(m => m.name);
      if (board) {
        entries.pieces = () => names.map((name, side) => {
          const groups = new Map();
          for (const p of initial.pieces.filter(p => p.side === side && p.at >= 0)) {
            if (!groups.has(p.kind)) groups.set(p.kind, []);
            groups.get(p.kind).push(K.L.cells[p.at].name);
          }
          const pairs = Array.from(groups, ([k,cells]) => [k + ' ×' + cells.length,cells.join(' · ')]);
          return {stat:{name,pairs:pairs.length ? pairs : [['On board','None']]}};
        });
        if (G.board.shape === 'square' && Math.max(G.board.rows,G.board.cols) <= 16 && names.length <= 4)
          entries.board = () => [diagram(G,K,initial)];
      }
      if (!G.clock) entries.example = moves => {
        if (!Array.isArray(moves) || !moves.length || moves.length > 24) throw Error('example takes 1–24 exact move names.');
        let s = T.start(K);
        const rows = [];
        for (const move of moves) {
          const legal = T.legal(K,s);
          if (T.outcome(K,s,legal)) throw Error('The example continues after the game ends.');
          const found = legal.filter(m => m.name === move);
          if (found.length !== 1) throw Error('Expected one legal move at step ' + (rows.length+1) + '. Choose from ' + legal.map(m=>m.name).join(', '));
          rows.push([names[T.actor(s)],move]);
          s = T.apply(K,s,found[0]);
        }
        const result = T.outcome(K,s,T.legal(K,s));
        const blocks = [{table:{title:'One legal line',head:'Side',rows}}];
        if (workers) blocks.push({facts:names.map((n,i)=>[n, s.score[i] + ' pts · ' + (pool(s.pools[i]) === 'Free' ? 'no supplies' : pool(s.pools[i]))])});
        if (entries.board) blocks.push(diagram(G,K,s));
        blocks.push({note:result ? (names[result.winner] || 'Draw') + ' · ' + result.reason : names[T.actor(s)] + ' to play', label:'After the line'});
        return blocks;
      };
    }
  }
  sources.blocks = Object.keys(entries);
  return { sources, expand({from,moves}) {
    if (!Object.hasOwn(entries,from)) throw Error('Unavailable game block. Available here: ' + (sources.blocks.join(', ') || 'none'));
    if (moves !== undefined && from !== 'example') throw Error('Only example takes moves.');
    return entries[from](moves);
  }};
}
