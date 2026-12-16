# Iris Vesper

Use `Vesper` for the current character. From `control/` run

```sh
node ../docs/examples/iris-vesper/dress.mjs /tmp/iris Vesper
```

Open `Vesper.html` to orbit the full figure and choose a clip. The matching
`Iris-Vesper.json` contains the hero inputs plus the manifest's `toon` lighting.
The generator separates those before validation. Use `Breeze` for the previous
dress on the same engine. The original `hero.json` is the starting point for
the earlier studies and the costume progression.

Vesper pins hero laws 26 and outfit laws 20. The segmented neck follows the
head in the turn and bow. The fitted slip and silk petal shell opt into
`language.construction = "tailored"`. Their upper panels share a contour,
and both skirts release from the pelvis before the decorative cut. Her stride
and arm carriage stay local to Iris. The common walk solver sets knee lift
and heel timing.

The build also checks the bow at entry, near maximum flexion and on return
with the CPU `poseLayered` lumbar option. This checks finite positions, joint
invariance and movement of both bodices, band and clasp. The standalone HTML
plays the regular skeletal clips without the CPU post-skin correction.

### Greeting

Vesper overrides the stock wave with a 2.6 second clip. The arm comes forward
during the lift. The elbow stays in place during the two strokes while wrist
deviation takes over most of the visible movement. The second stroke is
smaller. The proportions are local to Iris and apply in all poses. The build
samples the raised interval at 26 phases to check wrist and fingertip travel,
elbow drift and hand orientation.

### Elbow rotor

Iris selects `animeElbows: "rotor"`. This adapts the realistic body's gradual
hinge weighting to the existing anime fold. The two independently closed arm
lofts keep their source caps for pins and individual inspection. When
the rims coincide, assembly discards the two internal caps and indexes
both sides of the bend to one ring before smoothing. This keeps the
outline on the silhouette during the wave. Short extra spans on either side carry progressively less
of the fold rotation. The fold pushes out by less during flexion. This keeps
the original joint hierarchy, limb lengths and motion clips.

The option adds local vertices, so rebuild the mesh and skin together.
On an arm with an attachment pinned to a span that would be split, the
generator retains the basic joined fit. The realistic crease bone and the
study's pose-dependent muscle compression are outside this approximation.

### Shoulder study

Choose `reach` in the clip menu to see the right arm reach forward, pull
back and lift overhead in six seconds. Orbit behind the right sleeve to
check the curve from the shoulder blade into the upper arm. To compare
with the previous fit, omit `animeShoulders` and rebuild the same clip.

The shoulder rotation carries the socket and hand with it. Check any
fixed hand contacts when enabling this option. The additional glide
around the ribs affects the blade and its skin weights independently of
the arm path. The sleeve stays pinned to the arm.

### Forearm roll

Use `palm` to isolate a turn from −90 to +85 degrees with the elbow and
fingers held still. Then choose `wave` to see the same mechanics during the
greeting. Omit `animeWrists` and rebuild to compare the original wrist.

The opt-in fit samples one third, two thirds and all of the palm twist
along each forearm. The elbow stays anchored. The palm still controls
flexion, deviation and finger articulation. The glove gets a little
extra room between its two ends so the smoothed forearm stays covered.

For rig authors, `hands[S].rollMarkers` maps extra joints riding the
hand's carrier bone to twist fractions in (0, 1]. Each marker supplies a
bone's auxiliary direction. Keep these markers separate from hand joints.
The existing animation channels and hand targets are unchanged. Bake the
extra bones with the skin when exporting.

### Exposed knee study

From `control/` run

```sh
node ../docs/examples/iris-vesper/dress.mjs /tmp/iris Knee
```

Open `Knee.html` and choose `bend`. Iris wears a fitted training top,
bike shorts and sneakers. Her left foot stays planted while the right
knee bends through 120 degrees. Use `walk` for the normal loaded stride.
The Vesper dress recipe is unchanged.

`animeKnees: true` fits the exposed knee to the existing fold bone.
The thigh and shank stay closed in the source recipe. The assembled
skin replaces their hidden caps with a strip between unequal rings.
Rebuild mesh and skin together. A pin on either span that would be
split keeps the previous geometry on that side. Omit the flag to
compare the same outfit and motion with the previous fit.

### Pelvis study

From `control`, build both views and select the `squat` clip.

```sh
node ../docs/examples/iris-vesper/dress.mjs /tmp/iris PelvisBase
node ../docs/examples/iris-vesper/dress.mjs /tmp/iris Pelvis
```

Both use the knee study's shorts and fitted top, identical foot targets and
a 45° hinge. Only Pelvis enables `animePelvis`. Compare the belt line and
the lower back at half depth and full depth. Check the rear three-quarter
view in `walk` for continuity under alternating support. The fitted shorts
use a shared rim at the seat and leg join. The underlying skin retains its
existing topology. The shared weighting follows the same hip arc on both.
Pins on any of the three shorts panels disable the join.

Pelvis also shares the realistic squat balance. Watch the shin angle and
hip setback in profile. In `walk`, check the forward thigh where the shorts
meet the cuff. The joined panel follows the fitted thigh with extra room
at the back for the deep bend.
