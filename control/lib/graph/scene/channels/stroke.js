// Width is the full luminous stroke in CSS pixels. Keep the authored radius
// for close shots. For subpixel detail preserve first-order integrated alpha
// (width times coverage), including the fading tips of triangular strokes.
export function strokeRule(camera, canvas, settings = {}, reduced = false) {
  const rule = { radius: 0, gain: 1, offset: 0, wraps: 3, begin, sample, pixels };
  let depth, focal, minimum, intensity, variation, deform, phase, time;
  function begin(t) {
    const height = canvas?.clientHeight || canvas?.height || 720;
    focal = height * .5 * Math.abs(camera.projectionMatrix?.elements[5] ?? 1);
    depth = camera.isOrthographicCamera ? null : camera.matrixWorldInverse?.elements;
    minimum = settings.strokePx ?? 1.35;
    intensity = settings.strokeGain ?? 1;
    variation = settings.variation ?? .18;
    deform = settings.deform ?? .14;
    phase = ((Math.imul(settings.strokeSeed ?? 1, 2654435761) >>> 0) / 4294967296) * Math.PI * 2;
    time = reduced ? 0 : t;
    rule.wraps = Math.round(settings.wraps ?? 3);
  }
  function pixels(p) {
    return depth ? focal / Math.max(.001, -(depth[2]*p.x + depth[6]*p.y + depth[10]*p.z + depth[14])) : focal;
  }
  // No allocations in the vertex loop. Each lane has a continuous phase.
  // All passes of the same beam use the same lane and reference radius.
  function sample(p, radius, u, lane, reference = radius, core = 1) {
    const edge = u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI*u);
    const a = phase + lane*2.399963;
    const wave = Math.sin(9*u + a - time*2.4)*.68 + Math.sin(17*u - 2*a + time*1.7)*.32;
    const natural = Math.max(0, radius*(1 + variation*.45*wave*edge));
    rule.radius = natural > 1e-9 ? Math.max(natural, minimum/(2*core*pixels(p))) : 0;
    rule.offset = edge ? reference*deform*edge*wave : 0;
    rule.gain = rule.radius ? intensity*natural/rule.radius : 0;
    return rule;
  }
  return rule;
}

// Channel scripts also run standalone in the inspector.
export const strokeSource = '(' + strokeRule.toString() + ')(camera,' +
  '(typeof renderer === "undefined" ? null : renderer.domElement),' +
  '(typeof __mojParticles === "undefined" ? {} : __mojParticles),' +
  'window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches)';
