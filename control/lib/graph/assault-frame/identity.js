// Visual identity belongs to the frame. Pilot, allegiance and combat stats belong to the entity.
// Keep this data-only module safe to splice into the page kernel. See docs/mech-identity.md.
const freeze = Object.freeze;
export const FRAME_PROFILES = freeze({
  survey: freeze({ shoulder: 1, left: 1, rack: 0, bands: 1 }),
  command: freeze({ shoulder: 1.22, left: 1.24, rack: 1, bands: 2 }),
  pursuit: freeze({ shoulder: 0.92, left: 1, rack: 0.56, bands: 0 }),
  bulwark: freeze({ shoulder: 1.48, left: 1, rack: 0, bands: 2 }),
});

// Named paint also serves the unit builder. Light hulls hold against space,
// saturated underplates hold against dust, optics remain a separate channel.
export const FRAME_LIVERIES = freeze({
  foundry: freeze({ paint: '#38495d', paint2: '#202936', trim: '#ff8726', glow: '#80efff', stencil: '#f2eee3' }),
  signal: freeze({ paint: '#e32940', paint2: '#641a2d', trim: '#f4eddd', glow: '#80efff', stencil: '#fff8ec' }),
  cobalt: freeze({ paint: '#edead9', paint2: '#2164da', trim: '#2164da', glow: '#ffb52d', stencil: '#192939' }),
});

export function readFrameProfile(profile, at = 'frame') {
  if (profile === undefined) return {};
  if (typeof profile !== 'string' || !Object.hasOwn(FRAME_PROFILES, profile)) {
    throw new Error(`${at}.profile is one of ${Object.keys(FRAME_PROFILES).join(', ')}`);
  }
  return { profile };
}

export function unitLivery(name, at = 'unit') {
  if (typeof name !== 'string' || !Object.hasOwn(FRAME_LIVERIES, name)) {
    throw new Error(`${at}.livery is one of ${Object.keys(FRAME_LIVERIES).join(', ')}`);
  }
  const p = FRAME_LIVERIES[name];
  return { hull: p.paint, hull2: p.paint2, accent: p.trim, sensor: p.glow };
}
