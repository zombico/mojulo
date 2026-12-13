---
{
  "id": "animal",
  "name": "Animal",
  "family": "creature",
  "entry": "create_character",
  "summary": "Mint a four-legged or bipedal ANIMAL — the figure system's animal realm: the same armature as the human protoform with the spine reoriented horizontal, as a bare archetype body or a dressed species recipe.",
  "when": "Reach for this on framing like 'a wolf / a horse / a deer with antlers / a lion / make me a dog / a T. rex / a bird / a four-legged creature / an animal I can 3D print / show me a fox from the side' — and for ARTHROPODS: 'a bee / a beetle / a spider / a crab / a scorpion / a centipede / a butterfly / any bug'."
}
---

Add `surface: "natural-v1"` to a moving fauna species, for example `{ species: "salmon", motion: "swim", surface: "natural-v1" }`. The family selects the material, including feathers, scales, fur and shell plates. The animated preview and skinned GLB carry the finish. Static views retain the base palette. Requires plain fauna without setting, catStyle, statue, mutation or world coat. Bugs use a separate registry.

For a domestic dog, try `{ species: "dog", dogStyle: "corgi" }`. Choose `corgi`, `goldenRetriever`, `husky`, `dachshund`, `borderCollie`, `beagle`, `shiba` or `germanShepherd`. Each includes its own proportions, sculpted head and body, rounded paws, natural fur and a walking rig. Use `motion: ["walk", "trot", "alert", "relax", "sleep", "eat"]` for the full set of demo clips. View coat markings in the animated preview or skinned GLB. Omit mutation, setting, world coat and statue.

For a house cat, try `{ species: "houseCat", catStyle: "calico" }`. Choose `calico`, `tuxedo`, `sealPoint`, `blue`, `silverTabby`, `ginger`, `midnight` or `snow`. Each includes sculpted features, rounded paws and a painted walking rig. Override motion with another supported clip or use `surface: "vertex-v1"` for a simpler coat. View the markings in the animated preview or skinned GLB. Omit setting, mutation, statue and world coat.

Use `{ species: "horse", body: "sculpted", motion: "walk" }` for shaped shoulders, chest, neck, waist and thighs. During motion, the shoulders and hips follow the stride and bent elbows and knees keep their shape. This works on horizontal quadrupeds in the canine, feline, equine, cervid, giraffid, bovid, ursine, pachyderm, suid, procyonid, rodent, leporid, monotreme and mustelid families (except meerkat), plus ceratopsians, hadrosaurs, sauropods and thyreophorans. Combine with supported face, paw or coat options. Omit body for ooze or stylism.
Other families also accept `body: "sculpted"`. Try `{ species: "gecko", body: "sculpted", motion: "walk" }` for splayed toes or `{ species: "octopus", body: "sculpted", motion: "swim" }` for bending arms. This option also shapes crocodilians, snakes and other lizards, frogs and toads, fish and rays, cetaceans, seals and walruses, other cephalopods, primates and sloths, theropods, pterosaurs, plesiosaurs, kangaroos, wallabies, emperor penguins and ostriches. The recipe inherits its family anatomy. Fingers and toes follow their palm or foot. Swimming fins follow the stroke, and cephalopod motion adds two joints per arm or tentacle.

With a sculpted quadruped body, try `motion: { behaviors: ["eat", "relax"], keys: 16 }` for feeding and rest. Compatible lower jaws follow feeding cycles. Separate ears twitch at rest.
With sculpted body and face, use `motion: { behaviors: ["alert", "relax", "sleep", "eat"], keys: 32 }` for blinks, gaze shifts, closed sleeping eyes and a downward feeding gaze. Alert glances lead the head turn, ears swivel independently and elephant and mammoth trunks sway during alert and rest. The controls are baked into the rig for compatible eyelids.

For a winter wolf, use `{ species: "wolf", coat: "winter", motion: "walk" }`. This includes the sculpted face and a rigged coat. Omit motion for a still. Use the same coat for `fox`, `lynx` or `brownBear`. Winter replaces the world palette and includes paw details. It does not combine with ooze or stylism.
For a moving house cat or animal in a winter coat, add `surface: "vertex-v1"` for gradients or `surface: "painted-v1"` for brushwork and tabby markings on the cat. Example `{ species: "houseCat", motion: "walk", surface: "painted-v1" }`. These profiles target the plain animated rig and skinned GLB. Omit setting, mutations and statue. Static views retain the base palette.


Use `paws: "rounded"` for four toes per paw on canines, felines and leporids or five on ursines and mustelids. Omit it for winter coats. For a tabby try `{ species: "houseCat", face: "sculpted", paws: "rounded", motion: "walk", surface: "painted-v1" }`.

