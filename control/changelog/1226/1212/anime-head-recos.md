### Modern Anime heads

The opt-in `modern-anime` cast adds tapered facial contours, high outer eyelids and graded irises. Painted faces take their shadows from the light direction, nose tip and fringe silhouette. The default ridge cuts add smaller tapered locks along the fringe and temples. Secondary locks follow the wind settings and use fewer segments at play grade. The default cast stays `shonen-high`.

Modern painted mouths keep the five spoken vowels, closed consonants and left or right smirks in performance tracks. Sustained open smiles begin with a closed smile. The atlas also includes a clench, a shout and a rounded gasp.

New modern painted faces carry independent left and right brow and eyelid drawings through speech and acting. The four looks have distinct resting brows. Large face textures widen when the original layout exceeds 4096 pixels in height.

New modern painted rigs follow the performance's gaze during speech. The eyes turn together, blink independently and contract their pupils in shock. Older style records retain the smaller fixed-gaze rig.

Modern anime hairstyles now use cut-specific fringe and crown guides, a softer highlight across the locks, and a continuous back edge on the long and bob cuts. The lead's six additional crown locks use fewer rings at play grade.

Modern cuts add finer crown and temple locks, a split at the side tips and highlights that follow each ridge. Set `hair.fineLocks` to `false` for the previous cut.

Modern Anime eyes now carry the upper lash farther across the iris before curving down to the inner corner. New styles use a `lidFlat` offset of 0.55 on both tapered openings and ease the male brow incline by seven degrees. Older style records retain their previous curve and brow angle.

Anime heads can select a luminous, graphic or longline eye drawing with `sculpt.eyeStyle`. The painted iris follows the lens, and the lash tips use the existing lid vertices. Omit the control or choose `baseline` for the original drawing.

Three more `sculpt.eyeStyle` choices extend the anime eye drawings. Choose `natural` for fine lashes, `ink` for a flat iris without reflections or `shojo` for taller eyes with star highlights.

New adult martial, Shonen High and Modern Anime styles fit named physiques to the style's proportions before applying look and author edits. Jaw and cheek volume respond to the fitted neck. The default martial frame also has shorter arms. Previously stored style records keep their proportions.

New Z-Fighter and Shonen High lead, heroine, rival and stoic looks share the layered hair and ridge highlights of Modern Anime. The martial lead wears a lifted crown and the Shonen High lead a longer swept fringe. Their face geometry stays independent of the hair finish.

The painted Z-Fighter and Shonen High heads now use cel lighting across the cheek, jaw and fringe, with a lash shadow and a lower iris reflection. Their original face contours and eye openings remain in place. The four named adult looks also carry nose and mouth profiles.

New Z-Fighter and Shonen High heads ease from the cheek through the jaw into a rounded chin tip. Saved cel heads retain their original contour.

Refined anime heads now carry a sculpted fold and a skin-relative ear shadow. The lead and stoic short cuts part around the ear across all three styles.

Refined the side profile of named noses and lips. Added four optional hair modifiers built from carrots, peppers, bananas and peels. Explicit additive shapes can retain the fine locks, highlights and ear framing of the base cut.

New Z-Fighter, Shonen High and Modern Anime cuts carry a rising fan, broken sweep and layered fall respectively. Stored cuts and explicit hair choices retain priority.

- Added optional `hairline.split` and parted the signature fringes across all three registers. Rival cuts now allow one lock to cross an iris. Coverage checks still protect the other eye and face centre.

- Separated fitted cuts from action hair. Only the Martial lead defaults to a complete carrot cut. Earlier signatures still replay on saved casts.

- Reduced the fitted cuts to two or three secondary locks, varied the crown, hem and fringe across registers, and simplified the Martial lead from sixteen to twelve spikes. Use `hair.fineLocks: true` for the full secondary set.

- Fit falling bangs to the forehead and narrow the roots into the cap. Added `crew-cut`, `textured-crop`, `ivy-league` and `undercut` to the fitted short family.

- Added the fitted `bell-cut` and optional `hairline.blend` for a continuous crown-to-brow surface with small breaks at the tips.

- Added six open eyeglass frames to anime headgear. Each frame uses the neutral face landmarks and stays rigid through blinks.

Added three optional anime hair moves. `ribbon` gathers a side tail, `clasp` pins one temple and `hairband` sweeps back both sides. Each works independently of glasses. Use `hair: ['bell-cut', 'hairband']` or append `{ fastener: false }` to release the hair.

Added the shared `bandana` hair move for male and female anime cuts. Combine it with a fitted cut such as `hair: ["textured-crop", "bandana"]` or `hair: ["bell-cut", "bandana"]`.

Use `hair: ["bell-cut", "bandana-under"]` to wear the wrap beneath the bangs. The existing `bandana` move still lifts them away from the face.

Added seven arrangements for fitted anime cuts. High and low ponytails, twin tails and half-up falls use the existing hair wind solver. High buns, twin buns and topknots use a rolled section. Ribbons follow each gathering point. Use `hair: ['bell-cut', 'twin-tails', 'ribbon']` or append `{ arrangement: false }` to release the arrangement.

Fitted hats now use the anime hero's headgear slot. Choose `baseballCap`, `backwardsCap`, `beanie` or `beret`. The crown compresses the hair and lowers high ties while worn. Removing the hat restores the original arrangement.

Hero laws 25 gives new anime chibi and child builds distinct face proportions, modern eyes, fitted bangs and shorter nose profiles. The `kid` look uses the younger drawing too. Older saves keep their original faces.

Added four expression looks for anime heroes — `chibi-joy`, `chibi-smile`, `chibi-puff` and `chibi-pout`. The face rig now rebuilds chibi and child heads at their worn scale for both mesh and painted expressions.

Hero laws 26 gives anime chibis a compact body around 2.2 heads tall, shorter limbs, broader hands and rounded shoes. The clothed preset drops knee patches on these short legs. Child builds and earlier records keep their proportions.

Anime heroes now accept `faceMarks` for scars, freckles, beauty marks, ink and face paint. Combine presets and custom marks on facial landmarks. The painted face keeps them under the expression drawings during blinks and speech.

### On-model henshin

Anime heroes can carry named appearances in `henshin`. Change `henshinState`
to select one or restore `base`. The optional performance helper stages the
eyes and marks at the outward reach and the remaining changes at the sweep.

Five iris motifs follow gaze and eyelids on one or both eyes. The timed
reveal pairs them with the existing whole-body Skin palette change.

Optional progressive henshin takes stage the eyes, markings, palette and
crown lift between reach and sweep. Named appearances can grow horns,
brow ridges and a chin spike or stretch the original ears with `formWarps`.
