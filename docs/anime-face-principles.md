# The anime face's principles

The anime head (`control/lib/graph/polygonizer/anime-form.js`, its sculpt in `anime-sculpt.js`, its form and styles in
`anime-looks.js` and `anime-styles.js`, its drawings in `anime-drawings.js`) is held to a few principles. Each is built
into the construction where it can be, so a drawing, a style or an operator's word cannot break it by accident; a word
that takes one off is the operator's call. A principle a test holds names the test.

1. **The brow never covers the eye.** Over each eye the brow's bottom stays above the top of its lash band, as the widest
   lid any drawing draws would set it, by sculpt `browClear` of the opening (the head's form wears 0.05). Clearing the
   widest lid, not the lid drawn, keeps a lid's drawing from moving the brow, so the 7G layers still add exactly. Past
   the eye's corners the brow is free. One exception, by design: a drawing whose socket slides the brow (`socket.rise`,
   the squint's squeeze, hero laws 20) brings the brow down with the eye, and clears the lid as it draws it instead; the
   brow still never covers the eye, and the rig's correctives keep every pair's sum exact. Held by `anime-drawings.test.js` (the principles) and swept over every brow, every
   lid, both bases and every style in `anime-drawings.deep.test.js`.
2. **The socket follows the brow.** The eye's recess (sculpt `orbit`) rises from its apex to the middle of the brow as it
   sits at rest, so the brow sits on the socket's rim whatever a style sets its gap to; and as the brow acts (each brow
   drawing, the brow's channel, its lift as the eye shuts) the rim warps with it, faded in above the widest lid's lash
   band so the eye, its lenses and its lash band never move with a brow. Where the warped rim meets the rings a lid's
   drawing moves, the 7G rig carries a corrective per brow over each lid, so a drawn face stays the exact build of its
   drawings. Under hero laws 20 each brow drawing also carries its OWN socket (`anime-sockets.js`, a base table for every
   head): the ridge forward or back over the eye, the socket's upper plane deeper or shallower, its inner end bunched
   (a scowl) or eased (worry), its outer end hooded or lifted, in the same band and moving the brow block whole. Each lid
   drawing that narrows the eye from below (the squint, the smiling eye) carries the socket's lower half: the cheek
   pushed up under the eye, below its lower outline at rest only, so the white and the lenses never move with it. A
   socket is part of its drawing's build, so its target carries it and it snaps with the drawing: animating the brows
   and the lids animates the socket, frame by frame. Held by `anime-sockets.test.js`, and swept in
   `anime-drawings.deep.test.js`.
3. **No line where the form carries it.** The pyramid nose draws no nose line (its shade side's plane is the line); the
   lips are flat (`flatLips`), the mouth drawn on the face, not raised as lips.
4. **The profile reads by its blocks.** The brow, the socket and the cheekbone break the face into planes; the nose points
   up at its tip and stands out past the face, so a side view reads without a line.
5. **No deformation.** Every drawing keeps the head's topology and folds no face, from every angle (the drawings' tests);
   the mouth never leaves its opening.
6. **Drawings snap.** A take is read as drawings held on twos, keyed STEP (`face-acting/anime-read.js`): a brow or a mouth
   changes from one drawing to the next without morphing through the ones between, as the timing of anime draws it.
7. **Casts are lit alike.** A head cast (`anime-styles.js`: Shonen High, the default, and its siblings) is a figure's
   scale and theme, sculpted as an action figure is, the head first and the body after it; never a kind of game. Every
   cast is read in clay under the same light, so any game can field any cast and no game type tags a face. A cast's
   default face is advised nothing by its own bands (`anime-styles.deep.test.js`).

## Modern Anime

Use `{ cast: 'female', head: 'anime', animeStyle: 'modern-anime', look: 'heroine', painterly: true }` for a painted portrait.
For a mesh performance use `{ cast: 'male', head: 'anime', animeStyle: 'modern-anime', look: 'lead', acting: 'full' }`.
Shonen High stays the default. The new cast shares its body and head registration. Both design bases use the same
underlying skull so the look, eye opening and contour controls can be compared directly.

- Newly resolved adult Modern Anime looks pair the heroine with a button nose and tiny accent, the lead with a wedge
  and angular shadow, the rival with a blade and fine stroke, and the stoic with a Roman bridge and longer side plane.
  The last of those four look words wins. Override with `sculpt: { noseShape: 'blade' }` or select `button`, `wedge`,
  `roman`, `pyramid` (previous shape) or `round`. Earlier stored styles retain their original shape.
  The mesh carries the profile. Painted heads add the tip mark, and soft lighting shapes the moving shadow.
  An explicit `nose: { profile, width }` retains its own silhouette and underside.
- Newly resolved adult Modern Anime looks give the heroine a soft `petal` smile, the lead a restrained `confident`
  curve, the rival a wider asymmetric `knowing` smile and the stoic a straight `firm` line.
  Use `sculpt: { mouthShape: 'knowing' }` to select a family independently. Use `'classic'` for the previous
  mouth or `mouthWidth` to adjust the width. Stored styles without the mouth mapping keep the earlier closure.
  With `painterly: true`, the mouth rim clips the upper teeth, cavity and tongue. A short shadow sits under the
  closed lip. Try `expression: { smile: 0.7, open: 0.45 }` for an open smile. The same paint runs in expression
  atlas tiles. Mesh-only heads use the contour and keep their existing mouth material.
- Modern Anime uses `sculpt: { fissureShape: 'leaf-taper' }` or `'hooded-taper'` for a flatter upper lid. The upper curve runs to a high shoulder, then turns down along a short outer wall. The lash follows the shoulder through blinks. Both lower the inner corner and extend the iris toward the nose while keeping the temple edge fixed. Use `'leaf-wall'` or `'hooded-wall'` for the prior shape or `'leaf'` and `'leaf-hooded'` for a rounded return.
  New Modern Anime styles use `sculpt.lidFlat` at 0.55 on these two shapes. It delays the drop toward the nose
  and lets the lash reach full thickness earlier. The lower rim, centre height and outer wall stay fixed.
  Stored styles without this offset use the previous curve.
  Change `face.tilt` to move the corners and `sculpt.lidCover` to change how much of the iris the upper lid hides.
- The modern finish applies the face iris ratio on top of sculpt iris size before clipping. A turned gaze uses
  the same radius as a centred one. Classic lenses keep their existing sizing.
- With `painterly: true`, the `modern-soft` finish traces the upper lid to shade both the white and iris.\n  The lower crescent follows the gaze, the pupil fades toward the iris colour and the two glints differ in size. Setting
  `sculpt.catchlight` to zero suppresses both glints. The painted atlas and full mesh rig are separate paths.
- Painted `modern-soft` heads with a soft, front-facing key also use shaped cheek and jaw steps, a nose shadow
  located from the tip and an approximate fringe shadow projected from the rest locks. The boundaries are baked
  when lighting is resolved. Rebuild the lit pieces for a different key. The source mesh is unchanged, though
  splitting triangles along these boundaries adds shaded pieces.
- A full modern mesh rig exposes seven additional weight vectors in `rig.meta.words`: `suspicious`, `shocked`,
  `focused`, `delighted`, `vulnerable`, `contempt` and `exhausted`. Apply them in the rig's target order.
  These are combinations of existing morphs, separate from the basic four-channel recipe expression names.

### Refined contour and lighting

A newly resolved `modern-anime` style stamps `finish: 'modern-soft'`. A stored `modern` stamp keeps the first
pass. Reapply the style to pick up the new contour and lid weight. The refined jaw eases through the chin
and rounds the underside across the last rings. It uses the same lattice for every expression.

The default modern ridge cuts derive up to three smaller bangs from fringe guides 2, 4 and 6 and a tapered
lock from each front temple guide. Editing a parent guide suppresses its extra lock. Blunt hime cuts, explicit
strand builds, custom shapes, grouped fringes, swept-back bangs and spikes skip the extra set. The secondary
locks use the same fitting and wind paths. Five locks add 560 source triangles at full detail or 320 at play
grade before any curl subdivision. The default character light groups their colours and breaks the highlight
into narrower peaks on the resting head. Set `toon.light.highlight` explicitly
to use a custom highlight instead. The face leans more strongly toward smooth capsule normals and the
painted face adds warmth beneath the eyes and a small graded nose tip. An authored nose keeps its own underside.

The fitted play cap now closes with the same segment count as its top ring on every cast. This fixes the
old 48-to-24 join. Full-size caps still use 48 segments.

### Painted speech and acting

Give a painted Modern Anime look a performance such as
`perform: { line: { beats: [{ at: 0, face: 'neutral', say: 'Maybe we should move before the moon is up.' }], seed: 3 } }`.
The reader keeps A, I, U, E and O distinct. M, B and P close the lips even under a smile.
A sustained beam starts with a closed smile for two frames. A surprised gasp rounds into O,
and a tight mouth under angry brows shows clenched teeth. A smirk can lift either corner.

The painted rig appends the new targets after the existing channel targets. Use
`meta.drawings.articulation` to look up a target by name or `meta.words` for its full weight vector.
For example, `mouth.i` stretches the lips, `mouth.smirkL` raises one corner and `delighted` combines
the beam with closed eyes. Play the exported weights with STEP interpolation. Each mouth uses
one atlas drawing at a time. Older painted looks without a mouth family keep their channel-based tracks.

### Painted brows and lids

New `modern-anime` style records store four brow profiles. Heroine and rival taper at both ends, with a rounder arch on the heroine. Lead keeps a strong incline, while stoic carries a longer, flatter line. The last named look with a profile supplies the brow before the author's sculpt. Older records without the brow table retain their original drawings.

The modern painted rig appends 18 targets after the existing channels. `drawings.upper` maps each brow or lid drawing to its L and R targets. Use one per region at most. The open eye and resting brow need no named target. A blink takes priority over the lid drawing on that side. Use the rig's weights to select the matching brow at full closure.

Try `suspicious` for a one-sided squint, `focused` for inner lid tension, and `vulnerable` for a raised inner brow over a drooping outer lid. The painted rig shares those poses with the mesh rig. Performance tracks carry the two sides separately and preserve the mouth drawing during a blink.

### Gaze in painted performances

New `modern-anime` style records include `gaze: true`. With the painted rig, use `gaze.ahead`, `gaze.left`, `gaze.right`, `gaze.up` or `gaze.down` to hold a direction. `gaze.shock` contracts both pupils. Saved style records without this flag keep the fixed gaze and smaller target set.

The reader takes the stronger of yaw and pitch once the performance reaches six degrees. Both eyes turn together. The paint mask clips each iris, pupil and glint to the white of that eye. Each lid can still close independently. A shut eye always uses its original blink drawing.

Use the rig's weight function to combine gaze with named brows and lids. For a turned eye, supply a named brow or leave it at rest. Numeric brow clips retain their original behavior looking ahead. `drawings.gaze` maps each gaze, side and base eye target (or `open`) to a single replacement target. Switch that target on in place of the original eye target, with STEP interpolation.

Budget for close-ups. The four example rigs grow from 78 to 188 targets, including partial blinks. The largest example uses a 4096 × 4096 atlas. The regular `shonen-high` default stays unchanged.

### Hair silhouettes and reflected light

The modern style stores a cut layer per archetype. Heroine has a longer continuous back edge and a divided fringe. Lead grows six swept locks from the fitted crown. Rival uses three fringe sections with one long point over the brow. Stoic keeps the crown close and wears a shorter fringe.

The cut is applied when the look matches the stored hair family. Naming a replacement family in the hero's hair settings bypasses the cut. Individual hair controls still compose over it. The lead's extra locks use seven rings in close-up and four at play grade. They follow the same wind path as the other locks.

The default modern highlight uses the rest head's height and the key light's azimuth. A soft colour variation under the sharp highlight is interpolated at cel boundaries, keeping the colour attached to the hair in motion. The extra colour uses vertex colours and adds no texture. Renderers reading only flat fills see the cel highlight without the gradient.

### Fine locks

New fitted cuts use `hair.fineLocks: 'sparse'`. Keep the centre return and the two cheek points. The rival's grouped fringe already has a leading point and needs only the two cheek accents. An edit to the parent guide suppresses its accent. All retained locks keep their wind guides and crest lighting.

Use `true` for the full secondary set, including the small crown ridges and outer temple strands. Use `false` to disable the fine-lock pass. Saved boolean settings retain their earlier behaviour. Compared with the full set, the sparse lead, heroine and stoic each drop ten secondary locks, saving 1,120 triangles in close-up or 640 at play grade. The grouped rival drops six, saving 672 or 384 respectively. These counts precede lighting splits.

Check the outline in flat colour before adding detail. The Martial lead keeps twelve large action pieces, including a high diagonal and an opposing point. The Shōnen lead breaks the outline on one side and the rival wears a short, nearly level bob. Fantasy uses a longer fall and staggered cheek lengths. The three stoic cuts differ primarily in the amount of exposed brow.

The outer ridge of each lock carries a tapered highlight. Broad sections use alternating strengths on neighbouring ridges. The weld maps these weights to local vertex IDs in `hairCrest`, so they follow the same vertices through posing and wind. The default modern light interpolates the weights when it cuts a cel boundary. This adds vertex data without another texture.

### Eye drawing studies

Start with `{ head: 'anime', animeStyle: 'modern-anime', look: 'heroine', expression: 'neutral', painterly: true, sculpt: { eyeStyle: 'luminous' } }`.
Change just `eyeStyle` to compare drawings on the same actor.

| Drawing | Opening and stroke | Painted lens |
| --- | --- | --- |
| `baseline` or omitted | Keep the selected sculpt | Keep the selected finish |
| `luminous` | 13% taller, lighter upper line with three outer tips | Faceted lower glow and secondary glint |
| `graphic` | Heavier wing, angular iris and stronger lower rim | Two colour bands, single glint |
| `longline` | 29% lower opening, extended tapered wing | Dark rim and restrained gradient |
| `natural` | 19% lower opening, fine upper lashes and shallower corners on tapered eyes | Radial fibres and a small reflection |
| `ink` | Strong lower contour and shorter wing | Flat iris, solid pupil and no catchlight |
| `shojo` | 31% taller, four upper lash tips and an extended wing | Bright lower iris with two star reflections |

These proportions multiply the resolved sculpt. Existing catchlight suppression still applies. Use `painterly: true` to see the colour treatments. The geometry also works on mesh heads. Gaze, blink, brow and mouth remain independent. Compare against the approved baseline with a neutral expression before evaluating the named look's acting.

### Style and physique

Keep the build, pose and expression fixed when comparing styles. For example, use
`{ cast: 'male', head: 'anime', animeStyle: 'shonen-high', animeBody: 'armstrong', look: 'lead', expression: 'neutral', painterly: true }`
and change only `animeStyle`. The physique is a set of measurements. Character identity comes from the face, hair, look and acting.

New adult style stamps include the following fitting weights for the six named physiques.
The first three columns give the fraction of the distance from the build to the style reference.
The last two multiply the build's arm length and the head scale after the existing head fit.

| Style | Torso, legs and neck length | Shoulders | Limb girth, depth, waist and neck girth | Reach | Head |
| --- | ---: | ---: | ---: | ---: | ---: |
| `z-fighter` | 78% | 22% | 34% | 0.91 | 1.00 |
| `shonen-high` | 85% | 48% | 41% | 0.91 | 0.97 |
| `modern-anime` | 35% | 28% | 21% | 0.90 | 1.12 |

The jaw and cheek volume follow part of the fitted neck's deviation from the reference, capped at a 25% input difference.
The look and author ratios compose after fitting. Changing only the eye drawing leaves the body alone.
The literal `animeBody: 'shonen-high'` keeps its existing proportions. Child faces and styles stored without these weights skip the new fit.
The default martial frame also uses the shorter reach so its home builds remain interchangeable.

### Layered cuts across styles

New `z-fighter`, `shonen-high` and `modern-anime` style records store cut guides for the lead, heroine, rival and stoic looks. The lead's six crown guides follow the fitted skull. The martial cut lifts the crown and groups the bangs. The shōnen cut sweeps a longer fringe to one side. The other three looks share their guide shapes across styles. An explicit replacement family bypasses the matching cut, and `hair: 'none'` still removes it. The fine locks carry their own lighting weights, so using them does not change face shading.

### Cel portraits

New `z-fighter` and `shonen-high` styles select `sculpt.finish: 'cel-taper'`. Use `painterly: true` for the painted eye and character lighting. The finish keeps the existing iris scale, eyelid curves and brow placement. The fringe and cheek shadows follow the light. Their wider cheek boundary and softer edge accommodate the angular jaw. The shadow remains active through a blink.

The heroine, lead, rival and stoic inherit the same named nose and mouth profiles as Modern Anime. Select `sculpt: { finish: 'classic', noseShape: 'pyramid', mouthShape: 'classic' }` for the earlier treatment on a newly resolved adult look. Explicit nose dials retain their own geometry. Previously stored styles keep their saved choices.

The adult jaw blends chin and jaw widths over the lower rings and eases the sides at their final height after the jaw lifts. Both shells round into the same tip as Modern Anime. The adult cheek and temple controls stay independent. Stored `cel` finishes retain the original geometry. Reapply the style to pick up the taper, or select `sculpt: { finish: 'cel' }` to keep the earlier jaw with painted lighting.

### Ears and temple locks

The `modern-soft` and `cel-taper` finishes seat the ear slightly forward and shape a light rim, recessed crescent and raised inner fold on the original ear rings. The `EarFold` group derives its colour from the current six-digit `Skin` swatch unless a palette override is supplied. Ear height and depth still respond to `earLevel` and `earBack`.

The lead and stoic short cuts frame the ear with temple guides 1 and 2. Sweeping the second guide back also tucks its fine lock behind the ear. Longer cuts may cover it. Reapply the style to refresh stored cut guides.

### Profile and silhouette

The refined mouth uses the existing lip line as the centre of its depth relief. Upper and lower lip planes turn back into the chin near the centre of the face. The effect fades across the cheek. Custom nose dials keep their original surface. The named wedge, blade and Roman noses use distinct bridge slopes and returns under the tip.

### Vegetable shapes as accents

For an anime hero with `look: 'lead'`, choose one of these optional hair words. All four use the same fitted fringe and temple guides. The styles still control the underlying cut.

| Hair word | Form | Silhouette decision |
| --- | --- | --- |
| `flare-crown` | 6 carrots | One tall diagonal, a lower counterweight and a staggered fan |
| `razor-sweep` | 7 peppers | A long hooked sweep and a shorter broken edge at the back |
| `comma-wave` | 4 bananas | A broad roll and a curved front tip |
| `ribbon-fall` | 9 peels | A fitted row falling behind the ears with a staggered hem |

Use `hair: ['flare-crown', { shapes: { scale: 0.85 } }]` for a smaller version. Set the main direction and reach first. Keep roots, piece order and counts stable between grades. The play mesh samples each path less densely. A layer's variation is a fixed function of its row and index, so changing the count can change neighbouring locks. Set `vary: 0` for an even row.

For custom additions use `fineLocks: true` with `shapes: { replace: [], ... }`. The empty list retains fitted locks and their lighting. A replacement list still transfers the named regions to the shape builder. Choose one modifier at a time for a predictable silhouette. An explicit hair family continues to override the look's cut.

### Choosing a hair construction

New Shōnen and Fantasy casts use the fitted cut for each look. Martial uses the same rule except for its lead, whose compact action cut takes over the fringe, temples, back and crown together. Its cap and sideburns still follow the head. No new style supplies a signature overlay.

- Use `{ animeStyle: 'z-fighter', look: 'lead', hair: { shapes: false } }` to select the fitted short cut with its part and lock guides.
- Use `hair: 'broku'` to choose the full-size carrot cut explicitly on any register.
- Use `hair: 'bob'` or another family to replace the look’s hairstyle.

The four accent modifiers above remain explicit tools for hand-built combinations. Saved records carrying a legacy signature replay their original geometry. Reapply the style to adopt the new defaults.

### Parting the fringe

Try `hair: { hairline: { split: 0.8 }, part: -0.1, veil: 0.4 }`. The sign of `part` chooses which bank carries the middle lock. A positive `split` opens two sections on long and bob cuts. Increasing it toward 1 fans the guides farther apart at the brow. Zero keeps the original construction. Explicit `fringeGroups` still determine section membership. Blunt hime cuts, swept-back fringes and short spike forms keep their own construction.

Use length and sweep to place a point over one brow or iris. The existing `veil` allowance only affects coverage warnings. Check both turns as well as the front, keeping the opposite eye and the centre of the face readable.

### Fitting the front and choosing short hair

New fitted cast cuts use `hairline.fit: 1`. The falling fringe follows the horizontal sections of the head at its roots, bends and tips. The ridge narrows where it emerges from the cap. The short family's cheek accent follows the same surface around the temple. Values between 0 and 1 blend the guide projection. Zero or omission in a stored recipe preserves the previous outward-only clearance. A lower fit lets a hand-drawn lock stand farther off the forehead. Swept-back, spike and blunt hime guides keep their original construction.

Select a cut with `{ head: 'anime', animeStyle: 'modern-anime', look: 'lead', hair: 'textured-crop' }`. All four words use the fitted short family, clear the ears and shorten the sideburn patch. The cut is independent of the cast.

| Hair word | Main feature |
| --- | --- |
| `crew-cut` | High cropped edge, compact crown |
| `textured-crop` | Broken fringe and short raised points |
| `ivy-league` | Open side part and diagonal front |
| `undercut` | High asymmetric crown and one longer bang |

Use `hair: ['ivy-league', { hairline: { fit: 0.65 } }]` to loosen the front. Check the profile and both three-quarter views after changing a low bang.

### Bell cut

Use `{ head: 'anime', animeStyle: 'modern-anime', look: 'heroine', hair: 'bell-cut' }` for a flared long cut with a continuous brow edge. Seven guides form one closed fringe. The two rear temple guides sweep behind the ear while the forward lock falls beside the cheek.

On grouped bangs, `hairline.blend` rolls the sheet out of the cap and adds shallow, offset valleys at the tips. The soft hair shader also eases the fringe tone toward the cap. The bell cut uses 1. Try `hair: ['bell-cut', { hairline: { blend: 0.8 } }]` for more separation. Zero restores ordinary grouped bangs. A blended fringe paired with a side sweep starting at index 1 also leaves the first temple lock separate. Keep the fit control for how closely the guides follow the forehead.

### Eyeglasses

Use `{ head: 'anime', look: 'heroine', hair: 'bell-cut', headgear: 'roundGlasses' }` on a tiered hero. The other words are `rectangularGlasses`, `halfRimGlasses`, `oversizedGlasses`, `catEyeGlasses` and `browlineGlasses`. Override `palette.EyeFrame` for the main colour or `palette.EyeTrim` for the browline's bridge and lower wire. Set `headgear` to null to take the glasses off.

The neutral eyes determine frame size and spacing. The nose sets the forward clearance and the arms turn back toward the ears. The frame moves with the skull during expressions. The openings are empty to preserve the painted eyes. There is no optical lens or hair displacement. Check side locks and long bangs on both turns.

### Hair fasteners

Append one fastener to a fitted cut. For example, use `hair: ['bell-cut', 'clasp']` with `headgear: 'roundGlasses'`. The last fastener wins. Append `{ fastener: false }` to restore the underlying cut.

| Hair word | Change to the guides | Palette |
| --- | --- | --- |
| `ribbon` | Gather the back into a side tail. A bob gets a shorter tail. The bow shares the tie point, including any authored `sideTail` side and height. | `Ribbon`, `HairTrim` |
| `clasp` | Pull the outer fringe up on the right and sweep that temple behind the ear. | `HairTrim` |
| `hairband` | Lift both outside edges of the fringe and sweep both temples back. | `HairBand` |
| `bandana` | Raise the bangs, compress the side and rear sections under a folded forehead wrap and release the hair above the ears. The knot sits behind the right ear. | `Bandana` |
| `bandana-under` | Leave the bangs over the cloth. The band sits lower on the forehead and gathers the same hair at the nape. Blunt bangs lift slightly to reveal the lower edge. | `Bandana` |

The guide edits happen before section fitting. The hardware follows head pitch and can be hidden separately to inspect the silhouette. Use these with fitted locks. A sculpted cut that replaces a section owns its own outline.

### Gathered hair

An arrangement changes the back and sides of a fitted cut. Start with the cut, choose one arrangement and optionally add one fastener. For example, `hair: ['bell-cut', 'twin-tails', 'ribbon']` puts a bow at each tie. `hair: ['textured-crop', 'topknot']` keeps the short fringe.

| Arrangement | Gathering points and fall |
| --- | --- |
| `high-ponytail` | One crown tie and a raised arch |
| `low-ponytail` | One nape tie with a lower, shorter fall |
| `twin-tails` | Two outward arches behind the ears |
| `half-up` | Upper side sections drawn to one tie above the loose back |
| `high-bun` | One large coil high on the crown |
| `twin-buns` | Two smaller rolls above the temples |
| `topknot` | A compact upright roll with a short projecting end |

The last arrangement wins. Append `{ arrangement: false }` to release it. Fasteners remain independent, so a ribbon alone resumes its usual side tail. An active arrangement takes precedence over the side tail and sculpted shape layers, including action silhouettes. Releasing it restores those choices.

Tail length scales with the cut family and its length control. The hanging sections respond to the hair spine's wind. The bindings use `HairTrim` and stay anchored to the cap. Buns, knots and ribbons remain fixed to the head.

### Fitted hats

Use the existing hero headgear slot with a tiered anime head. For example, `{ head: 'anime', cast: 'female', look: 'heroine', animeStyle: 'modern-anime', hair: ['bell-cut', 'high-ponytail'], headgear: 'baseballCap' }`.

| Headgear word | Shape |
| --- | --- |
| `baseballCap` | Panelled crown with a curved front bill |
| `backwardsCap` | Rear bill, front strap and rear badge |
| `beanie` | Slouched crown and folded ribbed cuff |
| `beret` | Asymmetric soft crown, narrow band and offset pin |

The hat follows the skull and compresses the hair near the rim. Ties move below the hat. Half-up cuts keep the loose back. The fitted scalp takes over from sculpted action clumps, and an over-crown hairband is hidden while the hat is on. Set `headgear: null` to restore the original cut. The hero slot takes one word, so hats and eyewear are alternatives there.

Override `Hat`, `HatTrim`, `HatSeam` or `HatBadge` in the palette. The first two colour the crown and its bill, band or cuff. The last two control cap seams and the enamel pin.

## Chibi and child faces

New structured heroes with `head: 'anime'` use these defaults from hero laws 25.

| Selection | Drawing |
| --- | --- |
| `cast: { pole: 'male', build: 'chibi' }` | Wider cheeks, shorter lower face, lower eyes, larger pupils and highlights |
| `cast: { pole: 'female', build: 'child' }` | More space below the mouth, a softer eye opening and a smaller highlight than chibi |
| `look: 'kid'` | Child drawing with the look's own face, hair, expression and body adjustments. A chibi build keeps its chibi drawing. |

Both builds accept either pole. They share the leaf-shaped lid, button nose and petal mouth. The default cuts are textured crop and bell cut. A named cut replaces the default. Style eye treatments and explicit face, sculpt and hair edits still compose over the drawing. Earlier saves retain their original heads. The build and body rules are unchanged.

### Chibi expressions

Use one expression look at a time, for example `{ head: 'anime', cast: 'chibi', look: 'chibi-joy' }`. To keep a character's existing design, append the expression to its look list, as in `look: ['heroine', 'chibi-smile']`.

| Look | Drawing |
| --- | --- |
| `chibi-joy` | Closed arcs, lifted corners and a wide open laugh |
| `chibi-smile` | Closed arcs and a small closed smile |
| `chibi-puff` | Full lower cheeks and pressed lips |
| `chibi-pout` | Knitted brows and a downturned mouth |

These are authored looks. The rig drives blink, smile, opening and brow as usual. Cheek volume, mouth profile and the closed-lid curve stay with the look during playback. Replace the look to release those shapes. To keep a regular blink on a smiling look, use `sculpt: { lidClosure: 'normal' }`. An explicit `expression` overrides the look's channel values.

### Chibi body proportions

With hero laws 26, a structured chibi on anime proportions stands about 2.2 heads tall in the default cropped and twin-tail examples. The measurement divides standing height including shoes and hair by the vertical span of the face and cranium. Hats, hair, poses and explicit size controls can change it.

Use `{ head: 'anime', cast: 'chibi' }` or `{ head: 'anime', cast: { pole: 'female', build: 'chibi' } }`. The skeleton sets the shorter torso and limbs before clothing and pose fitting. Wider sleeves, short hands and rounded shoes carry the silhouette. The clothed preset keeps cuffs and omits knee patches. The child build retains its longer proportions. Earlier records retain their original bodies.

## Face markings

Give an anime hero a single preset, a custom mark, or an ordered list. Marks enable the painted face. Later entries cover earlier ones. Eyes, brows, nose detail and lips draw above them. Hair and glasses can cover them. The renderer bakes marks into the base texture and the regions used during animation. They add no separate meshes. Use the same field on a direct `animeHead` call.

```js
{
  head: 'anime', cast: 'female', animeStyle: 'modern-anime',
  faceMarks: [
    'cheek-stripes',
    { motif: 'diamond', anchor: 'forehead', colour: '#b73852', scale: 0.8 }
  ]
}
```

Choose combinations deliberately. The style presets leave marks off by default.

| Register | Suggested faceMarks |
| --- | --- |
| Action | `['scar-eye-left', 'scar-cheek']` |
| Supernatural | `['cheek-tattoo', 'jaw-runes']` |
| Fantasy | `['forehead-seal', 'star-dust']` |
| Natural | `['freckles', 'beauty-mark']` |
| Graphic | `['eye-mask', 'beauty-mark']` |
| Chibi | `['cheek-stripes']` |

Other presets include `scar-eye-right`, `scar-cross`, `scar-stitched` and `bridge-band`. Scars and freckles use the skin colour. Tattoos use the ink colour. Supply a custom object to change the colour, size, opacity or placement.

| Control | Values |
| --- | --- |
| motif | slash, cross, stitches, dot, freckles, stripes, mask, band, diamond, seal, sweep, rune, star |
| anchor | eye, under-eye, cheek, temple, bridge, forehead, jaw, chin |
| side | left or right in the front view, both for a reflected pair, centre for the midline. Defaults to the right for paired landmarks. |
| colour | Optional #rrggbb |
| scale | 0.25 to 2, default 1 |
| opacity | 0 to 1, default 1 |

The anchors follow the neutral head, so blinks and speech leave the ink in place. Check large marks in three-quarter view. The painted area ends where the face turns away toward the ears. A hero remake keeps the existing list when omitted. Set `faceMarks: []` or `null` to clear it. Direct edits to `/hero/faceMarks` leave the painted finish enabled after clearing.

## Henshin · on-model appearances

A character owns its named appearances. Store the ordinary hero and a sparse
`henshin` map. Names are local to the character. A game can choose the same
cue for several actors and each supplies its own design.

```json
{
  "head": "anime", "cast": "male", "animeStyle": "modern-anime",
  "hair": "textured-crop", "palette": { "Hair": "#30283e", "Iris": "#527098" },
  "henshin": {
    "awaken": {
      "palette": { "Hair": "#f7bc49", "Iris": "#1bc7a7", "Brow": "#985619" },
      "hair": ["swept-back", "flare-crown"], "sculpt": { "eyeStyle": "graphic" },
      "faceMarks": ["cheek-stripes"], "expression": "determined"
    },
    "eclipse": { "palette": { "Iris": "#fa253d" }, "faceMarks": ["jaw-runes"] }
  }
}
```

Set `/hero/henshinState` to `awaken`, `eclipse` or `base`. Every choice starts
from the stored base. Palette slots and eye/brow sculpt controls merge by key.
A hair arrangement inherits the cut. Naming a hair family replaces the cut.
Omit marks to inherit them, supply the complete list to replace them (include
any permanent scars), or supply `[]` to clear them. A marked set uses painted
faces throughout so the rendering style stays consistent. Body, rig, cast
and head proportions stay with the character.

For a staged reveal, call `henshinPerformance(hero, 'awaken', rig)` from
`anime-henshin.js` with a stored hero and validated rig. Sample in seconds.
Cache the expanded appearance per phase and drive its rig with the returned
pose. On the default 1.8 s take, eye and brow changes and marks land at
0.54 s (out), then the remaining palette, cut and expression land at 1.08 s
(sweep). The swaps are discrete. The optional fourth argument accepts
`{ left: true, seconds: 2 }`. Persist only the chosen selector after the take.
Playing the pose alone leaves the selection untouched.

### Eye effects and skin

Use `eyeEffect` inside a named appearance. A string paints both eyes using
the iris colour as the starting point. An object can specify the accent
colour and side. Side follows the same convention as face marks.

| Motif | Drawing |
| --- | --- |
| `ring` | Bright circle around a dark pupil |
| `slit` | Narrow vertical pupil with a bright inner edge |
| `star` | Four-point highlight |
| `halo` | Fine circle and bright centre on a dark field |
| `flare` | Pale core fading into the iris |

```json
{
  "henshin": {
    "signal": { "eyeEffect": { "motif": "ring", "side": "left", "colour": "#ffdc47" } },
    "tide": {
      "eyeEffect": "slit",
      "palette": { "Skin": "#498b91", "Iris": "#159798", "Sclera": "#211c38" }
    }
  }
}
```

The effect follows the iris and clips to the open lid. It uses painted colour
and casts no light. A set with eye effects enables painted faces throughout.
`Iris`, `Pupil` and `Sclera` are shared palette slots, so omit those overrides
to leave the opposite eye unchanged. Eye effects arrive at the outward reach.
The sweep applies `Skin` across the face, ears, neck and exposed body. Omit
`Skin` to keep the base complexion.

### Progressive activation and form warps

`formWarps` belongs to a named henshin appearance. Each control is a
strength from 0 (unchanged) to 1 (full extension). Omit any unused keys.
For example, the same character can have an ears-only cue and a second cue
that extends the ears further and adds horns.

```json
{
  "henshin": {
    "listen": { "formWarps": { "ears": 0.45 } },
    "eclipse": {
      "formWarps": { "horns": 0.9, "ears": 0.8, "browRidges": 0.7, "chinSpikes": 0.65 },
      "palette": { "Horn": "#e1bfe6", "Skin": "#7781ad", "Iris": "#cb125d" },
      "eyeEffect": "ring",
      "faceMarks": ["cheek-tattoo", "jaw-runes"],
      "hair": ["undercut", "razor-sweep"]
    }
  }
}
```

The head builder works in the unpitched frame before figure scaling.
Horn roots follow the forehead surface, the brow ridges follow eye spacing
and the central chin spike follows the lowest point of the jaw. These are
closed parts attached to the head carrier. `Horn` colours both horns and
the chin spike. Brow ridges use skin. The ear adjustment stretches the upper
ear and its folds together, keeping the lower attachment in place. Hair and
headwear can obscure these details. Check the profile when choosing a cut.

The standard take still switches at two beats. To stage the drawing between
those beats, pass the expanded base palette so inherited colours also blend.

```js
const take = henshinPerformance(hero, 'eclipse', rig, {
  progressive: true, palette: baseRecipe.palette
})
const { phase, hero: drawing, pose } = take.sample(seconds)
```

Cache the expanded drawings by phase within this take. Prebuild them for
playback when possible. Twelve intermediate drawings cover the interval
from reach to sweep, independent of frame rate. Eyes ignite, incoming marks
grow in list order, colours blend, local features grow and the crown lifts.
A matching permanent mark remains intact. At the sweep the final cut and
expression take over. The intermediate records are for rendering only.
Store the final selector, or restore `base` to remove all local changes.