For a sculpted mammal face, add `face: "sculpted"` to the animal spec for canines, felines, ursines, cervids, mustelids, pachyderms, bovids, rodents, leporids, horses, donkeys and zebras. This keeps the jawOpen dial, motion and world coat. Omit face for the original head or when using ooze or stylism.

Try `{ species: "wolf", face: "sculpted", expression: "curiosity" }`. Choose `curiosity`, `fear`, `aggression`, `contentment` or `fatigue`. Omit `expression` for neutral. These poses also work with dogStyle, catStyle and winter coats. Each pose sets the resting face. Add `body: "sculpted"` and `motion: ["alert","relax"]` for animated glances and blinks.

Mint an ANIMAL — a real quadruped or biped, standing, balanced and grounded, rendered to a sketch. This is the animal REALM of the figure system, not a separate creature generator: it is the SAME manji armature the human figure rides, with the spine reoriented HORIZONTAL, so the flesh model, the proto-skull, the proto-foot, the coat pelage and the mesher are all shared with the human protoform. Reach for it on framing like "a wolf", "a horse", "a deer with antlers", "make me a dog", "a four-legged creature", "a T. rex".

Persisted with kind `animal` — a RECIPE, not a render: `{ archetype, opts, view, elev, crop }` regenerated by the kernel on every read. This is a render you look at: mint it, open the URL (or rasterize the SVG) to SEE it, then adjust knobs. **Iterate in place with `update_sketch` on the same ref** — do not re-mint to change a knob.

For an ARTHROPOD (insect, spider, scorpion, crab, woodlouse, centipede, millipede) see "Arthropods" at the end: they
are assembled from shared parts, not taken from a species list.

For a stylized, invented, non-anatomical creature (a part-graph of bars and lathes), reach for the `manji-tree` kind instead. This kind is for animals with a real skeleton's proportions.

## The two doors

The difference is the BODY MODEL.

- **`species`** — a built real animal: a watertight RING PLAN from its family's tables (`lib/graph/fauna/`), minted as kind `layered` with the plan stored beside the recipe. Tune it in place with `/plan/...` patches or `/dials/<name>`; figure-body `opts` do not apply to it. This is what you want when the ask names a real animal. **The roster is the `animals` card** (every species by the name people say, and the asked-for animals not built yet with the species that stands in); each species has an entry card `animal/<id>` (its size, stance, source and starter spec) and each family a hub `animal/<family>`. A common name mints too (`'cat'`, `'grizzly'`, `'a penguin'`): the result's `resolved_from` says what it was resolved from. An asked-for animal not built yet is refused with its stand-in named.
- **`archetype`** — the bare body on the cheap OVERLAP path: each bone, joint and skull is its own ring-stack shell, depth-sorted, with `opts` knobs on top. Reads as a clear silhouette in a fraction of the time, but shows seams and carries a separate loose jaw. The lineup / fast-iteration door, and the only door for dinosaurs today (`theropod` / `raptor` / `sauropod`).

Pass `species` alone or `archetype` alone. Both together keeps the older hand-tuned figure body for the legacy species ids (an explicit archetype overrides the species' own frame).

## Motion — a species that moves

`motion` (species only) binds the minted solid to its species' skeleton and carries its GAITS as animation clips:
`true` for every gait the species has, a word or a list for some (`'trot'`, `['walk', 'gallop']`), `{ keys }` for
frames per stride (default 24). The words are the `MOVES` line of the species' entry card; an unknown one is refused
with the species' own list. Each clip is one stride in place, at its own pace (a walk slower than a gallop, an elephant
slower than a fox), from the family's biomechanics: footfall order, how long each foot is down, the spine's flex or
wave, the head and tail. The World page previews the clips; `export_model { clips: '_all', skinned: true }` writes a
skinned GLB with them. Without `motion` the solid is still. Wings flap in a `fly`
gait but the wing surface rides its root bone rigidly for now.

