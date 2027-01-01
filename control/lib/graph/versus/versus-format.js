// A format belongs to the bout. A fighter keeps their tradition, custom moves and body.
import { kindRecipe } from './versus-kinds.js';
import { readRules } from './versus-core.js';

export const FIGHT_AXES = {
  finish: {
    ko: ['Knockout', 'Drain the other fighter’s health.'],
    touch: ['First touch', 'Score with the first clean hit or completed throw. A trade is a draw.'],
    throw: ['Throw', 'Get close and finish a throw to win. A throw escape keeps the round alive.'],
    ring: ['Ring-out', 'Force their centre across a gold line. Jump back inside before landing.'],
  },
  attacks: {
    links: ['Links', 'Time the next strike as you recover.'],
    chains: ['Chains', 'On hit or block, chain light into medium into heavy.'],
    limbs: ['Four limbs', 'Try lead hand, rear hand, rear foot. Strings can continue on a miss.'],
  },
  motion: {
    standard: ['Standard', 'Jump or double-tap a direction to dash.'],
    step: ['Sidestep', 'Tap up to slip a strike. Hold up to jump. Throws still catch you.'],
    air: ['Aerial', 'Jump again or double-tap a direction in the air. Two air actions per jump.'],
  },
  defense: {
    block: ['Block', 'Hold away to guard. Crouch and guard against lows.'],
    parry: ['Parry', 'Tap toward a strike just before contact. Tap down against a low.'],
    pressure: ['Guard break', 'Repeated blocks wear down guard. Break a combo once per round.'],
  },
};

export const FIGHT_FORMATS = {
  duel:  { name:'First touch', finish:'touch', attacks:'links', motion:'standard', defense:'parry' },
  ring:  { name:'Ring-out', finish:'ring', attacks:'links', motion:'step', defense:'block' },
  rush:  { name:'Sky rush', finish:'ko', attacks:'chains', motion:'air', defense:'pressure' },
  iron:  { name:'Four limbs', finish:'ko', attacks:'limbs', motion:'step', defense:'parry' },
  grip:  { name:'Clinch', finish:'throw', attacks:'links', motion:'step', defense:'pressure' },
  road:  { name:'Classic', finish:'ko', attacks:'links', motion:'standard', defense:'block' },
};

// Deliberately separate controls from the way a round is decided. Presets are starting values.
export function composeFight(spec = {}) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec) ||
      Object.keys(spec).some(k=>!['from','rounds','timer',...Object.keys(FIGHT_AXES)].includes(k))) throw Error('Use from, finish, attacks, motion, defense, rounds and timer.');
  const { from='road', rounds=2, timer=45 } = spec;
  if (!Object.hasOwn(FIGHT_FORMATS,from)) throw Error('Unknown fight format.');
  if (!Number.isInteger(rounds) || rounds<1 || rounds>5 || !Number.isInteger(timer) || timer<10 || timer>180) throw Error('Use 1–5 rounds to win and 10–180 seconds.');
  const choices={};
  for(const [key,axis] of Object.entries(FIGHT_AXES)){
    const value = spec[key] === undefined ? FIGHT_FORMATS[from][key] : spec[key];
    if(typeof value!=='string'||!Object.hasOwn(axis,value)) throw Error('Unknown '+key+' option.');
    choices[key]=value;
  }
  const { finish, attacks, motion, defense }=choices;
  const systems=[];
  if(attacks==='chains') systems.push('gatling','reset');
  if(attacks==='limbs') systems.push('limbs','strings','bound');
  if(motion==='air') systems.push('airjump','airdash','airblock');
  if(motion==='step') systems.push('sidestep');
  if(defense==='pressure') systems.push('guard','burst');
  if(defense==='parry') systems.push('parry');
  const rules=readRules({rounds,timer,systems,...(finish==='ko'?{}:{finish}),
    ...(motion==='air'?{airActions:2}:{}), ...(attacks==='limbs'?{juggle:5}:{})});
  return { choices, rules };
}

// The client selects already compiled rule blocks. Only four-limb play needs extra move slots.
export function withFightFormats(arena) {
  if(arena.exchanges) throw Error('Choose a format selector or a fixed practice recording for this arena.');
  const builds=[];
  function add(keys, spec){
    if(!keys.length){
      const {choices,rules}=composeFight(spec);
      builds.push({choices,rules});
      return;
    }
    const [key,...rest]=keys;
    for(const v of Object.keys(FIGHT_AXES[key]))add(rest,{...spec,[key]:v});
  }
  add(Object.keys(FIGHT_AXES),{});
  return {...arena,formats:{axes:FIGHT_AXES,presets:FIGHT_FORMATS,builds,
    limbs:arena.roster.map(r=>kindRecipe(r.recipe,composeFight({from:'iron'}).rules))}};
}
