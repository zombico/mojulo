# The realistic body: the sliced recipe's contract

The hero door's `form: 'realistic'` re-samples the hero's body onto the FORM FIELD (bone and muscle masses placed from
the rig's joints, summed into one skin) once its plan is a recipe. This page is what the slice produces, so work on
the export, the head, the skin or the dress can be written against it without reading the slice. The contract tests
are in `control/lib/graph/polygonizer/hero-realistic.test.js`; the slice's own in `body-relational.test.js`.

## Where it lives

| Module (`control/lib/graph/polygonizer/`) | What it holds |
|---|---|
| `body-relational.js` | `formSlice(recipe, R, build)`, the orchestration; re-exports the rest |
| `body-relational-builds.js` | `BODY_BUILDS` (norrin, shalla: data), `PHYSIQUES`, `PHYSIQUE_DIALS`, `physique()` |
| `body-relational-field.js` | the distances (`sdEgg`, `sdCone`, `lse`), `bodyFrame`, `bodyField`, `limbField`, `crossing`, `project` |
| `body-relational-resample.js` | `resamplePart`, `ringSlots`, the bind's share mixing, `mirrorPart` |
| `body-relational-feet.js` | the feet: `feetFrame` (the ground, the handover level), `feetFields`, `footPart` (the sock, the toes, the ankle's bind) |
| `body-relational-correctives.js` | `correctiveRest`, `shoulderBlend` |
| `body-relational-envelope.js` | the envelope the segment dress is fitted to (each ring over its hull, hollows filled) |
| `body-relational-map.js` | `bodyPartMap`: each skin point's body part (`BODY_PARTS`) and the muscle most under it |
| `body-relational-vec.js` | the vector helpers |
| `chest-wall.js` | her chest wall, obliques and the balance of ribs to hips (realistic laws 91): `fitChestWall`, `balanceRibsAndHips` |
| `waist-stitch.js` | `fitWaist`: the torso and the pelvis on one shared waist ring |
| `hero-sizing.js` | `heroTape` (the tape measure on the readout), `tankGrade`, `draftTank` |

The door: `control/lib/mcp/tools/layered.js` (`realisticRecipe`, `realisticBuild`, `realisticTune`, `realisticErrors`,
`REALISTIC_LAWS_VERSION`). The eyes lane: `/body-study --form norrin|shalla --physique <word|json>`; the door's own hero
with `--hero '{"form":"realistic", …}'`, coloured by body part with `--map`.

## The record

`hero.form: 'realistic'`, `hero.physique: { from?: 'athletic'|'skinny'|'heavyset'|'jacked', bulk?, tone?, weight?,
height?, laws }` (each dial −1 to 1; a word patched in by path reads as `{ from }`). Its head is the relational head unless `head` names another
(`'landmark'`, `'none'`). The build is the cast's pole's
(`cast: 'male'` → norrin, `'female'` → shalla). The plan is laid out with the hero's tune times the build's. Under
realistic laws 9 the man's hip sockets come in with his narrowed frame (`MALE_HIPS`, `withHipSpan` on the rig before the
slice reads it): the build narrows the shoulders, and on the heroic cast's hips every male physique had read a woman's
waist to hip from behind and in profile. The tune's `hips` widens the pelvis's girth only, never the sockets. The
kit and the cloth are made by the rules in [garment-principles.md](garment-principles.md#the-kit-as-pieces-the-cloth-as-it-folds-realistic-laws-8).

## The recipe

- **Re-sampled parts:** `torso`, `neck`, `pelvis`, `upperArmR/L`, `foreArmR/L`, `thighR/L`, `shankR/L`, `footR/L`,
  `toesR/L`. Each is a
  closed part with `slots = ringSlots(N)` (`'front'`, `s01R` … down the right, `'back'`, … `s01L`; N = 48 round the male
  torso, 64 the female, 32 the neck, 24 the arms and the shank (32 under realistic laws 4, as the thigh: the knee's
  ring is shared), 32 the thigh, 72 the foot, 64 the toes) and stations whose `u` keeps the authored
  address: an integer station is `st<k>`, a fractional one `st<a>_st<b>_<mmm>` (`mmm` the fraction in thousandths, three
  digits; the authored plan's own fractional ids are in hundredths, `st1_st2_50`). `slotT` is dropped. The left limb is
  the right's mirror, slot for slot (R ↔ L). The bind's blends are per slot (`<station>.<slot>`).
- **Removed parts:** `pectoralR/L`, `bustR/L` (the field carries their form). Their rig joints and bones stay.
- **The feet:** the foot a sock, its station ids `st0` (a level ring a little over the handover level, `0.25 W` over the
  ankle's joint, inside the shank's skin) … down the ankle, round the heel and on to past the toe base (inside the
  toes), its front slot the leg's front turning to the foot's top; the toes in planes along the toe line from inside
  the foot to the big toe's tip. The soles flat on the authored shoe's lowest point (the ground the gaits plant). The
  foot's points near the shank's skin or over the level carry the shank's own shares, the toe base a hinge band (the
  foot's bone and the toes', no fold). Their `group` is the shoe's (`Shoes`) still.
- **The hinges (realistic laws 4):** the knee and the elbow are stitched. The upper segment's last ring and the lower's
  first are one ring at the joint's plane, the same points, so the two shells are one surface and the shading welds
  across it (`formSlice` `stitch`). Before laws 4 the two overlapped across the plane, the upper's skin tucked inside
  past it.
- **Kept authored:** the head, the hands. Under realistic laws 18 the hands and their joints are sized to the body about
  the wrist (`build.handsTo`, `body-relational-builds.js` `HAND_SIZE`): the hand's length, the wrist to the middle
  finger's tip, 0.11 of the stature (the head's top over the soles), and its breadth across the knuckles a man's 0.0507
  or a woman's 0.0473 of it, each by its own factor; a physique's bulk over both (`build.hands`). Before laws 18 the
  authored hand stood at about 0.087 of the stature, narrow, and only bulk scaled it.
- **Rig additions:** joints `scapulaAcr<S>`, `scapulaSup<S>`, `scapulaInf<S>`, bone `scapula<S>`; the folds
  `shoulderFold<S>`, `kneeCrease<S>`, `elbowCrease<S>` with their bones; `foreArm<S>` gains `parent: 'upperArm<S>'`.
  At most four influences a vertex, as everywhere.
- **Dials:** the authored dials' station blends extended to the new stations by `u`.

## A face of its own (realistic laws 19)

A hero minted under realistic laws 19 wears its face's own colours and a woman's face reads as a woman's:

- **Its colours dressed.** A dressed hero's palette is rebuilt from its plan's, which carried the default hair; the colours
  the face's layers wear (the hair, the brows, the lashes, a beard: `faceTones`) are laid back over it, the operator's own
  palette over all. Before, every hero in an outfit had the same dark brown hair and brows.
- **Its eyes.** The iris is its ancestry's: a colour word off the ancestry's eye list (`egocube/ancestry.js` `eyes`, on a
  stream of its own: `epidermis/dermal-looks.js` `ancestryIris`, `IRIS_HEX`), where every realistic face had one blue-grey.
- **Its skin's seams joined.** A face of the head's skin across two islands of its atlas (the lips' cut, the nostrils'),
  or with a corner the chart has no sample for, is painted as the skin beside it (`dermal-texture.js` `faceUVs` `joined`,
  the recipe's `hairClip.seams`), where it took the page's white texel. The head's `hairClip` now reaches a dressed hero
  too. (A grey stipple under the lower lip, which reads as stubble on a woman, is NOT this: it is neither the skin's paint
  nor the mouth's cup, and is still open.)
- **A woman's face.** `face-compose.js` `POLE_19`: the female pole's eyes larger (wider; their opening kept, a taller one stretched the blink), the nose smaller and finer,
  the jaw narrower with its corner higher, the chin smaller and softer, the lower face shorter, the brow ridge flatter, the
  lips fuller; `FACE_SEX_WEIGHTS_19`, her bold shapes rarer (a square outline, a strong chin, deep-set eyes, a heavy brow, a
  classical nose) and her refined ones likelier; `FACE_SEX_LEAN`, her character rolled leaning soft and delicate, the
  whole plane still reached. `composeFace({ laws })` reads them; a hero minted before composes as it did.

## Her abdomen (realistic laws 20)

Under realistic laws 20 a woman's belly is flat and carries a navel (`body-relational-builds.js` `FLAT_BELLY`, applied by
the door to her build after its physique, so a heavier woman keeps her belly): the belly's mass shallower front to back;
the rectus's three segments a third as proud (a toned front, not a six-pack) and its lower sheet nearly flush; the seat's
taper (the heart's point under the navel) set back and flatter, and the seat's lobes trimmed at their front alone (their
back edge, the seat behind, where it was); the navel a dimple of about 8 mm radius on her frame, which the skin's rings,
a centimetre apart, carry (the 2.5 mm dimple before fell between them). A woman minted under laws 1 to 19 keeps her body.

## A head and a neck of one's own (realistic laws 21)

Under realistic laws 21 a person's head and neck are their own (`body-relational-builds.js` `HEAD_NECK`, `fitNeck`;
`layered.js` `headNeckOf`): the head's size (±4 %, the mean of two dice) and the neck's length (±8 %) rolled off the face's
seed on their own dice and laid on the build's tune (`head`, `neck`), so two people of one stature no longer share one
head; the neck's width scaled with the head's (its masses × the head's scale × the face's skull breadth over its sex's
pole's), so a broad head stands on a broader neck; a physique's growth of the neck held to 1.1 of its own and the fat
layer faded out by the neck's middle (`neckFat`), so a heavyset neck is thick at its root, about 0.85 of the head's width
under the jaw, where laws 1 to 20 stood it wider than the head (45 cm round a woman's, 50 a man's). The head's height is
still fitted to the authored head's (hero-relational-head.js `fitOf`), which the tune now sizes per person.

Open: a blink's worst-stretched lid edge (hero-lid-roll.test.js, a line of 4) is sensitive to the face and to the
skin's net (a fixed cell over a head of another size). Laws 19 raised the count of edges stretched past twice on some
faces (75 to 83 against about 40), and under laws 21 the test's own face reads 4.5 at its worst edge (laws 20: 3.6). The
test holds the laws it was written under; the blink on a face of today's laws is not yet held to it.

On the head as it stands, the laws-20 woman's blink has a pinch about a millimetre across at the lower lid's margin: two
short edges (0.35 and 0.64 mm) stretched 7.5 and 4.1 times. The skin between the two margins is shared between the lids
(`hero-relational-head.js` `oneSkinFollow`), and there two points that near take shares of the upper lid's turn 2.5 mm
apart. The number is the net's, not the face's: it reads 3.6 to 7.5 as unrelated words of the head change (the nose, the
forehead), and 4.7 at the base face's eye width. Her case is held to the band of edges past twice and to an unswung inner
corner until that share is smooth across the margin; the laws-18 hero is still held to the worst edge as well.

## The male base (realistic laws 22)

Under realistic laws 22 a man's head starts from the MALE BASE (`hero-relational-head.js` `HEAD_BASE.male`), the default
head as the operator's eyes approved it on the field renders (`/head-study --field`). The base keeps three things:

- its relations: the pole's, with the laws' own laid on (the raised ear, the even face, the squint's squeeze and the
  lateral periorbital fill);
- its tune: the wave solved for exactly those relations;
- its calipers on the field: g-op 195.3, eu-eu 152.6, zy-zy 137.2, go-go 110, n-gn 118.7, n-sn 56.1, al-al 37.6 and
  sn-prn 19.7 mm; the cephalic index 78.1, facial 86.5, jaw 80.2 and nasal 67.

A man with no face wears the base whole (`layered.js` `relationalHeadOn`, `base`). Under laws 10 to 21 he wore
`HEAD_TUNES.male`, which was solved before the even face, so his jaw came out 1.4 mm narrower and his nose's base 1.7 mm
wider than his relations name.

Rolled faces are still offsets over the base (`face-compose.js` composes the pole's relations plus the face's). The
face's fit (`withFaceFit`) is solved over the relations the laws lay on it (`faceFitRelations`), the head it is drawn
as, so a composed face meets its proportions; under laws 1 to 21 it was solved over the face's own relations alone. A
face with no fit of its own, or a stale one, wears the base's tune.

Held by tests: `hero-relational-head.test.js` pins the calipers, and a change that moves them fails there. Re-pin only
knowing every man minted under laws 22 moves with it. `hero-relational-head.deep.test.js` holds the tune to the solver.
The FEMALE BASE (`HEAD_BASE.female`) is built from a reference the operator chose for the mouth and the cheek. It moves
her pole over `POLE_19`'s by `POLE_22` (`face-compose.js`), and its entry is written by its own solve: the relations, the
tune and the calipers together. The changes:

- the mouth finer, in proportion to her face (1.75 times the nose's base across), with a thin upper lip over a fuller
  lower one;
- the chin broader and rounder;
- the nose more prominent;
- the cheek's fullness kept, so the face does not read gaunt, with its lower arm less bowed out, so the outer bump
  between the cheekbone and the jaw is softer;
- the eye 3 mm forward, its frame with it, while the brow and the bridge stay (`radix` 0.035), and the inner corner's
  pocket closed (`innerClose` 0.02), so no dark wedge stands between the white of the eye and the corner;
- the mounds beside the mouth's corner flatter, through the `midfaceFlat` relation (`head-relational.js`
  `MIDFACE_FLAT`; absent, nothing changes).

A slice attribution found that at the corner's height, 30 to 40 mm out from the midline, the cheek's fold and the
nasolabial pad each carry a quarter to a third of the skin, and the cheek's balloon under 3 %. So the cheek dials do not
reach that mound; `midfaceFlat` thins those two masses and sets them back.

A woman's face rolled under laws 22 is rolled over `POLE_22`, and every key of her pole is carried. Under laws 19 to 21 a
key that no shape moved fell back to the old pole's value: `POLE_19`'s masseter was dropped from some faces that way.

### The rolls centred on the bases

Under laws 22 each sex's base is the average face its rolls vary around (`face-compose.js` `ROLL_CENTRE_22`). Before,
the shapes' picks leaned one way: most women drew the apple or the full cheek, so the average woman's cheek sat about
0.1 fuller than her base's, and a man's lower cheek about 0.1 less bowed than his. Now a rolled face's offsets are
measured from their mean, which has three parts:

- the shapes: their mean pull per sex, pooled over the base buckets (the buckets with an ancestry) as the picks fall,
  times the mean of a shape's share and the beauty's scale;
- the nose axis: its short and long sides are not mirror images, so a nose rolled about 0 pulled the nose smaller on
  average. The axis now has its own centre (`noseAxisCentre`);
- the proportions: their dice were centred already.

A bucket keeps what is its people's: its own offsets (`base`), its nose's mean and its weights' lean. Pooled, the
buckets sit about the base, and each sits where its people do. The lid channels a shape sets are not offsets and are
not centred. No die changes, so a seed keeps its picks; only the relations move. Under laws 21 and before, nothing is
centred.

Held by tests: `face-compose.test.js` checks a face against the same face under laws 21, and
`face-compose.deep.test.js` holds the table to the sampler and the rolled average to the base.

## Her chest wall and waist (realistic laws 91)

A woman minted under laws 91 has her trunk fitted once more after the shoulders, before any clothing copies its
rings (`chest-wall.js`, called from the door's `relationalHeadWorn`). `fitChestWall` sets the side of the rib cage
between the armpit and the lower ribs, spreads the shoulder correctives' pull down that side, keeping the fold at the front of the armpit on the rib side of
the joint and letting it go as the arm reaches overhead, eases the short turn from under the breast into the ribs (`softenLowerChest`) and lays
the oblique's line from the side ribs toward the front of the waist, fading as the build carries weight
(`fitObliques`). `balanceRibsAndHips` then broadens the turn at the waist and rounds the crest of the hip, moving the
torso, the pelvis and both thighs sideways by the same amount so their shared points stay together. Last,
`fitWaist(…, 0, true)` joins the torso and the pelvis on one waist ring for a build that carries no weight (a heavier
build was already joined under laws 89), keeping the navel's hollow. Lengths are taken from the body's own shoulder
span, rib width and hip width, never from a fixed size. A man's body is unchanged by laws 91, and so is every hero
minted before: `physique.laws` is stamped at creation and an older record keeps its number.

Held by tests: `chest-wall.test.js`, `waist-stitch.test.js`.

## The tape on the readout

The hero readout (`heroReadout` in `layered.js`) carries `sizing` for a realistic or anime hero that is neither a
statue nor a beast-kin: `{ unit: 'cm', tape, tank }`. `tape` is `heroTape(mesh, rig)`: a taut tape round the trunk at
rest (a convex wrap of the torso, the pelvis and the thighs, so it spans the sternum and leaves out the arms, the hair
and everything worn), read at the bust, the waist and the hip as `girth`, each one's `drop` below the base of the neck,
the `length` to the hip and the shoulder `crest` (its half width and its drop). The bust is read at the bust's own tip
where the rig has one, and otherwise at the fullest girth between the lower ribs and the pectoral, short of the armpit.
The waist is the narrowest girth in its band, the hip the fullest. `tank` is `tankGrade(tape)`: each girth graded on its
own to the next 4 cm with at least 4 cm of room, as `code` (bust-waist-hip), `finished` and `ease`. It is a measurement
to design clothes against, not a fit: nothing in the outfit compiler reads it yet. `draftTank` drafts a sleeveless
top's front and back from the same tape (`pattern-slopers.js`); nothing calls it yet. The cotton study
(`scripts/figure-cotton/`) shows the grade beside its figures.

Held by tests: `hero-sizing.test.js`.

## The correctives

`recipe.correctives`: a list of `{ id, driver: { joint, to, from, full }, d }`.

- `d` maps a point id (`<part>/<station>.<slot>`, the compiled mesh's `pointIds`) to an offset `[dx, dy, dz]` in metres
  at REST, at full weight.
- The weight is a smoothstep of the driver bone's raise (`joint` → `to`, the angle from the trunk's down, `navel` from
  `neckHub`) between `from` and `full` degrees.
- They are summed onto the rest before skinning: `correctiveRest(mesh, recipe, nodes)`. That is an engine's morph
  target (a blend shape) driven by the raise.
- Today, per side: `pauldronBag`, `pauldronCap`, `pauldronDeltoid` (torso and upper arm), `shoulderLevel`,
  `shoulderOverhead` (torso).
- **The clothes carry them** (`layered.js`). A garment copied ring for ring from a body segment takes that segment's
  offsets, slot for slot (`garmentCorrectives`). Under realistic laws 17 the tailor's own cloth does too (its merged
  tubes, a coat's `_body` and `_arm<S>`, a second skin): each of its points moves as the skin nearest it moves, its few
  nearest skin points' offsets weighted by nearness, those a corrective leaves still counting as still
  (`carriedCorrectives`). Before, a raised arm pushed the shoulder's skin out through a coat. Its test
  (`body-relational-carry.test.js`) counts what a pose brings into view of what the coat covers at rest: an arm raised
  overhead shows under half of it.

## One skin on the page (realistic laws 17)

A World page draws a hero as rigid parts by default: one mesh a bone, each vertex carried by its one strongest bone
(`controllable/index.js` `__makeRigGroup`). At every joint neighbouring triangles go to different bones and step
apart, and layers of cloth a few millimetres off each other cross there in rows of teeth (the sawtooth along a
coat's hem, its armholes, a rolled cuff). A realistic hero minted under laws 17 is drawn as ONE SKIN
(`world-scene.js` `heroFigure` says `skinParts`): each part a skinned mesh on one skeleton, every corner carried by
the bones it is weighed to, as an engine's export is. The page's bank keeps its parts' bones and weights, welded with
their corners where a part is welded (`pageFigures`), and each part keeps what it drew as a rigid mesh (its paint, its
normals, its face, the cast rig's light). A weapon or a shield rides its bone as before, as does a body a fight breaks
apart, a page with the toon ink's hull or a headset's hands. A hero minted before, as it was, byte for byte.

## The relief (realistic laws 5)

A hero minted under realistic laws 5 carries its head's relief to an engine. The one skin is its field netted and
quadric-simplified; the lit skinned GLB (`export_model { skinned: true, lit: true }`, and the engine packs under their
lit option) bakes the field's own normal into a tangent-space normal map on the skin's atlas (the base colour's UVs) and
writes it as the figure material's `normalTexture`, each vertex's `TANGENT` beside its `NORMAL`
(`epidermis/dermal-relief.js` over `polygonizer/normal-bake.js`). The field is rebuilt from the recipe: the head's own
(`headFit`), joined to the neck's column, whose rings above the seam the fit keeps (`headFit.column`, laws 5 only); each
ear its own. The map's size follows the skin's rung (512 texels across the head's page, 256 at L1, 128 at L0). Only
the head (`headSkin`, `earR`, `earL`) is baked: every other texel is flat, so the body, the hands and what the hero
wears shade by their vertex normals as before. A hero minted under laws 4 or earlier, an unlit export and the World
page carry none (the page's fills are unlit). Godot, Unity's glTFast and Blender read the map as they import the GLB;
the Unreal importer binds it to its lit master (`M_MojuloLitCloth`; an import before it made `M_MojuloLitRelief`, left
as it was).

## The clothes' relief (realistic laws 13)

A hero minted under realistic laws 13 carries its clothes' surface to an engine too (`epidermis/cloth-relief.js`). On
the same lit skinned export each garment's tube is unrolled onto a cloth page of the skin's atlas, under the strands
(around it by its rings' own arc, from its back so the wrap is out of sight, along it by its middles' path, in metres),
and a height baked there: creases where the body bends (an elbow's crook, behind the knee, the hip's lap, the armpit, the
cloth stacked at a wrist and broken at an ankle), seams (a limb's inner seam and a leg's outseam, a trunk's side seams,
an outer layer's centre back), hems, leather's wear, the cloth's grain and a knit's rib, each its cloth's (`CLOTHS`: the
cloth the outer names, else the outfit's language by its layer, else the group's: leather shoes and belts, rubber soles,
steel buckles, brass, horn buttons, a silk tie). It is read into the figure's normal map beside the head's, the faces'
tangents from their own UVs, and into an ORM map (occlusion, roughness, metalness: the GLB's `metallicRoughnessTexture`
and `occlusionTexture`, the skin's texels the export's own roughness), so leather is satin over its creases, wool dull,
a buckle metal. The hard goods too small to chart lie on their cloth's swatch, flat, carrying its ORM alone. Every
feature is at least a texel and a half wide at the skin's rung (a texel 2 mm at L2, 4 at L1, 8 at L0). The recipe is
laws 12's: a hero minted before, an unlit export and the page carry none, byte-identical. Godot binds the ORM as it
imports the GLB; the Unreal master takes it as its `OrmTex`.

The clothes have depth too: a PARALLAX depth map (white the surface, black `CLOTH_DEPTH` under it, every texel no
cloth's white, so the skin never shifts) rides the GLB as a texture its figure material's extras name (`mojulo.relief`:
its index, its depth, the UVs a metre spans across and along the atlas, which is not square), and a reader that knows it
marches the figure's map UVs into it along the view: Unreal's master (`HeightTex`, `ParallaxDepth`, `ParallaxPerM`, a
custom `ParallaxUV` node) and `/hero-live`'s viewer. A
reader that knows none of it draws the normal map alone.

A layer names what it is made of and worked in (the outfit language's `cloth` and `pattern`, on the top, the bottom, the
outer and the waistcoat). A knit (`cloth: 'knit'`) is stockinette: its stitches in columns down the garment (a sweater's
lines), each a V of two legs of round yarn with a ply's twist; a cable knit (`cable`) ropes crossing down it between purl
channels; a knit's island is baked at half the page's texel so a stitch reads. A pattern (`herringbone`, `houndstooth`,
`plaid`, `gingham`, `pinstripe`, `chalkstripe`, `corduroy`, `quilted`, `waffle`, `tweed`, each `{ kind, scale, contrast }`
too) is laid round and along the tube: its relief into the normal map and the depth, its colour into the base colour's
cloth page as a grey the cloth's own colour is multiplied by (a motif can only darken its ground: the ground is the
palette's), a colour weave made as it is woven (warp and weft coloured by their order, the 2/2 twill showing one or the
other). The tube is unrolled from the point of each ring that faces straight back, found between its slots, and each
slot's share of the turn eased along the tube, so a stripe runs straight down past the folds the tailor laid in the
rings. Lapels, ties and belts are charted as ribbons (their cloth and their pattern, no seams). A garment painted on the
skin (`fit: 'skin'`) is the skin's page's, and carries none of it yet; nor does a hat, which the outfit has no word for.
A pattern of lines (`plaid`, `gingham`, the stripes) bends across the front of a fitted top: it is measured round each
ring from the back and along by the ring, so where the girth changes between the waist and the bust the lines drift,
and they dip where a ring dips. A pattern with no lines (`tweed`) is the one to show there for now; measuring the front
from its own centre and the rows by height is not done yet.

## Not yet

The correctives ride the skinned GLB (`scene-gltf.js` `addSkinnedRigFigure`, when the export asks for blend shapes as
it does for the face): one sparse morph target per corrective after the face's, named by its id, its weight baked at
each clip key (`addCorrectiveWeights`), its driver (the joint, the bone, the angles) in `mesh.extras.correctives` for an
engine that would drive it. No engine drives them yet: a pose an engine makes itself (its own animation, IK) gets no
correctives, and Unity, Blender and USD carry no blend shapes of their own (Unity takes the GLB). The skin is a UV-mapped
atlas (`heroSkinPaint`, the body's page over the head's, TEXCOORD_0 under the base colour). It wears its dress (an outfit card, the words, a stylism, the loose words), armour, kits, paint, and
the footwear, handwear and plating libraries (docs/garment-principles.md, docs/plating.md). It carves as a statue (one
material, no skin, the realistic head's own parts going with a lost head, a bust without the arms' stumps). `detail`
is refused: it is the authored body's own clothing, fitted to its rings, and an outfit dresses this body. A panel, a cape and a hood are the authored kernel's, hung
over the tailor's cloth (their `over`). Under outfit laws 2 (and the hero laws 23) a tailored skirt that names its cloth
hangs on the realistic register's strings from its first ring (`hero-cloth.js` `tailoredSkirts`), its bodice and hips
on their skin, so a stride carries it clear of the legs; the cape sways on six stiff strings rooted below the hanging
hand (`CAPE_FROM` of the way from the knee to the hip), its upper part on its skin. A skirt's hem work is a thread in
peaks over a rule lying on the skirt (`body-relational-wear.js` `hemMotif`), and a medallion's chain, bail and pendant
are laid on what is worn (`layNecklaces`) instead of being read as belts round the waist. A cloak takes the arm by a
wider reach (`capeArm`), so the cloth behind a swinging arm goes back with it; a mantle's shoulder is rounded and its hem
rolled; a draped hood is eased round (`hoodRound`), worn down a cowl gathered at the nape in its lining's shade; a shell
worn on a body segment (a clasp, a bracer, a satchel) rides the tailor's cloth on it. The circlet and the hats are built
on the relational head (`headgear/realistic.js`, hero laws 23): a band traced round the skull over the hair with a gem
pinned at its front, or a crown fitted over the hair (each meridian bridged, then cleared crest by crest) with its ribbon,
a brim, and the wizard's cone; one part a colour, pinned to the head's skin where the head bone alone carries it. The
hair is kept under them. The great helm (`greatHelm`) is the one that shuts the head in: such a crown with no brim, its
band low at the nape, set flush on a plate wrapped all the way round from the brow to under the chin (held flat across
the face, the ears inside it), a dark slit across the eyes and a brass bar down from it; the face is never seen. A
gameworld hero wears it, and armour, from its adornment page's `wear` (`gameworld/adornment.js`). It depicts adults: a child or chibi cast asked of it is that cast's stylized
figure instead, its colours keyed the same.

The relational head (`head: 'relational'`, `hero-relational-head.js`) replaces the landmark head's parts with its own.
Under realistic laws 2 (a hero minted now) it is ONE SKIN (`hero-one-skin.js`): the head's field netted whole
(`skin-net.js`), globes and ears left out, joined to the neck and cut off on the neck's seam ring (every seam point a
point of its rim), simplified with the eyes, the nose and the mouth keeping more of the faces. It is one layer-1 mesh
part, `headSkin`, bound per point: the seam's blend easing up to the jaw's share. The lips are cut exactly on their
line, the upper lip the head's and the lower the jaw's, each turned in along the cut, with a closed `mouth` bag behind
them. Each globe is its own closed part (`globeR`, `globeL`: rings about its gaze, the pupil's and the iris's edges
rings of their own), and the ears are as below. The hair, the brows, the lashes, the beard and the piercings are pinned
to the skin's faces. Under laws 10 the scalp's hair is LOCKS in one colour over a solid shell
(`control/lib/graph/epidermis/hair-locks.js`): the groom's guides gathered and lofted as tapered, grooved tubes, the
face's `stylize` their register. Over the scalp each flow wraps round the head at its own height, the higher-rooted
flows the outer, so they shingle and never stand off as chords. A long lock's points below the head ride the neck and the
torso, and it falls outside the shoulders. The face's hair takes the same register (`lockStrands`): a beard is its coat
sculpted to where its hairs stand, a full beard's chin hangs as flows out of it, and each brow and each half of the
moustache is a band, one mass along it with the dial's strokes on it. Hair clipped under 4 mm (a fade's foot, a stubble)
is the skin's paint, the hair's colour by the share its length covers (`dermal-map.js` `CLIPPER`); where the face grows
a beard, the sideburn holds the beard's length up into the scalp. Under laws 10 the ear sits at the canon, its top at
the brow line and its lobule at the nose's base (`head-relational.js` `EAR_RAISE`). The overlap principle (`hair-score.js` `overlapHair`) holds the scalp hidden except in the splits. Its face rig moves the rest skin's own points per action (`oneSkinFollow`): the muscles' beads
carry the face, and the lids turn about the globe's centre as far as the eye rig's margins moved. Under laws 11 the
lids rest on the globes (`head-relational-eye.js` `SEAT`, the fit's `seat`): within a reach of the margins the skin is
cut back to the lid shell over the globe and rolls out of it into the cheek and up to the crease, so no tunnel stands
between a margin and the eye. Above the crease the fold rises to the brow as a pad, steep out of the crease and near
upright under the brow, so a light from above reaches it; the brow's arc and its ties hang lower; a deep-set eye (its
globe, lids and lashes) comes forward a share of the way toward the nose's tip, short of the glabella; the lower
lashes root on the margin's front, shorter. Everything that rebuilds the head from its fit (the bake, the hair, the
face rig) reads the same seated head. Under laws 14 the face's hair is drawn as a game draws it (the recipe's
`faceHairPaint`): each brow hair of the groom a stroke in the head's page (`epidermis/dermal-brow.js`), the band
thinning at its head and tail, with the lash line's dark band along each margin; the lashes a ribbon of alpha cards
textured from their own strip of the atlas (`hair-strands.js` `LASH_PAGE`); a beard a coat over the skin textured with
the hair's streaks, its points sharing the skin page's coordinates; the scalp painted the hair's colour under the locks,
the hairline stopping at its edge, and the locks textured from a strip of their own (`LOCK_PAGE`), their tips kept off
the skin. The cards are a primitive of their own with a MASK material (`alphaBox`), the body opaque, and the default
heroes are held to a game's budget of triangles, vertices, atlas and materials (`hero-budget.e2e.test.js`). Under laws
12 the mouth has TEETH (`hero-one-skin.js` `teeth`): the bag behind the
lips is cut open at its front into a cup facing in, and in it the head's own dentition (`head-relational.js` `DENTITION`,
each crown a tube along its vajra, the front ones blades) on the head bone above and the jaw's below, and the tongue on
the jaw's; their colours are the palette's `Teeth`, `TeethShade` and `Tongue`. Toward each corner the lips' share of the
jaw eases to a half (`lens`): shut, the cut's two sides are one point, and bound wholly to their bones they tore apart
along the whole cut, the mouth opening as a box; now the corner moves half the jaw's way, down and back along its arc,
and the mouth opens as an almond. Under laws 1 the head
is in pieces, each sampled from the direction that sees it: `cranium` and `jaw` (rays from one centre inside the head, on the head's
bare field, three head slots to a neck slot, sharing the mouth's ring; the neck ends on their seam ring), let down
under the face; over them `visage` (rings about the mouth cast along the face's look: the lips, the cheeks, the chin,
the brow), `nose` and `eyeR/L` (rings following the nose's outline and each eye's opening: the wings' creases and the
lids' margins run along them; the eyes painted Sclera, Iris, Pupil), each sunk under the next where they hand over (the
eyes over the nose over the visage over the cranium), and `earR/L` (a tube up each ear on the ear's own field). The
rig's `jawHinge` and `jawTip` move to the head's condyles and gnathion. Every head part's stations carry `normals` (each
point's unit gradient of its field at rest), which the shading takes in place of the facets' (`authoredNormals`); the lower face (the jaw part, the visage under
the lips' line) is bound to the jaw. Its face rides an export as morph targets (`relational-face-rig.js`: a blink, one eye's, a smile, a brow raised and
lowered, its inner ends lifted (worried), the eyes wide and squinted, each the head rebuilt at its fit with one of its
own actions; what is pinned to the face carried by the skin under it, the brows' cards whole), weighed by the western
expression channels and their eye looks (`humanoid-head.js` `EYE_LOOKS`); the World page plays no face morphs yet.
In the one skin a lid's weight and turn are smoothed over the skin's own neighbours (`SKIN_FOLLOW.smooth`), so a
blink shuts the lid as one sheet. The lips stretch as the
jaw opens.

The face over the relational head is composed (`face-compose.js` `composeFace`): its ancestry's bucket (`FACE_BUCKETS`)
sets the population's mean as offsets over the sex's pole, then the rolls. The East and North Asian eye
(`EAST_ASIAN_EYE`) is wider and less tall, its height taken off the lower lid; its tilt turns about the pupil
(`tiltPivot`), so a lifted outer corner leaves the iris even between the lids; the globe sits toward the inner corner
(`globeShift`), the white running out to the temple; the flesh is TENTED from the low nasal root over the inner corner
(`tent`, `MEDIAL_TENT`, held from the lid space's cut), the fold being that skin in place of the lid's epicanthic roll;
the lids close at both corners just past the globe (`innerClose`, `outerClose`), where the corner fill ends, set back to
the face (`COVER_CLOSED`), so no bean stands at the eye's side; and the root and the brow sit back to the eye (the
nasion ~6 mm ahead of the cornea). Each of these is 0 or absent on every other face, which renders as before.