BEHAVIORS ride the same field: `relax`, `alert`, `eat`, `sleep`, each one loop in place, named for its word and done
the species' own way (the `DOES` line of its entry card: a sheep relaxes lying folded and chewing the cud, a horse
dozes on its feet, a raccoon sits up, an otter eats floating on its back). Mix them with gaits (`['walk', 'relax']`),
or `{ behaviors: 'all' }` for every one it does; naming behaviors and no gaits carries no gait. Another way from its
repertoire: `{ behaviors: ['relax'], variants: { relax: 'curl' } }`. A floating behavior's water surface is the
ground's level. A behavior the species is not posed doing yet is refused, naming the ones it is.
REACTIONS ride it too, on any body with legs: `flinch` (dropped low on bent legs, the head thrown up, back to the
stand), `fall` (onto its side, gathering speed) and `rise` (back up onto its feet), each a one-shot between poses its own
body solves (`['walk', 'trot', 'flinch', 'fall', 'rise']`, or `{ reactions: 'all' }`). A legless body takes them on its
own coil: it rears back into its strike coil to flinch and falls laid out flat; a swimmer has none yet.
The STRIKE is the blow it deals: `'strike'` among the words, or `{ strike: { startup, active, recovery } }` at its
attack's timing (frames at 60 Hz; a jab's by default), one clip named `strike`. A body on legs crouches, head down
(the telegraph), then springs a fifth of its length forward; a legless one rears into its coil and darts. The result
says its `seconds` and the `blow` window, the share of the clip where the hit lands. A swimmer has none yet.
Its other WAYS at a foe ride beside it, each a clip of its name: `snap` (barely gathered, a quick bite an eighth of its
length out), `maul` (reared up and brought down low and far: a body on legs only), `roar` (up tall, the head high,
held) and `channel` (hunkered low, the head down and still, held long: a power gathered); words in the list or `{ strikes: { snap: true, maul: { startup, active, recovery } } }`. A party battle's beast
is made with all it has, played in turn.

## The maker door — a NEW fish or snake from parameters

Bodies that parameterize to many animals have species-free MAKERS (`lib/graph/fauna/makers/`). `spec: { maker, params }` builds a watertight ring plan from the maker's params over its family table and mints it like a `species` (kind `layered`, tune with `/plan/...`). Every param is optional (defaults: a generic salmon-shaped fish / shark / ~2 m snake); object params merge one level over the default's. Units are metres.

| maker | param | takes |
|---|---|---|
| `fish` | `skeleton` | `'bony'` (teleost, default) \| `'cartilage'` (shark / ray) |
| | `length` | total length m, 0.01–40 (sets `scale`) |
| | `body` (bony) | `[[y, halfWidth, halfDepth], …]` tail → front, authored at ~0.75 m |
| | `head` (bony) | `{ scale, len, taper, kx, snout, eye: { at, h, r }, mouth: terminal\|upturned\|small\|pointed, gill }` |
| | `caudal` | bony `{ kind: forked\|lunate\|rounded\|flowing, from, len, spread, w }`; cartilage `{ upper, lower }` |
| | `dorsal`, `anal`, `adipose`, `dorsal2` | bony `[[y, height], …]` front → back (one long run = a continuous fin), `null` = none |
| | `pectoral`, `pelvic` | bony `{ y, len, w: [root, tip] }`, `null` = none |
| | `pattern` | `{ back, belly, from }` countershading |
| | `profile`, `snout`, `neck`, `head`, `gills`, `eye`, `mouth` (cartilage) | see `makers/fish.js` header |
| `serpent` | `path` | `{ kind: 'raised', height, ground }` \| `{ kind: 'coil', height, neck, centre, r, turns, lift }` \| `{ kind: 'arches', … }` \| `{ kind: 'pts', pts: [[x, y, h], …] }` |
| | `girth`, `profile`, `n` | `[halfWidth, halfHeight]` m; `[[u, ×], …]` head → tail; stations 24–200 |
| | `head` | `{ shape: blunt\|viper\|slender\|coffin\|dragon, scale, skull: [w×, h×], muzzle: [w×, len×], eyeR, tongue }` |
| | `hood`, `tail`, `crest` | cobra hood; `{ kind: 'rattle', beads }`; back frill |
| | `pattern`, `colors` | markings on `'body'` (band / belly / stripes / patch); colour slots |

```
create_character({ as: 'animal', title: 'Moray', spec: { maker: 'fish', params: { length: 1.8,
  body: [[-0.37, 0.008, 0.018], [-0.18, 0.019, 0.03], [0.08, 0.024, 0.032], [0.24, 0.022, 0.027]],
  dorsal: [[0.2, 0.004], [0.0, 0.02], [-0.36, 0.01]], pectoral: null, pelvic: null,
  caudal: { kind: 'rounded', from: -0.36, len: 0.035 }, pattern: { back: '#3f5a2c', belly: '#5f7a3a' } } } })
create_character({ as: 'animal', title: 'Anaconda', spec: { maker: 'serpent', params: { girth: [0.15, 0.13],
  path: { kind: 'coil', height: 0.04, neck: [[-0.35, 0.02], [-0.9, 0]], centre: [0.15, -1.5], r: [0.42, 0.85], turns: 0.75 },
  head: { shape: 'blunt', scale: 0.5 } } } })
```

## Spec shape

`title`, `ref`, and `folder_ref` are passed at the mint's top level. Everything below goes in `spec`.

