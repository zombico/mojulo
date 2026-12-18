// Signed turns per transit, or radians per second when the caller supplies
// angular velocity. The smooth transition spans [band-width, band+width].
// These functions are also serialized individually into offline worlds.
export function taijiRate(rate, r, shear, band, width) {
  if (!shear) return rate;
  const u = Math.max(0, Math.min(1, .5 + (r - band) / (2 * width)));
  return rate * (1 + shear * (1 - 2 * u * u * (3 - 2 * u)));
}

// Axis-local coordinates. Positive angles follow the right hand rule.
// Use the caller's axial motion so gravity, buoyancy and timing stay intact.
export function taijiOrbit(x, y, angle, scale = 1) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [(x*c-y*s)*scale, (x*s+y*c)*scale];
}

export const TAIJI_WGSL = `
fn taijiRate(rate:f32, r:f32, shear:f32, band:f32, width:f32)->f32 {
  return rate*(1.-shear*(2.*smoothstep(band-width,band+width,r)-1.));
}
fn taijiOrbit(p:vec2f, angle:f32, scale:f32)->vec2f {
  return (p*cos(angle)+vec2f(-p.y,p.x)*sin(angle))*scale;
}
`;

// Compile a local, time-limited field to the same profile as a short wake.
// Particle counts set the budget. Influence is a separate response multiplier.
export function readTaijiField(field, influence, where) {
  const fail = msg => { throw new Error(where + '.' + msg); };
  if (!field || field.type !== 'taiji') fail('field.type must be taiji');
  const modes = ['spiral','twin','burst','gather'];
  const {type, pattern='spiral', chirality='right', shear=.32, lift=1, radius, ...options} = field;
  if (!modes.includes(pattern)) fail('field.pattern must be spiral, twin, burst or gather');
  if (!['right','left'].includes(chirality)) fail('field.chirality must be right or left');
  for (const key of Object.keys(options))
    if (!['strength','hold','dust','leaves'].includes(key)) fail('field has no option '+key);
  if (!Number.isFinite(shear) || shear<0 || shear>1) fail('field.shear must be 0 to 1');
  if (!Number.isFinite(lift) || lift<0 || lift>2) fail('field.lift must be 0 to 2');
  if (influence !== undefined && (!influence || typeof influence !== 'object' || Array.isArray(influence)))
    fail('influence must be an object');
  if (radius !== undefined && (!Number.isFinite(radius) || radius<1 || radius>8)) fail('field.radius must be 1 to 8');
  const keys = {grass:'plant',cloth:'cloth',water:'water',dust:'dust',leaves:'leaf'};
  const gains = {};
  for (const [key,v] of Object.entries(influence ?? {})) {
    if (!Object.hasOwn(keys,key) || !Number.isFinite(v) || v<0 || v>1)
      fail('influence.'+key+' must name a material and be 0 to 1');
    gains[keys[key]]=v;
  }
  return {spec:{...options,mode:pattern,spin:chirality==='right'?1:-1},shear,lift,gains,...(radius===undefined?{}:{radius})};
}
