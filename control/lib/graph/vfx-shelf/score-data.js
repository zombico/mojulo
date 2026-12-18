// id, family, anchor, element, tier, named presentation cues
const rows = [
 ['solar-invocation','summon','ground','light','ultimate','gather:wake.gather open:look.ring rise:look.column reveal:moment.radiance after:look.embers'],
 ['winter-gate','summon','ground','ice','ultimate','gather:look.converge open:look.ring rise:wake.twin reveal:moment.freeze after:look.snow'],
 ['wyrm-call','summon','ground','fire','ultimate','gather:wake.spiral open:look.ring rise:look.blaze reveal:explosion.blast after:look.embers'],
 ['azure-helix','attack','hand','arcane','major','cast:beam.braid'],
 ['forked-storm','attack','hand','thunder','major','cast:beam.lightning'],
 ['hunting-flame','attack','hand','fire','minor','cast:beam.fireball'],
 ['comet-swarm','attack','weapon','arcane','ultimate','cast:beam.itano'],
 ['tidal-strike','impact','contact','water','minor','contact:moment.splash after:look.wet'],
 ['forge-hit','impact','contact',null,'minor','contact:moment.sparks after:moment.smoke'],
 ['fault-break','impact','ground','earth','major','contact:explosion.blast after:moment.dust'],
 ['vacuum-collapse','impact','contact','dark','ultimate','gather:look.converge contact:explosion.implode after:moment.eclipse'],
 ['storm-step','movement','feet','wind','minor','start:moment.dust travel:wake.twin stop:moment.sparks'],
 ['jet-start','movement','engine',null,'major','start:moment.ignite travel:look.flare stop:moment.smoke'],
 ['petal-step','movement','feet','nature','minor','start:look.rise travel:wake.spiral stop:look.twinkle'],
 ['sun-ward','status','body','light','major','enter:moment.radiance sustain:look.ward exit:look.twinkle'],
 ['overcharge','status','body','thunder','major','enter:aura.burst sustain:look.shock exit:moment.sparks'],
 ['frost-lock','status','body','ice','minor','enter:moment.freeze sustain:look.frost exit:moment.smoke'],
 ['ascend','transform','body','light','ultimate','gather:wake.gather reveal:look.power-up sustain:look.glow'],
 ['shadow-arrival','transform','body','dark','major','gather:look.converge reveal:moment.eclipse after:moment.smoke'],
 ['portal','world','ground','arcane','major','open:look.ring sustain:look.spiral close:explosion.implode'],
 ['ash-fall','world','area','fire','minor','sustain:look.embers'],
 ['dust-devil','world','area','wind','minor','sustain:wake.spiral'],
 ['waypoint','signal','prop',null,'minor','sustain:look.glow confirm:look.twinkle'],
 ['treasure','signal','prop',null,'major','sustain:look.orbit confirm:moment.fireworks']
];
const freeze = x => { if(x && typeof x==='object'){ Object.values(x).forEach(freeze);Object.freeze(x) }return x };
export const OEM = freeze(Object.fromEntries(rows.map(([id,family,anchor,element,tier,cues])=>{
  const layers=cues.split(' ').map(word=>{
    const [cue,ref]=word.split(':'),[kind,name]=ref.split('.');
    return {cue,kind,name};
  });
  return [id,{id,family,anchor,element,tier,layers}];
})));
export function hash(...path){
  let h=2166136261;
  for(const c of JSON.stringify(path))h=Math.imul(h^c.charCodeAt(0),16777619);
  h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;return h>>>0;
}
// Seconds from the initiating event. A number is an instantaneous trigger,
// [offset, lifetime] is a sustained status. Simulation owns hits and cancels.
const beats = {
  'solar-invocation': [[0, 1.85], [0.42, 2.46], [1.21, 1.85], 2.68, [2.87, 3.65]],
  'winter-gate': [[0, 1.65], [0.74, 2.6], [1.38, 1.8], 2.18, [2.43, 4.3]],
  'wyrm-call': [[0, 1.2], [0.25, 1.53], [0.68, 1.44], 1.42, [1.61, 3.3]],
  'azure-helix': [0],
  'forked-storm': [0],
  'hunting-flame': [0],
  'comet-swarm': [0],
  'tidal-strike': [0, [0.16, 2.85]],
  'forge-hit': [0, 0.17],
  'fault-break': [0, 0.23],
  'vacuum-collapse': [[0, 1.38], 1.02, 1.38],
  'storm-step': [0, [0.045, 0.48], 0.54],
  'jet-start': [0, [0.09, 0.73], 0.88],
  'petal-step': [
    [0, 0.94],
    [0.23, 1.08],
    [1.06, 1.45],
  ],
  'sun-ward': [0, [0.11, 3.75], [3.64, 0.89]],
  overcharge: [[0, 0.43], [0.14, 1.57], 1.65],
  'frost-lock': [0, [0.28, 3.48], 3.56],
  ascend: [
    [0, 1.82],
    [0.72, 2.84],
    [3.23, 2.12],
  ],
  'shadow-arrival': [[0, 1.14], 0.89, 1.19],
  portal: [[0, 1.58], [0.48, 3.35], 3.66],
  'ash-fall': [[0, 6.8]],
  'dust-devil': [[0, 3.65]],
  waypoint: [
    [0, 3.25],
    [2.73, 1.06],
  ],
  treasure: [[0, 2.68], 2.24],
};
export function score(id) {
  return OEM[id].layers.map(({ cue }, i) => {
    const b = beats[id][i];
    return Array.isArray(b) ? { cue, at: b[0], seconds: b[1] } : { cue, at: b };
  });
}