```
spec: {
  maker?:     'fish'|'serpent', params?: { …maker params, see the maker door },
  species?:   <a species id or a common name — the roster is the 'animals' card>,
  dogStyle?:  "corgi"|"goldenRetriever"|"husky"|"dachshund"|"borderCollie"|"beagle"|"shiba"|"germanShepherd",  // dog only
  motion?:    true | <word> | [<gait, behavior and reaction words>] | { gaits?, behaviors?, variants?, reactions?, keys? },   // species only
  archetype?: 'rodent'|'canine'|'feline'|'stumpy'|'equine'|'gazelle'|'sauropod'|
              'theropod'|'raptor'|'avian'|'ursine'|'raccoon',
  opts?:      { …figure-body knobs for the archetype door — see below },
  view?:      'frontal'|'three-quarter'|'lateral'|'left'|'back' | <azimuth°>,
  elev?:      <camera elevation°, -89…89; default 12>,
  crop?:      'head',          // a face study close-up instead of the whole animal
  statue?:    true | { type: 'statue', material?, base?, dials?: { wear } },   // carved as sculpture (below)
  ooze?:      <word> | { id, strength? } | [<either>],   // species only: a game creature made of it (Oozes, below)
  stylism?:   { register?, detail?, focal?, motif?, chimera? },   // species only: design notes that style it up (below)
  seed?:      <integer ≥ 0>,   // with ooze: places its spots (default from the species and the oozes)
  background?: <boolean>
}
```

### archetype — the twelve bodies

Each is a proportion set (back height, trunk length, neck, limb angulation, girths) plus its family's skull, foot and stance:

| archetype | reads as | foot | stance |
|---|---|---|---|
| `rodent` | mouse / rat / small gnawer — big head for the body | paw | quadruped |
| `canine` | dog / wolf / fox — elongated muzzle, springy limbs | paw | quadruped |
| `feline` | cat / lion / cougar — short flat face, low crouch | paw | quadruped |
| `stumpy` | hippo / wombat / graviportal — heavy, low, blocky | pad | quadruped |
| `equine` | horse — long deep head, long straight legs | hoof | quadruped |
| `gazelle` | deer / antelope — delicate tapered head, thin legs | cloven hoof | quadruped |
| `sauropod` | long-necked dinosaur — tiny head, columnar legs | pad | quadruped |
| `theropod` | T. rex — huge deep skull, powerful jaw | talon | **biped** (`tuck`) |
| `raptor` | small pointed predator dinosaur | talon | **biped** (`tuck`) |
| `avian` | bird — small cranium, long beak, no jaw | talon | **biped** (`wing`) |
| `ursine` | bear — broad domed skull, boxiest snout | paw | quadruped |
| `raccoon` | small carnivoran, long pointy conical muzzle | paw | quadruped |

Bipeds (`theropod` / `raptor` / `avian`) stand on the two hind feet and have their feet placed under the centre of mass; everything else stands on all four.

### opts — the build knobs (archetype door)

Merged one level deep over the archetype's (or a legacy species recipe's) own, so `{ skullCfg: { length: 0.3 } }` retunes ONE knob instead of replacing the species' whole skull.

- `skin` — the welded single skin + welded skull (the hero path). Three values, and the choice decides whether the animal can PRINT:
  - `true` — the MARCHED skin: the field ray-marched per axis into open ring tubes. Fast, and what a `species` sets by default. Render-only (see Honest limits).
  - `'watertight'` — the SAME field surfaced by the surface-net polygonizer instead: one closed quad mesh, zero boundary edges by construction. Heavier to build (it samples the whole field volume) and the one to pass when the animal is headed for a printer or an engine. `fleshCfg.cells` sets its grid resolution (default 72).
  - omitted — no weld: each bone and the skull stay separate shells, and the jaw reads loose.
- `armatureCfg` — proportions, scaled or biased off the archetype without minting a new one: `backHeight`, `trunkLength`, `neckLength`, `neckAngle`, `girthBody` / `girthFore` / `girthHind` / `girthHead`, `foreMode` (`ground` | `tuck` | `wing`).
- `skullCfg` — the family tell: `length` (back→snout), `width` (cranium breadth), `dome` (forehead height), `muzzle` (snout fraction of length), `snout` (nose-tip thinness), `muzzleDrop` (how the snout dips), `jaw` (lower-jaw depth, 0 = none), `beak` (beak length, avian), `boxy` (0 conical → 1 squared-off block), `pad` (whisker pads — a wide squared cat snout), `bridge` (a raised nasal ridge), `capDepth` (front-cap roundness; <1 = flatter, squarer nose).
- `fleshCfg` — the body mass: `thorax`, `belly`, `bellyDrop`, `rump`, `haunch` (the hindquarter "ham"), `taper`, `blend` (joint fillet softness), `N` / `M` (skin resolution). Two knobs apply to `skin: 'watertight'` only:
  - `cells` — surface-net grid resolution along the longest side (default 72). Raises the polygon count, and is what smooths the SILHOUETTE.
  - `smooth` (boolean, default off) — shade per VERTEX instead of per face. The body field is analytic, so each corner gets its exact normal rather than an average — the faceting inside the form goes away at the SAME polygon count. Free to ask for, changes no geometry, and the print file is byte-identical either way. It does not touch the outline: only `cells` does that.
