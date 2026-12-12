// A one-way upper route on a horizontal run. Distances are in world metres
// relative to the zone's entry. No walls, raycast ground or camera changes.
export function readGantry(value, at) {
  const fail = () => { throw new Error(`side map: ${at}.gantry needs ordered { start, end, rise, fragile? } spans`); };
  if (!Array.isArray(value) || !value.length) fail();
  let last = 0;
  return value.map(p => {
    if (!p || ![p.start, p.end, p.rise].every(Number.isFinite) ||
        p.start < last || p.end - p.start < 1 || p.rise <= 0 ||
        Object.keys(p).some(k => !['start','end','rise','fragile'].includes(k)) ||
        (p.fragile !== undefined && typeof p.fragile !== 'boolean')) fail();
    last = p.end;
    return { start: p.start, end: p.end, rise: p.rise, ...(p.fragile ? { fragile: true } : {}) };
  });
}

const round = n => Math.round(n * 1000) / 1000;
export function layGantry(spans, zone, s, z, rect, floors, stature, moves) {
  const here = floors.filter(f => f.zone === zone && f.role === 'floor');
  let prev;
  return spans.map(({ start, end, rise, fragile }, i) => {
    const s0 = round(s + start), s1 = round(s + end), top = round(z + rise);
    const fail = why => { throw new Error(`side map: zone ${zone} gantry ${i}: ${why}`); };
    if (s1 > rect[1] || top + stature > rect[3]) fail('outside the frame');
    const below = here.filter(f => f.s1 > s0 && f.s0 < s1);
    if (below.some(f => f.z1 + stature + .12 > top)) fail('no headroom underneath');
    if (fragile && !below.some(f => f.s0 <= s0 && f.s1 >= s1)) fail('a fragile span needs a continuous safety floor');
    const lip = here.find(f => f.s0 <= s0 - 1 && f.s1 >= s0);
    if (!prev && !lip) fail('no takeoff floor');
    const up = top - (prev ? prev.top : lip.z1);
    const gap = prev ? s0 - prev.s1 : 0;
    const reach = (moves.dash ?? moves.run).long;
    if (up > moves.run.height * .93 || gap > (up > .1 ? moves.run.long * .66 : reach * .87)) fail('beyond regular reach');
    prev = { s0, s1, top, ...(fragile ? { delay: .82 } : {}) };
    return prev;
  });
}
