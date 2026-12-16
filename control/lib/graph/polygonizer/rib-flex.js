// Sagittal lower-rib study, in the same Z-up frame as lumbarHipPose.
// Apply after lumbar placement, before global torso lean. Use upper=true
// for arms, head and other attachments regardless of their rest height.
export function ribFlex(hip, span, radians, tissue = false) {
  const start = hip[2] + 1.25 * span;
  const length = 0.7 * span;
  const axis = -0.16 * span;
  const flex = Math.max(0, Math.min(radians, Math.PI / 12));
  if (!flex) return (_, local) => local;
  const radius = length / flex;
  return (rest, local, upper = false) => {
    const t = upper ? 1 : Math.min(1, (rest[2] - start) / length);
    if (t <= 0) return local;
    const angle = t * flex, c = Math.cos(angle), s = Math.sin(angle);
    const depth = local[2] - start - t * length;
    // Rotate the trunk rigidly above a short constant-length arc. The
    // anterior wall shortens, while the posterior wall follows the outer arc.
    const bulge = tissue ? (4 * t * (1 - t)) ** 2 * flex / (Math.PI / 12) : 0;
    const y = local[1] - axis;
    const wall = y + span * bulge * (0.055 * Math.max(0, y / span) - 0.018);
    return [
      local[0] * (1 + 0.085 * bulge),
      axis + 2 * radius * Math.sin(angle / 2) ** 2 + c * wall + s * depth,
      start + radius * s - s * wall + c * depth,
    ];
  };
}