- `footCfg` — `kind` (`paw` | `hoof` | `pad` | `talon`), `cloven`, plus per-kind sizes (`topR`, `width`, `fwd`, `padH`, `toeR`, `hoofR`, `padR`, `ankleH`, `spread`).
- `coat` — the coat COLOUR, painted onto the body and head (`color`). Not per-strand geometry: strand fur exists only on the banded ringtail (`tailRings`). `underHex` + `underCut` countershade the DOWN-facing faces (a pale belly); `overHex` + `overCut` do the same for UP-facing faces (a dorsal stripe, skunk/badger).
- `face` — eyes / nose / ear decor off a preset; `facePaint` — a muzzle mask; `plateMuzzle` — a projecting four-plate snout off a small cranium.
- `mane` (lion), `antlers` (deer/buck), `tailCfg` / `tailTip` / `tailRings` / `tailBands` (a brush, a dark tip, a banded ringtail), `fluffs`, `forepaws`.

### view / elev / crop

`view` is the camera azimuth: `frontal` (head-on, 180°), `three-quarter` (130°, the default), `lateral` (90°, the silhouette read), `left`, `back`, or a raw number. `elev` is the camera elevation in degrees (default 12 — slightly above). `crop: 'head'` renders a FACE STUDY: only the head-region parts, framed close.

A silhouette reads truest at `lateral`; the face reads truest at `frontal` or `three-quarter` with `crop: 'head'`. Render more than one before judging a species — a head that reads well at one azimuth can be wrong from another.

### statue — the animal carved

`statue` lays the statue maker's filter over the World form: one material over every face (`marble` by default,
`limestone`, `sandstone`, `granite`, `basalt`, `bronze` with its patina by `wear`, `gilt`; `painted` refuses: a coat has
no zones to paint), the fur splats and skin textures dropped, the faces tagged with the material's surface for the
exports, the animal on an oblong base (`block` by default) the length of its body. A ring-plan species (or a `maker`
body) is already a closed solid and carries the statue on its layered manifest; an `archetype` figure body wants
`opts: { skin: 'watertight' }`, since its marched skin is open tubes whose insides show in stone. A statue stands still:
`statue` with `motion` refuses. Absent, the animal is byte-identical. An equestrian statue is a hero statue with
`stand: 'mounted'` (the layered kind's STATUE section): its horse is this filter over the layered kind's horse ring plan
(`docs/examples/ring-plans/horse.plan.json`).

## Oozes — a species made into a game creature

`ooze` turns a ring-plan species into an enemy or a beast for a game, keeping its limbs and its rig: `{ species: 'wolf',
ooze: 'dire' }`. Reach for it when a world needs creatures that belong to it; nobody voices the word. An ooze draws
the animal for a game, not a field guide: one dominant mass, one hook that breaks the outline, contrast at the eyes
and mouth, the proportions exaggerated but never reversed. The shelf (`lib/graph/mutagen/oozes/`, one row each):

| ooze | reads as |
|---|---|
| `dire` | grown ×1.45 and front-heavy: chest, shoulders, forelegs and paws up, haunch lean, a hackle crest, a low wide skull under a heavy brow, fangs, a rest snarl, a dark coat, glowing eyes |
| `skeletal` | bone-thin and bone-white, the ribs as dark gaps, a row of spine processes, an earless skull, burning sockets |
| `zombie` | wasted, greyed toward rot, seeded wounds and bare ribs, drooping ears, a slack jaw, a sick glow |
| `frost` | an element: a pale blue coat, rime down the spine, a crest of glowing ice spikes, eyes of cold light |
| `techno` | gunmetal (a real metal surface), dark seams, glowing rings at the limbs' joints, fins, sensor ears, cyan eyes |
| `crystal` | a slate coat, a ridge of glowing crystal shards, shards in the skin, violet eyes |

| `mythical` | a boss: twice the size, front-heavy, great horns, a gold crest, three runes burning on each flank, a burning tail, white-gold eyes; mythic and rich by its own stylism |
| `fire` | an element: a charred coat cracked with glowing lava, flame-tongues down the back, a burning tail, eyes of fire |
| `storm` | an element: a slate coat, lightning chevrons, tall sparking prongs, eyes of white light |
| `venom` | an element: a dark green coat, glowing acid spots and belly, barbs, long fangs, acid eyes |
| `shadow` | an element: a near-black coat, a violet line down the spine, a wisping crest, pale violet eyes |
| `herobot` | a toy hero robot in the herobot language, its face its own, in its own colours: a big round head under a helmet, ear domes, a brow gem, twin antennae, ball pauldrons, ball joints at every elbow, knee and hock, a chest plate, panel seams and vent grilles, a segmented tail, flared boots, LED eyes, glossy plastic |
| `transmetal` | beast mode: the animal's outline and fur kept, its details machined: a chrome faceplate (cheeks left fur), chrome lower legs, teeth and back plate, joint rings, pistons along the upper limbs, a segmented chrome tail, red visor eyes |
| `mascot` | its own mascot on its own legs, read from its family's mascot card: a big round head, big toon eyes in a happy face, the face shortened (a muzzle that is the name kept), its identifiers drawn big, thick limbs on big paws, its coat saturated, no fur cards, satin, and one signature piece its folk promise says (a bell, scarf, bow, bandana, medal, studded collar or pack) in the colour across the wheel from its coat |

The machine oozes paint in the animal's own colours, never one fixed hue: a light suit, the coat darkened into armour,
darker seams, and one warm accent from the coat's hue (amber on a brown, red on a grey or an orange).

They mix: `['dire', 'frost']` is a winter dire wolf, `['zombie', 'dire']` a rotting brute, `['techno', 'dire']` a war
machine, `['mythical', 'fire']` a boss of the flame, `['transmetal', 'dire']` a machined brute, `['mascot', 'frost']` a
winter mascot. `mascot` keeps the animal's stance (a plush, a game's critter); `create_character({ as: 'mascot' })` stands
it up as a biped. Its result's `ooze.notes` say what the card read: the promise, the piece, what was drawn big and let go.

