// From control/ run node scripts/broadcast-lab.mjs. Outputs a standalone review player.
import { readFileSync, writeFileSync } from 'node:fs';
import { meetArenaData } from '../lib/graph/contest/meet-arena.js';
import { newMeet, stepMeet, meetContext } from '../lib/graph/contest/meet-sim.js';
import { holoArenaData } from '../lib/graph/tabletop/holo-arena.js';
import { buildTabletop } from '../lib/graph/tabletop/tabletop-kernel.js';
import { buildTabletopMind } from '../lib/graph/tabletop/tabletop-mind.js';
import { broadcastView } from '../lib/graph/broadcast/broadcast-view.js';

const ctx = meetContext(meetArenaData({event:'sprint', distance:100, register:'realistic', lanes:4, players:0, seed:3}));
const race = newMeet(ctx), frames = [];
while (!race.over && race.f < 3000) {
  stepMeet(race, [], ctx);
  if (race.f % 3 === 0) frames.push(race.r.map(r => Math.round(r.x * 100)));
}
const gun = race.calls.find(c => c.kind === 'gun').f / 60;
const d = holoArenaData({game:'checkers'}), T = buildTabletop(), M = buildTabletopMind(T), K = T.compile(d.L,d.G);
let board = T.start(K), end;
const moves = [];
for (let i=0; i<200; i++) {
  end = T.outcome(K,board,T.legal(K,board));
  if (end) break;
  const {move} = M.think(K,board,{...M.LEVELS.easy,seed:i+7});
  moves.push({pieces:board.pieces,side:board.side,move,ply:i+1});
  board = T.apply(K,board,move);
}
if (!race.over || end?.winner == null || moves.length < 7) throw Error('Check exhibition seeds');
const data = {frames, gun, places:race.placings, moves:moves.slice(-7), final:board.pieces, end};
const template = readFileSync(new URL('../lib/graph/broadcast/lab.html',import.meta.url),'utf8');
writeFileSync('Broadcast-Lab.html',template.replace('/*VIEW*/',()=>broadcastView.toString()).replace('/*DATA*/',()=>JSON.stringify(data)));
