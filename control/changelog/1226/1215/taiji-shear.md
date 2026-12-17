### Taiji field study 02 · Differential rotation

Open `control/scripts/webgpu-geocube/taiji-shear.html`. The page starts in
Canvas and upgrades to WebGPU when ready. Use **Track a slice** to see
one group from above. It repeats every six seconds. Pause and drag Shear
to compare spread at fixed height. At zero shear the three columns agree.
Twist changes the reference winding, including its sign.

The three columns share the same paired inlet clouds and axial speed.
Each tracer stays at a constant radius r. Its local turns per transit are

    N(r) = twist * (1 + shear * (1 - 2 * smoothstep(R-w, R+w, r)))

R is 0.285. Uniform rotation uses zero shear. The other columns use
w = 0.18 and 0.036 respectively, giving a fivefold difference in peak
angular speed gradient. At the defaults the limits are 1.98 and 1.02
turns per transit, with 1.50 at R. Shear is a dimensionless amplitude,
not a physical strain rate. The slice follows the central 94% of the
transit in slow motion to keep the ends visible.

The velocity field is steady and prescribed. Tracers have no mutual
coupling, radial transport, viscosity or feedback. Apparent mixing comes
from winding the inlet distribution at different angular speeds.

Append `?check` to read back the WebGPU buffer from overhead and in
profile. The check reconstructs angular speed from projected positions
and tangents, compares it to the JavaScript profile within 0.01 turns
per transit, checks axial speed and finite values, and allows 0.1 logical
pixels of radius discrepancy. Chromium with SwiftShader passed 24,576
samples. Append `?canvas` to force the 12,288-particle fallback.