### In a game's look: `setting`

`spec.setting` stands an oozed creature in its game's light and colours, as the game's people stand: the same shape the
game rail hands every character it rolls (`{ tradition?, ramps?, era?, genre? }`; a game book's own comes from its world,
`settingOfGame`). `tradition: 'anime'` gives it the character light (a two-tone step, the silhouette ink, its metals drawn
in bands), lit as the book's creatures are; `'western'` keeps the studio light and real materials. `ramps` dress what the
oozes make (a piece, armour, panels, marks, ornaments) in the world's colours: each takes the stop of a ramp of its own
hue and value, so the creature keeps its three values. The animal's own coat, a glow, a colour drawn in a metal (chrome
stays chrome) and a signal colour the world has no ramp for stay their own. The result's `ooze.setting` lists every
colour it moved, from what, to which ramp's stop, and the light it took. Absent: as before.

`spec.coat: 'world'` (with a `setting` that has `ramps`) takes the animal's OWN colours into the world too: its coat and
markings each take the hue and chroma of the nearest ramp stop of its hue and value, at its own value, so its light and
dark markings keep their contrast (a game's foes ask for it: an enemy belongs to its world's palette). Its face's details
(eyes, ink, teeth, nose, mouth) stay its own, and so does a colour no stop is near. Colours only: the body and its rig are
the species'. The result's `coat.dressed` lists what moved.

### stylism: design notes that style a creature up

`stylism: { register?, detail?, focal?, motif? }` (with or without `ooze`) is the hero door's stylism tuner compressed
for a beast. `register` (grounded · storybook · heroic · mythic, or 0 … 1) heightens: storybook is the design itself;
above it every push is exaggerated together and the creature grows. `detail` (plain · considered · rich · ornate) is a
budget of ornaments, never their size, spent from the `focal` (head by default; shoulders, back, forelegs, tail) out:
the focal's richest ornaments first until it outweighs every other zone, the motif echoed once elsewhere smaller,
quiet bands with what is left, and from heroic up the ornaments burning as the one accent. The ornaments (horns,
cheek spurs, a hackle crest, shoulder spikes, a ruff, elbow spurs, tail spikes, leg bands, a burning tail tip) are made
in one `motif` (horn, bone, ice, crystal, metal, flame, spark, toxin, shade, gold; the oozes choose one), moved a clear
value step from the coat. The result's `ooze.notes` are the design notes: what each stage chose and why. A worn head
mesh takes no horns: the focal moves and the notes say so; an ooze's own hook heavier than the budget can outrank is
noted as `stalled`.

