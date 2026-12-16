/**
 * A face's colour as every layered reader takes it: its group's palette colour, else its part's own tint, else the
 * neutral grey. One lookup for the static solid, the shade, the rig pack and the creature's silhouette, so the moving
 * figure and the still one never disagree on a colour again (the rig once lost its palette this way).
 */
export const FACE_FALLBACK = '#8a8f96';
export function faceHex(palette, group, part) {
  if (palette?.[group]) return palette[group];
  // Derive the anime ear recess after skin overrides, including rig recolours.
  if (group === 'EarFold' && /^#[0-9a-f]{6}$/i.test(palette?.Skin)) {
    return '#' + [0.94, 0.76, 0.74].map((w, i) => Math.round(parseInt(palette.Skin.slice(1 + i * 2, 3 + i * 2), 16) * w).toString(16).padStart(2, '0')).join('');
  }
  return part?.tint || FACE_FALLBACK;
}
