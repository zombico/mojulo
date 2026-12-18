// Production is opt-in. Package-only recipes keep their native game camera and HUD.
export const productionKeys = ['direction','commentary','highlights','crowd'];
export const directed = b => !!b && productionKeys.some(k => b[k] !== undefined);

export function readProduction(b, fail) {
  if (!directed(b)) return;
  if (b.direction !== undefined && !['realistic','anime','arcade'].includes(b.direction)) fail('broadcast.direction is realistic, anime or arcade');
  if (b.crowd !== undefined && !['adaptive','still'].includes(b.crowd)) fail('broadcast.crowd is adaptive or still');
  if (b.highlights !== undefined && typeof b.highlights !== 'boolean') fail('broadcast.highlights is boolean');
  const c=b.commentary;
  if (c !== undefined && typeof c !== 'boolean' &&
      (!c || Object.keys(c).length!==1 || !c.voice || Object.keys(c.voice).length!==1 ||
       typeof c.voice.ref!=='string' || !/^[A-Za-z0-9_-]{1,64}$/.test(c.voice.ref))) {
    fail('broadcast.commentary is boolean or { voice: { ref } }');
  }
}

export function exhibitionOnly(spec, supported, fail) {
  if (!directed(spec.broadcast)) return;
  if (!supported) fail('directed coverage supports track, tennis, soccer and holo chess');
  if (spec.players !== 0) fail('directed coverage requires players: 0 (an exhibition)');
  if (spec.venue===false || spec.venue?.bowl===false) fail('directed coverage needs a venue with a bowl');
}