`chimera` (pure · touched · hybrid · chimera, or 0 … 1) is the griffinizing dial: grafts the animal should not have,
in the order they break the silhouette. Touched brings horns (horns on a hornless head are a graft: the detail budget
spends them only from here); hybrid a ridge of plates nape to tail tip (standing in for a crest), another creature's
tail (serpent, scorpion, lion or dragon, rooted where the old one was) and wings (feathered for gold, ice and spark,
membrane otherwise, carried half raised); chimera a second crown of horns and wider wings. The seed and the motif
choose among the kinds, so two chimeras of one species differ. Absent, a mythic register is hybrid and below it pure;
`mythical` is hybrid. A winged animal keeps its own wings. The grafts stand on joints of their own: no species joint
moves; under `motion` a grafted tail is carved into bones of its own and swings, grafted wings get wing bones,
beat in `fly` and hold spread in `glide` (both added to the creature's gaits), and every ornament rides the bone at its
root.

- A list composes (`['dire', …]`), each entry a word or `{ id, strength }` with strength in [0, 1] (default 1). Form
  multiplies: each ooze's multiplier raised to its strength, the product clamped (size ×0.5 to ×3, girth ×0.3 to
  ×2.5). An ooze is named once; its strength says how much.
- A form moves no joint but by uniform size, so the creature is the species' skeleton grown; girth is ring radius.
  The pushes (`lib/graph/mutagen/push.js`) move rings, the head's own rows, the palette and paint, a material per
  group, and ornaments on joints of their own (`ooze…`). Colours stack in list order (darken, grey, then each tint);
  marks are placed by the seed, each ooze's by its own dice. A beaked or billed head takes no fangs; a worn head mesh
  (a house cat's) grows with the body and takes the colours, not the face's reshaping.
- A head too small or tight for the whole face steps it back until it seats: the result's `ooze.face` (with a
  `note`) says the share drawn when it is under 1.
- The stored plan is the mutated body (`/plan/...` patches retune it); the manifest keeps `ooze: { oozes, seed }`.
  The result says the form it composed to.
- Strength 0 or an empty list is the plain species, byte-identical, with nothing stored.
- `motion` beside `ooze` animates the creature on its OWN body: its skeleton is derived from the mutated plan (a grown
  creature's bones are its species' at its size, its clips the same turns), its gaits and behaviors its species' plus
  what its grafts bring. The stored motion keeps the species and the ooze, so the World and every export rebuild the
  same body. Grafted wings are articulated (each point weighed to the wing bones it hangs from).
- Not yet: the `maker`, `archetype` and `bug` doors.

## Honest limits

- **Print lane — depends on `skin`.** With `skin: true` (or omitted) the mesh is RENDER-ONLY geometry: open ring-strip tubes assembled by overlap, hidden by painter's sort and back-face culling, and an STL closure audit (`export_model`) reports it not closed (a canine: 864 boundary edges). With `skin: 'watertight'` the audit passes — zero significant holes — though a small number of sub-threshold rims remain at self-closing pole tips, which the audit does not count as defects. Either verdict is advisory, never a refusal: suitability is the operator's call.
- **Coat surface:** the countershade and marking rules are per-face normal tests, so a coat can read as flat hard-edged patches rather than blended fur. `skin: 'watertight'` + `fleshCfg.smooth` softens the shading within each zone; the ZONE BOUNDARIES stay hard-edged either way, because they are decided per face on purpose. Structure is the strong half; surface is the developing one.
- The bare (`archetype`-only) path draws its lower jaw as a separate part, which can read as detached from some angles. Pass `skin: true` — or a `species` — for a welded head.

## Arthropods (`bug`)

Arthropods are not a species list. They are ASSEMBLED from shared PART FORMS (lib/graph/bugs), and two bugs share a
part by naming the same form: the bee and the house fly stand on the same `walker` leg; the grasshopper, a flea
beetle and a leafhopper wear the same `jumper` hind leg. The body is a HEAD (or `fused`), a TRUNK of repeated
segments each carrying leg pairs (an insect: three of one pair; a spider: one of four; a crab: one of five, the
first the chelipeds; a centipede: fifteen of one; a millipede: dozens of two), and a TAIL. Legs are bent manji
chains of pieces (carrot podomeres, chili claws, banana chela fingers) whose feet are solved onto the ground; size
is exact by construction (the body is measured and rebuilt at its published length, head front to tail tip).

```
spec: {
  species?: <a worked bug>,     // honeyBee, houseFly, grasshopper, ladybird, … or the name people say ('a ladybug',
                                // 'crawdad'); one not built ('wasp') is refused with its stand-in named
  bug?: {                       // ONE NOBODY HAS BUILT: the closest worked bug, the asked part forms worn over it
    order?:  'Hymenoptera'|'Formicidae'|'Diptera'|'Culicidae'|'Coleoptera'|'Curculionidae'|'Lepidoptera'|
             'Orthoptera'|'Hemiptera'|'Cicadidae'|'Neuroptera'|'Ephemeroptera'|'Odonata'|'Mantodea'|'Phasmida'|
             'Dermaptera'|'Blattodea'|'Siphonaptera'|'Araneae'|'Opiliones'|'Ixodida'|'Scorpiones'|'Xiphosura'|
             'Brachyura'|'Astacidea'|'Achelata'|'Chilopoda'|'Diplopoda'|'Isopoda',   // a prior: the forms that order usually wears
    like?:   <a worked bug or its name>,     // force the basis instead of matching
    traits?: { head, trunk, tail, legs, foreLegs, hindLegs, antennae, mouth, eyes, palps,
               wings: [forms] | null, wingPose, extras: [kinds] },   // part FORM names (below)
    length?: <metres, head front to tail tip>, name?, colors?: { body, head, trunk, tail, legs, eyes, wing, elytra, … },
    over?:   { <any bauplan field> },        // raw overrides, e.g. { legs: { reach: 1.3 } }
  },
}
```

