export const ROOM_LIGHT = Object.freeze({ at: 2.5, fall: 2, near: 1.1, bounce: 0.2, reach: 1.5 });
/** The most of the light a surface turned from every lamp keeps (the solve's contrast). */
export const CONTRAST_MOST = 0.6;

export function falloff(d, radius, fall = ROOM_LIGHT.fall) {
  const t = 1 - Math.max(d, ROOM_LIGHT.near) / radius;
  return t <= 0 ? 0 : (t * t) ** fall;
}
