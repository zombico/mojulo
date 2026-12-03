/**
 * A painting READ AS FORM — a backdrop's painting (hero-mound.js, terrain-mound.js, tree-line.js, far-things.js) drawn
 * on a gen-7 page, where the frame's grade lifts its values and greys its colour: graded the other way before it is
 * hung, deeper and fuller, so it lands where the same painting lands on a sixth-gen page. A painting on a painted page
 * is untouched.
 *
 *   formGrade(rgba)   in place: every texel (the sky's too: its edge bleeds into the cut) deepened by FORM_GRADE.value and its colour widened by
 *                     FORM_GRADE.chroma, in linear light about its own luminance
 * Pure.
 */
const lin = (u) => { const v = u / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const srgb = (v) => Math.round(255 * (v <= 0.0031308 ? Math.max(0, v) * 12.92 : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055));

/** Measured on the toy hill's backdrop, the same mountain in each era: gen-7 about 6% lighter and greyer. */
export const FORM_GRADE = Object.freeze({ value: 0.86, chroma: 1.35 });

export function formGrade(rgba) {
  const G = FORM_GRADE;
  for (let i = 0; i < rgba.length; i += 4) {
    const c = [lin(rgba[i]), lin(rgba[i + 1]), lin(rgba[i + 2])], Y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    for (let k = 0; k < 3; k++) rgba[i + k] = srgb(Math.max(0, (Y + (c[k] - Y) * G.chroma) * G.value));
  }
  return rgba;
}
/** A painting's data URL, graded as form when its spec says (`form`). */
export function urlOf(p, form, encode) {
  if (!form) return p.url;
  const rgba = formGrade(Uint8Array.from(p.rgba));
  return `data:image/png;base64,${encode(Buffer.from(rgba), p.W, p.H).toString('base64')}`;
}