The bugs are in the animal encyclopedia with the rest: an entry card `animal/<id>` per worked bug, a hub per class
(`animal/insect`, `animal/arachnid`, `animal/crustacean`, `animal/myriapod`) naming the arthropods not built yet and
what stands in, all on the `animals` index. Sizes are true scale: scale up (`bug: { like, length }`) for a print.

`motion` animates a bug as it does a species (`true`, a word, a list, or `{ gaits, behaviors, keys }`): its skeleton
comes from the parts it is built with (a coxa / femur / tibia / tarsus chain per leg, the body's segments, antennae,
mouthparts, wings), so an asked bug moves too. Gaits by order, where its parts allow: `walk` for every legged bug (six
legs on an alternating tripod, eight on the spider's alternating four, many in a wave), `run` (ants, cockroaches,
spiders, earwigs, the tiger beetle), `fly` (a bug with flight wings), `sideways` (crabs), `tailFlip` (lobsters,
crayfish), `swim` (the diving beetle's oars, the crayfish's flip). The behaviors `relax`, `alert`, `eat`, `sleep`, done
the way its parts allow (claws raised and a scorpion's sting arched, a mantis ready to strike, a spider's forelegs up,
mandibles chewing, a proboscis sipping). `wingbeat` (with `fly`): 'auto' (the default: wings beat at the order's
measured rate where a screen can show it, a butterfly's or a dragonfly's, and a bee's or a fly's turns to a see-through
blur over the stroke), 'beat' (always beating, at most 18 a second), 'blur', or beats a second. The blur is the World's
drawing; a GLB plays the wings beating at 18 a second.

Forms (the common denominators; lib/graph/bugs/forms.js documents every field):
- head: `hypognathous` (face down) · `prognathous` (face forward) · `opisthognathous` (beak back) · `globe` · `fused`
- trunk: `compact` · `shield` · `saddle` · `slim` · `long` · `slanted` · `cephalothorax` · `prosoma` · `carapace` ·
  `cylinder` · `centipede` · `millipede` · `isopod`
- tail: `oval` · `tapered` · `long` · `gaster` (with a waist) · `sac` · `flat` · `telson` · `pleon` · `mesosoma` ·
  `tucked` · `muscle`
- legs: `walker` · `runner` · `jumper` · `grasper` · `digger` · `swimmer` · `stilt` · `spider` · `tucked` · `manyfoot` ·
  `crabwalker` · `cheliped` · `palp`
- antennae: `filiform` · `setaceous` · `whip` · `moniliform` · `clavate` · `capitate` · `geniculate` · `pectinate` ·
  `plumose` · `lamellate` · `aristate` · `peduncle`
- mouth: `mandibles` · `tusks` · `coiled` · `stylet` · `beak` · `sponge` · `snout` · `fangs` · `forcipules` · `none`
- eyes: `compound` · `large` · `holoptic` · `small` · `simple` · `stalked` · `none`
- wings: `membrane` · `scaled` · `scaledHind` · `narrow` · `tegmen` · `haltere` · `elytra`; poses `spread` · `flat` ·
  `roof` · `upright` · `vee`
- extras: `cerci` · `sting` · `ovipositor` · `filament` · `metasoma` (a scorpion's tail) · `fan` (a crustacean's)

Opt-in knobs (in `over`, or on a worked bug's plan): a `neck` section and trunk `pitch`; leg `turn` (a joint turned
out of the leg's plane), per-pair socket `at`, forelegs `on: 'neck'`; section `belly` (a flat underside) and
`samplesPerSeg` (thin bands); jaw `pitch` / `teeth`; wing `slots` / `stations` with `veins` markings; elytra `seam`;
markings on legs (`on: 'legs'`).

The mint returns `stance` (hexapod, octopod, decapod, isopod, myriapod), `legs`, `length_m`, and for a `bug`: `basis`
(the worked bug it started from), `worn` (each part swapped) and `ranked` (the three closest). The result is a
layered ring plan: tune it in place with `update_character` (patch ops on `/plan/...`). Two gates, never conflated: the machine gate
(`node scripts/fauna-fit.mjs --bug <id>`: closed, grounded, every foot planted, size) and the eyes gate, the operator's.
