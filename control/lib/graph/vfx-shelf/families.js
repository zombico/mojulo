// Editorial order for gameplay reuse. The first member is the recommended
// starting point. Related routes are alternatives, never implicit aliases.
import { registry } from './registry.js';

const families = [
  ['contact', 'Contact', 'Keep the first frame on the hit. Let the material carry the tail.', [
    ['moment.sparks', 'Hard surface or blade clash with a short staggered spray.'],
    ['moment.strike', 'Lightning from above. Branches follow the descending stroke.'],
    ['recipe.forge-hit', 'Metal strike with smoke trailing by 170 ms.'],
    ['moment.flash', 'One brief punctuation behind an existing hit.'],
    ['look.kokusen', 'Accentuate a decisive actor hit.'],
    ['filaments.hit', 'Add fine lines to the actor.'],
    ['sprite.hit', 'Place the hit at a world marker.'],
  ]],
  ['ward', 'Ward', 'Keep the protected silhouette legible. Save bright seams for contact.', [
    ['look.ward', 'Follow the actor with a translucent hex shell.'],
    ['recipe.sun-ward', 'Give a timed buff an entrance, hold and exit.'],
    ['print.ward', 'Add surface detail to an existing shield.'],
    ['filaments.ward', 'Trace an existing shield or mote layer.'],
    ['swirl.ward', 'Mark a fixed perimeter with a ribbon. No shield.'],
    ['sprite.ward', 'Place a ward sign in the scene.'],
  ]],
  ['charge', 'Charge', 'Draw attention inward before release. Reserve the full silhouette for sustained power.', [
    ['look.power-up', 'Wrap the actor for a sustained power state.'],
    ['body.charge', 'Gather a ribbon close to the body.'],
    ['body.power', 'Use just the sweeping body ribbon.'],
    ['aura.power-up', 'Use the nested shells alone.'],
    ['look.converge', 'Pull light toward the actor.'],
    ['filaments.charge', 'Thread a charge through the silhouette.'],
    ['filaments.accumulate', 'Show energy collecting in strokes.'],
    ['filaments.ssj-aura', 'Intensify the outline with fine strokes.'],
    ['sprite.charge', 'Mark a charging prop.'],
    ['sprite.accumulate', 'Gather energy at a fixed point.'],
    ['sprite.ssj-aura', 'Place a high intensity aura.'],
    ['sprite.aura', 'Place a simpler ambient aura.'],
  ]],
  ['shot', 'Projectile', 'Choose the flight path by how the player should dodge.', [
    ['beam.orb', 'Single readable projectile.'],
    ['beam.fireball', 'Give one shot a burning identity.'],
    ['recipe.hunting-flame', 'Bind the fireball to a cast cue.'],
    ['beam.serpent', 'Make lateral motion the warning.'],
    ['beam.sigil', 'Emphasize the casting symbol.'],
    ['beam.nova', 'Use a larger attack accent.'],
  ]],
  ['release', 'Release', 'Expand from the source and clear the center quickly.', [
    ['look.burst', 'Short outward actor accent.'],
    ['aura.burst', 'Release a shell around the body.'],
    ['print.burst', 'Add a graphic accent.'],
    ['wake.burst', 'Push the ground wake outward.'],
    ['field.burst', 'Use the underlying radial field.'],
    ['swirl.flick', 'Finish a gesture with one ribbon.'],
  ]],
  ['travel', 'Movement', 'Keep departure sharp and let the trail describe direction.', [
    ['recipe.storm-step', 'Dust on launch, paired wake and sparks on stop.'],
    ['recipe.petal-step', 'Float through a slower, curling step.'],
    ['recipe.jet-start', 'Ignite an engine and leave smoke after thrust.'],
    ['wake.twin', 'Leave two tracks behind movement.'],
    ['field.twin', 'Use the paired field directly.'],
    ['moment.dust', 'Footfall or landing alone.'],
    ['look.dusty', 'Keep dust on the moving subject.'],
    ['look.wind', 'Carry air movement with the actor.'],
  ]],
  ['signal', 'Signal', 'Keep the idle marker quiet. Spend brightness on confirmation.', [
    ['look.glow', 'Highlight a subject continuously.'],
    ['recipe.waypoint', 'Confirm a navigation marker with a twinkle.'],
    ['recipe.treasure', 'Reward discovery with a firework.'],
    ['look.twinkle', 'Brief confirmation on the subject.'],
    ['look.orbit', 'Keep attention circulating around a target.'],
    ['sprite.beacon', 'Place a persistent landmark.'],
    ['sprite.sparkle', 'Place a small glint.'],
    ['filaments.sparkle', 'Catch light on existing motes.'],
    ['moment.fireworks', 'Celebrate at a point.'],
    ['moment.radiance', 'Light a reveal.'],
  ]],
  ['beam', 'Beam', 'Use a readable axis for aim. Add twists when the cast has time to develop.', [
    ['beam.ray', 'Connect source and target directly.'],
    ['beam.laser', 'Use a technological line.'],
    ['beam.braid', 'Twist strands over one flight path.'],
    ['recipe.azure-helix', 'Reuse the braid with seeded cast binding.'],
    ['beam.lightning', 'Break the axis with an electrical strike.'],
    ['recipe.forked-storm', 'Bind lightning to a cast cue.'],
  ]],
  ['blast', 'Detonation', 'Match the footprint to the event. Keep large plumes away from repeated hits.', [
    ['explosion.blast', 'Point detonation.'],
    ['explosion.pop', 'Small repeated impacts.'],
    ['explosion.comic', 'Graphic punctuation.'],
    ['explosion.chain', 'Several consecutive bursts.'],
    ['explosion.mushroom', 'A large lingering plume.'],
    ['recipe.fault-break', 'Ground blast followed by dust.'],
    ['moment.smoke', 'Aftermath alone.'],
  ]],
  ['restore', 'Recovery', 'Show the direction of transfer before adding ornament.', [
    ['print.heal', 'Draw the healing accent on the actor.'],
    ['filaments.heal', 'Trace recovery on motes.'],
    ['filaments.drain', 'Read the transfer as a loss.'],
    ['filaments.enchant', 'Decorate motes for a buff.'],
    ['sprite.heal', 'Place a recovery source.'],
    ['sprite.drain', 'Mark a draining zone.'],
    ['sprite.enchant', 'Mark an enchanted object.'],
  ]],
  ['shock', 'Shock', 'Keep the electrical interruption brief unless it signals a sustained state.', [
    ['look.shock', 'Interrupt an actor with electricity.'],
    ['recipe.overcharge', 'Burst, hold a shock, then shed sparks.'],
    ['moment.thunder', 'Strike a point.'],
    ['print.shock', 'Use the graphic detail alone.'],
    ['filaments.shock', 'Use the fine electrical strokes alone.'],
  ]],
  ['burn', 'Combustion', 'Separate the instant of ignition from sustained heat and cooling.', [
    ['look.fire', 'Carry flames from the feet to the crown.'],
    ['moment.ignite', 'Cue only the ignition.'],
    ['look.blaze', 'Increase flame presence.'],
    ['look.flare', 'Emphasize the hot source.'],
    ['look.embers', 'Leave residual heat.'],
    ['recipe.ash-fall', 'Hold drifting embers across a longer beat.'],
  ]],
  ['water', 'Water', 'Use the splash for contact and the wet state for its aftermath.', [
    ['moment.splash', 'Single water contact.'],
    ['recipe.tidal-strike', 'Splash, then carry wetness on the actor.'],
    ['look.wet', 'Retain just the wet state.'],
    ['look.steam', 'Let heat meet moisture.'],
    ['look.rain', 'Sustain falling water.'],
  ]],
  ['cold', 'Freeze', 'Make the onset distinct from the duration of the lock.', [
    ['recipe.frost-lock', 'Freeze, sustain frost and vent on release.'],
    ['moment.freeze', 'Mark only the instant of freezing.'],
    ['look.ice', 'Encase the whole figure in a faceted ice shell.'],
    ['look.frost', 'Keep a frosted surface.'],
    ['look.snow', 'Carry drifting snow.'],
  ]],
  ['vortex', 'Vortex', 'Use circulation for an open state and inward motion for closure.', [
    ['wake.spiral', 'Curl a wake at ground level.'],
    ['field.spiral', 'Drive the spiral field directly.'],
    ['look.spiral', 'Attach rotation to the subject.'],
    ['recipe.dust-devil', 'Hold a spiral as a local disturbance.'],
    ['recipe.portal', 'Open a ring, spiral and collapse.'],
    ['look.ring', 'Mark only the boundary.'],
    ['wake.gather', 'Draw a ground wake inward.'],
    ['field.gather', 'Use the gathering field directly.'],
    ['explosion.implode', 'Collapse at a point.'],
    ['recipe.vacuum-collapse', 'Anticipate the implosion and finish dark.'],
    ['moment.eclipse', 'Darken the final beat.'],
  ]],
  ['volley', 'Volley', 'Separate launches enough for the player to read the pattern.', [
    ['beam.barrage', 'Repeat shots on one attack.'],
    ['beam.itano', 'Spread the volley into arcing paths.'],
    ['beam.itano-laser', 'Give the scatter a laser treatment.'],
    ['recipe.comet-swarm', 'Bind a swarm to the weapon cast.'],
  ]],
  ['transform', 'Transformation', 'Build along the body axis and settle into a quieter state.', [
    ['recipe.ascend', 'Gather, wrap the actor and settle to a glow.'],
    ['recipe.shadow-arrival', 'Converge through darkness into smoke.'],
    ['body.lift', 'Carry a ribbon up the actor.'],
    ['swirl.ascent', 'Lift a ribbon from fixed ground.'],
    ['look.rise', 'Use rising motion alone.'],
    ['look.column', 'Emphasize a vertical shaft.'],
    ['look.fall', 'Reverse the vertical emphasis.'],
  ]],
  ['summon', 'Summoning', 'Choose the reveal time first. Leave the last beat clear for the arrival.', [
    ['recipe.solar-invocation', 'Reveal at 2.68 s with a long ember tail.'],
    ['recipe.winter-gate', 'Reveal at 2.18 s and settle into snow.'],
    ['recipe.wyrm-call', 'Accelerate to a blast at 1.42 s.'],
  ]],
];

// Keep summary requests small. A selected family resolves against the live
// registry so consumers retain placement, prerequisites and native routes.
export function rankedEffects(filter = {}) {
  if (!filter || typeof filter !== 'object' || Array.isArray(filter) ||
      Object.entries(filter).some(([k,v]) => k !== 'family' || typeof v !== 'string'))
    throw Error('oem accepts only a family name');
  const rows = filter.family === undefined ? null : new Map(registry().map(row => [row.id, row]));
  const result = [];
  for (const [index, [family, title, note, members]] of families.entries()) {
    if (filter.family !== undefined && family !== filter.family) continue;
    const [id, use] = members[0];
    const summary = { rank: index + 1, family, title, note, base: id, orchestrate: family === 'cold' ? 'look.ice' : id, use, variants: members.length - 1 };
    if (rows) {
      summary.members = members.map(([key, annotation]) => {
        if (!rows.has(key)) throw Error('Unknown VFX member ' + key);
        return { ...rows.get(key), role: key === id ? 'base' : 'variant', use: annotation };
      });
    }
    result.push(summary);
  }
  return result;
}
