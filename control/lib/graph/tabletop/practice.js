import { resolveTabletop } from './tabletop-manifest.js';
import { tabletopGame } from './tabletop.js';
import { buildTabletop } from './tabletop-kernel.js';
import { practiceLine } from './practice-line.js';
import { tabletopPageHtml, replayMoves } from './tabletop-page.js';
import { readHolo } from './holo-arena.js';

export function practiceBoard(manifest, spec) {
  if (manifest?.engine !== 'tabletop' || Object.keys(spec).some(k => k !== 'moves'))
    throw Error('Use an existing tabletop game ref and competition:{moves:[...]}.');
  const { G, opts } = resolveTabletop(manifest.tabletop);
  const { K } = tabletopGame(G);
  if (G.clock || K.round || K.tile || K.card || K.euro || G.piles || G.cards || G.decks || K.players.length !== 2)
    throw Error('Practice uses untimed public moves on a two-seat board. Keep private hands and sealed choices on their own page.');
  const T = buildTabletop(), seat = K.sideOf[opts.human ?? K.players[0].id];
  const {line} = practiceLine(T,K,spec.moves ?? []);
  const { S, choice } = replayMoves(T,K,line,{seat, floor:0});
  const end = T.outcome(K,S,T.legal(K,S));
  // Open directly at the decision for a completed example or opponent turn.
  if ((end || S.side !== seat) && !choice) throw Error('Choose a line that reaches a decision for the human seat.');
  const cut = end || S.side !== seat ? choice.index : line.length;
  const position = cut === line.length ? S : choice.S;
  const report = {
    title: manifest.title, outcome:end || null, played:line.map(x=>x.name),
    resumeAfter:cut, turn:K.players[seat].id, legal:T.legal(K,position).map(m=>m.name),
    note:'This is a practice copy. New game returns to the starting decision. The arena recipe plays the full game from the opening.',
  };
  const {game, level, seed, human} = manifest.tabletop;
  const arena = { game, players:1, ...(level ? {level} : {}), ...(human ? {human} : {}) };
  readHolo({...arena,seed:seed ?? 1});
  const quick = {goal:'tabletop',lift:'holo', ...arena, world:{id:'board-practice',seed:seed ?? 1}};
  return { report, quick, html:tabletopPageHtml(G,{...opts, title:manifest.title, ui:opts.ui || {}, practice:line.slice(0,cut)}) };
}
