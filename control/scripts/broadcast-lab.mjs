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
// Optional argument: directory with solar.png, astral.png and street.png.
// Each is a square atlas. Top half is a two-person poster, bottom left is
// the event emblem and bottom right the environment. No text in the art.
import { teamArenaData } from '../lib/graph/contest/team-arena.js';
import { teamContext, newTeam, stepTeam, TEAM_FPS } from '../lib/graph/contest/team-sim.js';
import { join } from 'node:path';
const pitch = teamContext(teamArenaData({sport:'soccer',players:0,periods:1,seconds:60,seed:2}));
const soccer = newTeam(pitch), samples = [];
const point = (x,y) => [Math.round(x*10)/10,Math.round(y*10)/10];
while (!soccer.over && soccer.f < 12000) {
  stepTeam(soccer,[],pitch);
  if (soccer.f % 3 === 0) samples.push({
    clock:Math.ceil(60-soccer.K.clock.t),
    players:soccer.p.map(p=>[...point(p.x,p.y),Number(p.side==='b')]),
    ball:point(...soccer.sim.bodies[0].position),
  });
}
const goals = soccer.calls.filter(c=>c.kind==='goal');
if (goals.length!==1 || soccer.winner!==goals[0].side) throw Error('Check street exhibition seed');
const goal = Math.floor(goals[0].f/3);
data.street={samples:samples.slice(goal-10*TEAM_FPS/3,goal+TEAM_FPS/3),winner:Number(soccer.winner==='b')};
const art = process.argv[2];
data.atlases=['solar','astral','street'].map(id=>{
  const file=art && join(art,id+'.png');
  if (!file) return '';
  try { return 'data:image/png;base64,'+readFileSync(file).toString('base64'); }
  catch (e) { if(e.code!=='ENOENT')throw e; console.warn('Native fallback',id);return ''; }
});
writeFileSync(art?'Identity-Lab.html':'Broadcast-Lab.html',template.replace('/*VIEW*/',()=>broadcastView.toString()).replace('/*DATA*/',()=>JSON.stringify(data)));
