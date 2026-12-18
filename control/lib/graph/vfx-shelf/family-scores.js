// Cue, native source, relationship, parent clock, lag, lifetime and optional
// seeded lag range. Never attach a guessed landing time to a moving target.
function flight(source, lead, follow, time) {
  return { lead, anchor: 'launch', beats: [
    ['aim', 'look.converge', 'attraction', 'start', 0, 'lead'],
    ['launch', source, 'impulse', 'aim.end', 0],
    ['recoil', follow, 'dissipation', 'launch', .045, time, .012],
  ] };
}

export const familyScores = {
  'moment.sparks': { anchor: 'hit', beats: [
    ['hit', 'moment.sparks', 'impulse', 'start', 0],
    ['haze', 'moment.smoke', 'dissipation', 'hit', .17, null, .025],
  ] },
  'look.ward': { anchor: 'protect', hold: 3.2, beats: [
    ['protect', 'look.ward', 'impulse', 'start', 0, 'hold'],
    ['seam', 'look.ring', 'inheritance', 'protect', .13, .47, .02],
    ['clear', 'look.twinkle', 'dissipation', 'protect.end', 0, .52],
  ] },
  'beam.orb': flight('beam.orb', .21, 'look.flare', .16),
  'look.burst': { anchor: 'open', beats: [
    ['open', 'look.burst', 'impulse', 'start', 0, .42],
    ['edge', 'moment.dust', 'propagation', 'open', .094, null, .016],
  ] },
  'look.glow': { anchor: 'confirm', hold: 2.65, beats: [
    ['idle', 'look.glow', 'suspension', 'start', 0, 'hold'],
    ['confirm', 'look.twinkle', 'impulse', 'idle.end', 0, .52],
    ['echo', 'look.glow', 'dissipation', 'confirm', .21, .6, .025],
  ] },
  'beam.ray': flight('beam.ray', .38, 'look.glow', .27),
  'explosion.blast': { anchor: 'blast', beats: [
    ['blast', 'explosion.blast', 'impulse', 'start', 0],
    ['rim', 'moment.dust', 'propagation', 'blast', .19, null, .023],
    ['plume', 'moment.smoke', 'dissipation', 'rim', .33, null, .045],
  ] },
  'print.heal': { anchor: 'restore', lead: .37, hold: 1.18, beats: [
    ['flow', 'filaments.heal', 'attraction', 'start', 0, 'lead'],
    ['restore', 'print.heal', 'impulse', 'flow.end', 0, 'hold'],
    ['lift', 'body.lift', 'inheritance', 'restore', .12, .79, .03],
    ['settle', 'look.glow', 'dissipation', 'restore.end', 0, .53],
  ] },
  'look.shock': { anchor: 'interrupt', hold: .32, beats: [
    ['interrupt', 'look.shock', 'impulse', 'start', 0, 'hold'],
    ['discharge', 'moment.sparks', 'dissipation', 'interrupt.end', .035, null, .016],
  ] },
  'moment.splash': { anchor: 'contact', hold: 2.38, beats: [
    ['contact', 'moment.splash', 'impulse', 'start', 0],
    ['film', 'look.wet', 'inheritance', 'contact', .12, 'hold', .017],
  ] },
  'wake.spiral': { anchor: 'close', hold: 1.56, beats: [
    ['turn', 'wake.spiral', 'attraction', 'start', 0, 'hold'],
    ['return', 'wake.spiral', 'opposition', 'turn', .32, .78, .04],
    ['close', 'look.converge', 'impulse', 'turn.end', 0, .49],
  ] },
  'beam.barrage': flight('beam.barrage', .44, 'look.flare', .34),
};

// Variants keep their native flight, companions, seeds and per-strand stagger.
for (const [base, variants] of [
  ['beam.orb', ['fireball','serpent','sigil','nova']],
  ['beam.ray', ['laser','braid','lightning']],
  ['beam.barrage', ['itano','itano-laser']],
]) {
  for (const name of variants) {
    const s = familyScores[base];
    familyScores['beam.' + name] = { ...s, beats: s.beats.map(b =>
      b[1] === base ? [b[0], 'beam.' + name, ...b.slice(2)] : b) };
  }
}
