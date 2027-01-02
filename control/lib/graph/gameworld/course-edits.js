// One vocabulary for authoring and reading back an island course. Course layout is
// planned with the unmodified pilot. Later movement edits cannot move the ground.
import { TRAVERSAL_MOVES } from './actions.js';
import { paintingGuide } from '../visual-development/limits.js';
import { reachOf } from './feel/reach.js';

const ranges = { speed:[0.5,16], jumpSpeed:[1,18], jumpWindup:[0,1], glideFall:[0.25,16], turn:[0.1,10] };
const point = (v,n) => Array.isArray(v) && v.length === n && v.every(x => Number.isFinite(x) && Math.abs(x) <= 200);
const record = v => !!v && typeof v === 'object' && !Array.isArray(v);
export function checkCourseEdits({tune = {}, platforms = []}) {
  if (!record(tune) || Object.entries(tune).some(([k,v]) => !Object.hasOwn(ranges,k) ||
    !Number.isFinite(v) || v < ranges[k][0] || v > ranges[k][1]))
    throw new Error('gaps.tune needs numeric pilot settings within ' + JSON.stringify(ranges));
  if (!Array.isArray(platforms) || platforms.length > 24 || platforms.some(p => !record(p) ||
      Object.keys(p).some(k => !['at','size','tint'].includes(k)) || !point(p.at,3) ||
      !point(p.size,2) || p.size.some(s => s < .25 || s > 32) ||
      (p.tint !== undefined && (typeof p.tint !== 'string' || !/^#[0-9a-f]{6}$/i.test(p.tint)))))
    throw new Error('gaps.platforms needs up to 24 static {at:[x,y,z],size:[width,depth],tint?:"#rrggbb"} in metres, sides 0.25..32.');
}

export function courseRule(base, moves, tune) {
  const rule = {...base};
  for (const name of new Set(moves)) {
    if (!Object.hasOwn(TRAVERSAL_MOVES,name)) throw new Error('Unknown traversal move '+name);
    Object.assign(rule, TRAVERSAL_MOVES[name].rule(rule));
  }
  return Object.assign(rule,tune);
}

function measure(rule) {
  const run = reachOf(null,rule).moves.run;
  return run ? {apex:run.height, travel:run.long, airSeconds:run.air} : null;
}

export function courseEdits(ref, world, level) {
  const gaps = world.quick.gaps, moves = world.intent?.cube?.power?.moves ?? [];
  const pilot = level?.entities?.find(e=>e.pilotable);
  const rule = pilot?.rule?.type === 'platform' ? pilot.rule : null;
  const floors = (level?.faces ?? []).filter(f=>f.group==='floor').map(f=>[f.corners[0],f.corners[2]]);
  const levelRef = Object.entries(world.made ?? {}).find(([k])=>k.startsWith('level-'))?.[1].ref;
  const game = world.made?.game?.ref;
  return {
    levelRef, game,
    ...(rule && floors.length>=2 ? {
      ...(levelRef ? {map:{
        get_game_vocab:{id:'game-map',ref:levelRef},
        read:'Read this card for saved geometry, 3D sensors, timed feedback, support, weather and pilot forces. Includes level patch examples and missing links.',
        observe:{ref,rehearse:{study:'observe'}},
        test:'Give observe to design_game to compare held and released jump, lateral drift, new screen text and five seconds idle on the first landing. No save.',
        level:{...(level.earthMatter?{earthMatter:level.earthMatter}:{}),weather:level.weather??null,zones:level.events?.sources?.filter(s=>s.type==='zone').length??0,cues:level.play?.cues?.length??0}
      }} : {}),
      painting:{ref,rehearse:{study:'painting',painting:{camera:{pos:[6,-7,6],target:[0,5,0],vfov:52}}}},
      paintingGuide:paintingGuide(),
      practice:{ref,rehearse:{study:'decision',decision:{route:[1,2],omit:'jump'}}},
      retry:'Give design_game this practice with floor numbers from 1 at spawn. Only the final crossing changes. For two presses against one use omit="secondJump". Save recipe for exact replay. Read withPress.landing for timing and marks. See game-decision.',
    } : {}),
    edit: {ref,patch:[{op:'set',path:'/intent/cube/power/moves',value:moves}],run:true,check:true,readout:'changed'},
    how:'Change a value before submitting design_game. Use set on the whole list or object, keeping earlier entries. Notes and tickets do not change play. Compare the built pilot and floor bounds, then export_game.',
    book: {'/intent/cube/power/moves':moves, '/quick/gaps/tune':gaps.tune ?? {}, '/quick/gaps/platforms':gaps.platforms ?? []},
    moves:Object.fromEntries(Object.entries(TRAVERSAL_MOVES).map(([name,m])=>[name,m.read])),
    tune:{ranges,units:'m/s, seconds, rad/s. Tune overrides moves. At fixed gravity jump height scales with launch speed squared.'},
    platforms:'Additional static walkable tops with sides. {at:[x,y,z],size:[width,depth],tint?:"#rrggbb"} in metres. +x right, +y forward, z height. Keep surfaces separate. Check detours in play independently.',
    built:rule ? {pilot:pilot.id,rule, floorBounds:floors,
      heldJumpMetres:measure(rule), ...(rule.glideFall>0 ? {withoutGlide:measure({...rule,glideFall:0})} : {}),
      evidence:'Flat-ground rehearsal on the saved pilot, running takeoff. Route check covers the original line only.'} : null,
    ...(game ? {export_game:{ref:game,target:'web',cdn:false}} : {}),
  };
}
