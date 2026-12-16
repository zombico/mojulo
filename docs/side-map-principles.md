# What makes a traditional side-scroller map

A traditional side-scroller's level is a path for the camera, and the play is laid inside it. The level is seen as an
elevation: the along × up plane, walked across, climbed up and dropped down, every part of it the camera sees painted.
It is the sibling of the two maps the house already has. The course map ([course-dress-principles.md](course-dress-principles.md))
is a runner's lane seen from above; the side strip ([side-strip-principles.md](side-strip-principles.md)) is one lane seen
from the side, the land in layers behind it; the brawl's belt ([side-scroll-map-principles.md](side-scroll-map-principles.md))
is a street walked along. This map turns a corner the others never do: up and down are directions of travel.

These principles were read off the run-and-gun side-scrollers of the 16-bit era and their modern remakes, studied as
maps (the whole level laid out, black where the camera never goes) and as frames. Nothing is taken from those games but
the principles and their numbers. Galaxy Boy is the first game made to them; a metroidvania is the same map with its
zones on a grid and its doors gated by powers.

They are laws in the house sense: measured where they can be, and they advise. A map that loses one is still made, and
says which.

**Status.** Built, but for the foreground, things that move beside the way, the boss's fight, the hero's climb seen from
behind and a metroidvania's grid; each section names the module that holds it.

## The map is the camera's path

1. **A level is a chain of zones.** A **run** is one screen thick across its axis and scrolls along it: a corridor
   scrolls sideways under a held height, a shaft scrolls up under a held side. A **room** scrolls both ways. Zones meet
   at **corners**, each a full screen, so the camera turns without showing past the level.
2. **What is never seen is never built.** The level is the area the camera sweeps along its path: the screens it can
   stand on, joined. Outside that there is nothing, not even black. Inside it, the open space is the play's and the
   rest is **closed**: the ground under the way, the mass between two runs, the walls of a shaft.
3. **One screen thick means nothing is hidden.** In a corridor the floor and the ceiling are both always in the frame;
   in a shaft both walls are. A wall kick is never made at a wall the player cannot see.
4. **The axes mean something.** Going across is where a stage develops. Going down is free (a step off a ledge, a
   drop down a chute) or it is a commitment (a chute is one-way). Going up is earned.
5. **The next place shows before it is reached.** At the edge of a zone's last screen, the next zone's place is
   already in the frame: its material, its colour, its ladder, its light. The way on is seen, never guessed.

## The screen

6. **A screen is a measure.** A run's length, a corner, how far ahead the player sees: these are counted in screens,
   as a gap's width is counted in the hero's reach. What a screen is in metres follows from the camera, and the camera
   follows from the hero.
7. **The hero is an eighth of the frame.** The frame is 16:9 and the hero stands about an eighth of its height, so a
   screen is about eight heroes tall and fourteen wide. A hero drawn bigger than that hides the level it is in.
The measures are `control/lib/graph/gameworld/side-map/screen.js`: a screen in metres for a side camera, and the camera
that holds a hero of a given stature at the frame's share, the lane at its place down the frame.

8. **A shaft is narrower than a screen.** At 16:9 a screen is wide: a shaft that wide is several jumps across and is no
   longer a shaft. Its walls are set as far apart as the climb asks, and the closed rock or plant beside them fills the
   frame out to its edges.

## Teaching by stakes

9. **One new thing a zone.** Each zone adds one move or one pressure to what came before: the run, then the drop, then
   the fight on the move, then the wall kick, then the climb that will not wait.
10. **Taught safe, then tested where it costs.** A move is first met where failing costs nothing (a step that only
    lands back on the floor), then where a fall costs a life. The first zones have no pits.
11. **A landing after a test.** After a climb or a fight, a zone that asks nothing: wide, flat, a pickup, a view. A
    landing is where the place is shown off.
12. **The beats a level has.** The first level's teaching order holds (the basics, the first foe, the advanced moves,
    the gauntlet, the boss), and a map adds the beats a strip never had: a **rest**, a **reveal**, a **landing**, a
    **commit**.

    **A shot is seen coming.** A foe's round crosses the room at a pace a hero reads and jumps or dashes past: never
    a hitscan line on a side map (`control/lib/graph/gameworld/side-map/cast.js` FOE_SHOT, FOE_LOB). And the hero's
    base shot meets what stands low: a walker at the knee falls to a tap (the buster's `low` reach), the charge is for
    the heavies (the elite rank, plated over and standing taller) and the boss.

## Going up is earned

13. **Climbing has forms.** Each form adds one thing, and a stage climbs them in order of what they ask:

| Form | What it is | What it adds |
|---|---|---|
| a ledge stair | ledges up a face in the open, each no higher than the jump | rising by jumps alone |
| a switchback | floors inside a mass, climbed back and forth | rising by going to and fro, enclosed |
| a chimney | a shaft between two walls, climbed by kicks, with rests | the wall kick, sustained |
| a stair | a short flight of ledges inside | a breather between climbs |
| a ladder | climbed hand over hand | the free way up, or the way back |
| a tower | a screen wide in thick storeys, each risen by a chimney at one end and the next at the other | a long climb kicked, crossed between kicks |
| an atrium | two screens wide in thick storeys, risen by chimneys at its ends and a ladder in the open at its middle | a climb that crosses screens; the frame follows it both ways |
| pillars over a gap | tops of unlike heights, a jump apart | the risky crossing before a climb |

A tower and an atrium are climbed as a wall-climbing hero climbs, never by stairs (the castle's walked flights are its
hero's, who kicks off no wall). They are built in STOREYS: a thick floor at every screen of height (`SLAB`, as thick as a
building's floor), so a long climb has its middle floors and never hangs as one shaft in a void. Each storey is risen
through a CHUTE, an opening in the floor over it: a chimney of two walls (the shaft's own wall and an inner one), its
rests within three kicks as a chimney's, entered under its inner wall, left over it onto the floor above, the last over
the far wall's top. The chutes stand at the two ends in turn, so every storey is crossed between kicks. A LADDER stands
only where a wall kick has nothing to kick off: an atrium's middle storey is risen through a chute in the open, in the
middle of its floor, by a ladder; a hero that kicks off no wall climbs every storey by ladders. Galaxy Boy's first level
climbs an atrium after its gauntlet, the plant's heart, before the chute down to the boss.

14. **A long climb is short climbs and rests.** A ledge or a girder comes every few kicks, on alternating sides, and a
    pickup stands on it. No more than three kicks between rests.
15. **The screen from below.** A climb that will not wait has a frame that rises on its own. What falls out of the
    bottom of the frame is lost. The pressure is the screen itself, not a hazard drawn in it.
16. **Light at the top.** Every climb ends where its top is open: sky, a lit room, the next zone's space. It is in the
    frame before the climb is done. The goal of a climb is a patch of light.
17. **The backdrop knows how high the hero is.** At the foot of a stage the far land is in the frame; as the hero
    climbs it falls out of the picture, until only sky and a low horizon are left.
18. **Climbs lengthen through a stage.** The first is short and safe, the last long and pressed. The boss's room
    repeats the stage's verb: a stage of climbs ends in a tall room.

## Falls and ladders

19. **A fall is a life.** Falling out of the bottom of the frame costs a life, and the hero comes back at its zone's
    checkpoint. A pit is a pit because the frame does not follow the hero down into it. A hit costs energy, not a life:
    the hero has 28 ticks, a hit takes 4, and a life goes only when they run out. The hero then drops out of the frame
    and comes back as a fall does (`SIDE_ENERGY` in `control/lib/graph/gameworld/side-map/level.js`, the lives
    mechanic's `energy`). A hit makes the hero flinch: snapped back for a third of a second, the stick, the jump and
    the tap shot not his until it passes (the feel card's `hit.flinch`, its `jumps.hurt` clip).
20. **A checkpoint a zone.** Every zone a fall can end has one, never further back than the zone's start.
21. **A ladder shows the hero's back.** On a ladder the hero turns to face into the place and climbs with its back to
    the camera, for as long as it holds on. Up or down at a ladder takes hold; up off its top steps onto the floor. A
    ladder's foot is on a floor and its top at a floor's lip. It is never the test.
22. **A boss is fought from its door.** A life lost in a boss's room that has shut comes back just before its door,
    the door open and the boss whole where it stood: the fight from its start. Shut, the door is a wall like the far
    one: both are slid down and kicked off.

The camera on the zones, the fall out of the frame and the ladder taken from the side are
`control/lib/graph/worlds/controllable/sidemap.js` (the camera rule `side-map`), handed a laid map by
`control/lib/graph/gameworld/side-map/play.js`.

## The closed parts are painted

What a strip never did. A strip dresses its ground a little way under its top and leaves the rest one plain face. On
this map every closed part the camera sees is a place.

22. **A closed part wears its place's fill.** Rock: beds level across the level, joints, pockets and veins, roots near
    the top. Built: courses and a trim at every lip. Machine: panels, pipes and cables running through, a window into
    the works behind. Padded: blocks in a frame. A new fill is a row.
23. **A fill is designed at the size it is seen.** In slices of a screen, A and B by the walls' rule (never three
    alike, never a pair repeated); its edges lit; something toward the middle of a big mass (a recess, a vein, a
    window), so the mass is not a texture.
24. **Things run through the closed parts.** Pipes, cables, roots, a seam of ore carry on from one zone into the next,
    so the material says where the way goes before the way does.

They are painted by `control/lib/graph/gameworld/side-map/paint.js` (the fill, the slices, the middle of a mass, the
edges and breaks, the threads), which also stands an outdoor zone's backdrop at its depth by the height it is at.

25. **Every segment is a slice of cake.** Its icing is its top and its jamb (the cap, the jamb: designed surfaces, never
    one smooth band). Under the icing its layers are its world's material, never bricks everywhere: a plant's
    machinery, a base's plate, a mountain's strata, the snow on a cold land. A new material is a row.
26. **The light is baked into the material.** The map is static and its camera always on one side, so a material's
    finish (its glint, a metal's sheen, the sky in ice) and its texture are baked where they are seen.
27. **Icing can be layered on.** Things stand on the icing that block nothing (none a collider): behind the hero on the
    top's rear, low on its lip, and in the foreground under the feet line, so they parallax against the lane. A bay
    that carries the dress carries them; one that rests stays bare; none stands at a pit's lip.

The cake is `control/lib/graph/gameworld/side-map/cake.js` (the materials), `texture.js` (their tiles) and `doodads.js`
(the icing's things); the light that bakes it is `light.js`.

28. **What shines in a fight lights the map.** The bake is the map's light; a round in flight, a burst going off, a
    muzzle's flash and a charge filling at the hero's chest are laid over it while they last, in their own colours, so
    a shot lights the wall it passes and the top it skims. They are read off the world each frame
    (`control/lib/graph/worlds/controllable/shot-light.js`) and laid by the side map's page
    (`control/lib/graph/scene/channels/controllable/shot-light-view.js`). Their light is spill, not flood: the shot's hue
    on the edges near it, capped, the world kept in its key. What a shot breaks (rupa's matter) or destroys (a dismantle)
    flashes as it comes apart in the round's colour, and its pieces take the light as they fly. Its impact and the
    explosion are drawn in the shot's own light (`blastLook`): a white-hot core, the hue round it, accent rings, sparks.
    Crates stand on the runs for it (`control/lib/graph/gameworld/side-map/crates.js`): in the way, a hand over the
    muzzle so a tap meets them and under the jump so they can be hopped, in the bays that rest.
29. **A shot is drawn as light.** A white-hot core, its hue saturated in the falloff and deeper at its edge, every layer
    additive under a halo in its hue; the ball always at its head, where it hits, and nothing ahead of it (streaks, a
    short tail and sparks trail behind); an accent hue far round the wheel kept thin (rings left at the firing point,
    near arc bright, one more a charge level). Its look
    is data (`control/lib/graph/gameworld/feel/round-look.js`); the benchmark reads it on the page (`measureRound`).
    What it hits is its own: a regular round meets a body with less than it shows, the full charge with a tall capsule
    (its head drawn round and as big as it hits), so a charged shot is the answer to what stands under the line.
30. **The bodies are drawn in cel.** A side scroller's characters keep the character light while they play: each
    piece in its lit tone or its shade tone (metal by its dark and its gloss), stepped by the land's own key, so a body
    turning keeps its light where the world has it. A dark line, never black, runs round each of its segments (the land
    takes none), and its head turns toward the screen, so its face is seen. Under lamps it is lit from the nearest lamp's
    side, and a shot cuts a hard rim in its colour down the edges facing it. Charging, it is lit up by its charge on its fresnel, pulsing, and the charge's energy gathers over its whole body: a
    bloom wrapping it, sparks drawn in onto it and motes circling it, a burst at each level. It is a body's light, never its face's (`BODY_LIGHTS` in
    `control/lib/graph/gameworld/game-bodies.js`; the body, `heroFigure`'s `cel` in
    `control/lib/graph/worlds/world-scene.js`).

## The look

31. **Five layers.** The foreground, below the hero's feet and darkest; the lane; the near place; the far landmark; the
    sky. Each layer back is quieter and nearer the sky's colour, and the lane is the sharpest thing in the frame.
    The far layer may be a painting (`backdrop: 'skyline'`, matte-paint/skyline.js): a city by night drawn in code,
    hung far behind the open zones (`open: true`) on cards cut out at the sky.
    A backdrop stands apart from the play and is lit by its distance (the law `backdrop-apart`): a step of value off
    the lane it is seen behind, duller than the lit play, nearer the horizon's colour the farther it stands, never lit
    by the lamps and the key that light the play.
32. **The lane is a thing.** It has a front face, and the face is designed: a bridge's arches, a gantry's lamps, a
    ledge's strata. A gap is the place's own break: a bridge that fell, a shaft cut through.
    A map may build its tops as layers that cohere (`ground: 'layered'`): the path on top, the segment it stands for
    seen from the side (a fascia proud of the face, its nose lit, a shadow line under it), the rest of the platform
    below, recessed into shade, and a post in the fascia's matter down each wall a hero kicks off.
33. **Play and place are opposite hues.** What the hero stands on, fights and climbs is on one side of the colour wheel
    and the place on the other. A stage picks which way round.
34. **Something moves beside the way**, and light comes from sources that are seen: a lamp, a furnace, a window.
    The light is `control/lib/graph/gameworld/side-map/light.js`: an indoor zone lit by its lamps (each with its falloff
    and bounce), an outdoor zone by the cube's sky and sun, a ledge's shadow, a climb's top lit, baked per corner.
35. **A place a zone, and the turn tells the story.** Each zone is one place in one material (the gate, the tunnel,
    the factory floor, the shaft, the gallery), and their order is the stage's story.
36. **The back opens on a vista where the scene changes.** A plain back wall is sometimes right; a zone that should
    read as somewhere else opens its back into a frame (a parapet, a header, the pillars between) and stands a VISTA
    beyond it: a few layers of simple 3D things at their depths, each further into the air, the perspective camera
    giving their parallax for nothing. It is the cheapest way to say the stage has moved on. A hall's machines before a
    lit far wall, a works' yard under the sky, a city's lit towers, a range of peaks, a colonnade: a place names its
    vista (`dress.js` SETTINGS), a zone's own `vista` overrides it (`wall` the plain wall). A vista with a far wall is a
    room, kept to its zone and closed at its ends so a neighbour's opening never sees into it; one under the sky widens
    to fill the frame from anywhere along the zone (`control/lib/graph/gameworld/side-map/vista.js`, a new vista a row).
    A vista is a place still running: under the sky it stands against a dusk glow in bands; its tall things carry
    beacons that blink; its stacks steam; a hall's far wall has a lit clerestory (`VISTA_LIFE`, `VISTA_MOTION`;
    [side-scroll-backgrounds.md](side-scroll-backgrounds.md)). The `future` vista is a city of domed arcologies,
    glass domes lit from inside and needle towers, neon down the near buildings, a skyway with its train and craft
    drifting between the layers. A vista may be built round one giant SET: the `reactor`, the machine the plant makes,
    a wheel bigger than the window turning about a pulsing core with an inner ring turning the other way and pistons
    pumping before it, centred on the zone's opening (the page's ambient channel spins it). Seeded from these rows
    (docs/backdrop-variations.md): `market` (towers crowded close, neon billboards on their faces, craft thick between),
    `orbit` (no dusk but stars, a planet rising under the window with its air and its ring, a station's needles) and
    `greenhouse` (glass domes under a far wall, gardens growing in them).
37. **A place its own colour.** A setting's place may carry a TONE (a hue off the setting's place hue, a saturation, a
    lightness), so a stage runs through its places in their own colours and is never one hue all through. The hue
    swings only within `PLACE_SWING`, so play stays across the wheel and the boss's colour stays its own. The plant's
    places are tuned this way, and a run and gun's side map is drawn in its own cube, a city by night
    (`SIDE_MAP_CUBE`), never the mascot platformer's orchard. Every setting's places carry a tone, and two settings are
    seeded from the rows: `city` (rooftops, a neon market, the metro, the highway, a plaza, the penthouse) and
    `orbital` (a docking ring, a hydroponics bay, a market deck, an observation deck, a reactor ring, the bridge).
38. **The boss owns its room.** Its colour is used nowhere before it; its room is one screen, its walls the frame's
    edges, and its back wall carries its mark. A step past its doorway it shuts behind the hero: a shutter comes down
    and the room is walled up (a camera zone's `shut`, `side-map/play.js`). An intro stage's boss (level 0's) is a
    giant worker bot, not one of the roster's rivals, with one simple pattern: Bulwark, an engine bot on tank treads,
    rolls at the hero firing ahead of it, now and then lifts a rock and throws it in an arc (dodged or shot apart in
    the air), and turns round at the room's far side, so getting over it is the fight
    (`control/lib/graph/gameworld/bosses.js`, its `workbot` and its `roll`). Worker bots are their own visual language, not the
    hero's family: a few big low-poly primitives in toy colours (`control/lib/graph/workbots/`), drawn in the same cel
    light and ink as every body on the map. Every bot in this
    world has a face: two eyes and a mouth at least.

    A level can hold a MINI BOSS before its boss: a room's `mini` (a roster id, never the last zone; `side-map/zones.js`).
    Its room shuts behind the hero as the boss's does, and its far doorway is a GATE that stays a wall while the mini
    boss stands and opens for good once it falls (a camera zone's `gate`, `side-map/play.js`; the runtime in
    `worlds/controllable/sidemap.js`). The HUD's boss bar is the mini boss's while the hero faces it; the level's end is
    still the boss's fall. The opening stage's mini boss is Bulwark; its boss is the Drake, a robot dragon built
    vertical-heavy (big clawed feet, huge thighs, a wide pelvis, a small chest up top; `workbots/` `drake`). Its harm is a
    fire breath: three aimed rounds with a gap between each, its back fins glowing as it lifts its head (its `roll.rock`
    with `fire`, `worlds/controllable/foe.js`). A map's `start` is what its intro card says ('Mission Start') in place of
    its boss's name and line.

    Its path is designed from the top down by `control/lib/graph/gameworld/side-map/path.js`, on the bay grid the back
    wall's pillars and seams stand on: a profile by what the run is and where it leads, a word for each pillar and each
    seam, one step height for the whole run; the `varied` law holds that no run is one smooth floor for more than a
    screen and a quarter. Its top is a CAP in segments on its fill's module (coping, deck plates, cushions, slabs:
    `paint.js` SIDE_CAP), never one smooth band of colour; every wall a hero kicks off is the cap on its side (its JAMB,
    SIDE_JAMB): segments on the same module, chunky notches that never pass the kicking plane, a string course every few
    courses, a bracket under each rest.

39. **Everything is dodgeable.** A foe's harm makes its way to the hero and is seen coming. A round travels, never a
    hitscan line, and slower than the hero runs, so it is jumped, dashed past or outrun; every shot is wound up first,
    the foe's tell (a bot's lit eyes) rising the while; a volley's rounds come apart, with a gap to slip through; a
    charge braces before it comes, a dive circles before it falls; and a beam, where one comes, shows its line before it
    burns. The law is measured: `dodgeFaults` and its `DODGE` numbers (`control/lib/graph/gameworld/side-map/cast.js`),
    the wind-up a foe gun's `windup` (`worlds/controllable/combat-ranged.js`) and its tell `tell.js`.

The look is dealt over a laid map by `control/lib/graph/gameworld/side-map/dress.js`: the setting a premise names, a
place a zone, the palette, the bays, the peeks, the threads, the marks, the foreshadowing and the backdrop, as data the
build paints from.

The look is measured on the page by `control/lib/graph/gameworld/side-map/benchmark.js` (`node scripts/side-map.mjs
<manifest.json> --bench`): each shot rendered as the page draws it and as a role pass, read by role. The foreground and
things that move are not built yet, and the benchmark says so.


The terrain is shaded as a 3D stage's blocks are. Each face is bright under its icing, with a crisp shadow line
beneath it, and falls into shade deeper in the block. What stands in the map throws a hard shadow onto the back wall
and the floors beside it: the ledges, the ceilings, the props and the crates. The shadow falls along a drop shadow's
own light, shallower than the key's, so it lands in the frame (`control/lib/graph/gameworld/side-map/shadow.js`).
The faces' painted details carry their depth drawn in, not built: a proud piece lit along its top and left with a
crisp shadow below and to its right, a recess shadowed under its lip, a stone raised from its mortar
(`side-map/relief.js`).
## Who makes it

The studio lays a map from words, for any game whose camera is side-on and whose hero platforms: the map is a level form
of the cosmos cube's **space** (where every level form is keyed), its beats with it, and its look is **reality**'s, as
every level's is: the geocube it is built in (its places, its matter by role, its surfaces) and the fills its closed
parts are painted in. The map is the level's final output: one recipe played as a page and drawn as an elevation.

They are laid by `control/lib/graph/gameworld/side-map/layout.js`: each zone in screens and the hero's reach, what
the camera sees, what the play moves in and what is closed.

It is built as the geocube's `show: 'sidemap'` by `control/lib/graph/gameworld/side-map/scene.js` and drawn as an
elevation by `drawing.js` beside it (`node scripts/side-map.mjs [manifest.json] --shots` writes both for the eyes gate).

The words are `control/lib/graph/gameworld/side-map/zones.js` (a chain of runs and rooms, each with its beat, its climb
or its drop, its place and its fill, read and refused with teaching), keyed as `space.levelForm=side-map` and
`reality.fill` (`side-map/fills.js`, a row a fill).

A game's level is `levels.<id>.sidemap` (`control/lib/graph/gameworld/side-map/level.js`); the run and gun's first is
`side-map/first.js`, and `side-map/bot.js` plays a laid map to its end on the shipped rule, saying what it took.

Its foes are the level's `foes` beside its `sidemap`, one at each spawner, in the order the level names them, held to the
lane as a side strip's are (`control/lib/graph/gameworld/side-map/cast.js`). They stand at a game's scale, never under
0.6 of the hero, so a round fired level meets them. The run and gun's bestiary is written in the hero's own design
language (`SIDE_MAP_FOES` in `control/lib/graph/gameworld/platformer-game.js`). Its robots are animals carried into the
toy hero robot by the herobot ooze, each keeping its own animal's face, never a person's. Its critters are the game's own,
made by the mascot ooze. The foes are drawn in the hero's cel light.

Its last room may hold a boss (the chain's `boss`, an id from the roster in
`control/lib/graph/gameworld/bosses.js`). The boss stands three metres in from the far wall, held to the lane, and its
fall ends the level (`side-map/boss-cast.js`). Its health is a column of ticks in the HUD at the top right, opposite the hero's, never over its head
(`side-map/hud.js`, drawn while it fights). A boss is a robot of the hero's own family: his body and his toy suit, at
its own build and height. Its face is never a person's, because the hero alone keeps the open face. The face is its theme
instead: a mask, a visor, a grille, one eye, a screen, a beast's head or an object. It always has eyes, lit in its signal
colour, because the gaze is the aim and the light is the tell. The signal glows as the boss winds up a shot, flashes as
it fires, and lights the room round its face (`control/lib/graph/worlds/controllable/tell.js`). A boss's colour is the
hue its level holds back for its boss, so it stands out of every zone that leads to it; its theme lives in its head and
its signal. The first is Crucible: its head is a crucible of molten metal, on a brute's body, and it lobs.

Its heroes are the herobots (`control/lib/graph/gameworld/herobots.js`): Galaxy Boy with the buster on his arm, and Zero
Boy, Galaxy Boy in indigo with a yellow ponytail and a saber.

Galaxy Boy has a co-star, Astro Girl, so the game is theirs together. She is Zero Boy's sister: his colours and his saber
on her own figure (the female cast, slimmer and longer at the boys' height), a girl's face on the boys' kid cast (larger
almond eyes under a flicked lash, thinner brows, a smaller nose and mouth, a softer chin), twin tails and swept-back fins
off her helm, a bodice over her chest in the suit (the toy suit's `chest: 'bodice'`) and nothing at her hips. A game
with a co-star (the book's `characters.costar`) stands both at the start of each side map, and before every level the
player picks who goes (the rail's `setup` pick, `pilot`); the other leaves as the level starts. The title is both names. Zero Boy plays Galaxy Boy's feel with the saber in the
buster's place (`gameworld/feel/saber.js`). In the air the press is a cut at what is ahead, the jump going on under it, never held up. His three cuts chain on the
fire press and never move him, and they deal
damage on the buster's scale. Each cut plants his feet as his body swings into it, one leg forward and one back, and
holds that split from cut to cut until the string ends (a move's `plant`, `gameworld/combos.js`; its footwork
`plantAt` in `polygonizer/hero-swing-body.js`). His blade is a strand of the charged shot: a white-hot core in the blade's hue, with streaks running
up it and the charge's bloom round it. Each cut is drawn as a slash that sweeps open in that colour and lights what it
crosses.

Galaxy Boy jumps 2.24 m, and the map lays its gaps and ledges by that reach. His jump is his own (`jumpPoised`,
`polygonizer/hero-jump.js`, named by his feel card's `jumps`): one pose held the whole flight, the knee away from the
buster drawn up so he is balanced to fire, the legs reaching down only before the floor. On a pad his card's `pad`
fires on the left face and dashes on the top one, beside the triggers. His dash is his own too (`dashPoised`, named by
the card's `jumps.dash`): a hard lean, streamlined, the off knee forward with its foot swept back and pointed, the
buster side's foot back on its toes, the arms on a clock face (facing 3 o'clock: the buster's forearm at 4, the free
arm's at 7); on the ground it throws dust back off his feet (`gameworld/feel/round-look.js` DASH_DUST), in the
air none. As he fires his buster arm comes up level along his facing, and the shot leaves from the cannon at its end
(the rule's `buster.muzzle`, measured off his figure: `worlds/controllable/buster.js`); it is his right arm whichever
way he faces.

The hero's body sets the screen. Galaxy Boy's is the toy hero robot's (`proportions: 'herobot'`, about four and a half
heads, adult-limbed): a game body of its own, too real for a mascot's.

## What holds it

The map's laws, measured on its layout: one screen thick, both walls of a shaft in the frame, every gap and ledge made
by the move it teaches (across zones too), rests within three kicks, a rising frame the climb outpaces, light at the
top, the next place seen first, a checkpoint a zone, ladders on floors, stakes that only rise, one new thing a zone, the
closed parts painted, the boss's colour its own, nothing built outside the camera's path, the icing's things blocking
and hiding nothing. They advise; none refuses.
They are `control/lib/graph/gameworld/side-map/laws.js`, read over the layout and, where it is given, its dress.

The eyes gate is the operator's: the map read as a drawing, the level played on its page.

## The HUD

The screen is the level's, so the HUD holds to its corner. The hero's energy is a column of ticks at the top left,
filling from the foot. A special weapon's energy stands beside it while one is held (none is yet: the buster has no
energy of its own). The boss's column stands at the top right while they fight. READY flashes as a life starts, with the
lives left under it: lives show when they change, not all the time. The keys show for the first seconds. There is no
radar and no ring: the foes are read on the screen.

Three screens hold the level while they are up:

- **The intro card,** as a level with a boss starts: a band across the screen with the boss's name in its hue, its
  world, its tell in a line and what its fall gives. Any button, or three seconds, and READY.
- **The start menu** (Enter): the weapons in the order earned, the buster first and the slots not yet won locked; the
  energy columns at full size; the lives.
- **GAME OVER,** when the last life goes: the gate reached, Continue (the lives back, from that gate) or Give up (the
  level lost). Losing costs time, not progress.

The parts are `control/lib/graph/gameworld/side-map/hud.js`, drawn in the game's look (`docs/mana-ui.md`, "The side
map's HUD").

## The sound

Every thing the screen shows doing something says it: the buster's tap and its charge (a hum rising as it fills, then
the round it lets go), the dash, the wall kick, a blow taken; a robot struck, a heavy's armour glancing the round off, a
wreck; a foe's round leaving; the boss's rock heaved, landing or shot apart; the shutter behind the hero; the boss's
treads and the steam off his back; a foe stomped on. The effects sit under the music (at half its level), so a busy fire
never buries it. Each foe says what it does: a robot sparks on as it comes into
the frame, the frog croaks, a hopper springs, a charger revs and slams, a flier swells into its dive, a turret fires
its own round. What is off the screen is silent, as it is unseen. Under it, an electronic score: the level's piece, a
fight piece the tension crosses into, the boss's own piece once his room shuts, a stinger as the level is won or lost. The words and how a game changes them are in
`docs/game-audio.md`.

## In the book

A side map level has its page in its world's gameworld bible (`/bible`, its `#sidemaps` section, `side-map/book.js`).
The page is read off the map as its level builds it: on the level's or the world's geocube, for the side map's hero, in
the world's feel. The book and the game therefore never disagree.

- **The elevation**, as the side map draws it (`drawing.js`): its zones numbered, its rulers, the bot's line through it,
  its checkpoints, doors, ladders and pickups, where the dress places its things, and its laws.
- **A row a zone:** its place (indoors or out, its material, its key), its run (across, up, down, a room), its size in
  screens, what it is for (what it teaches, its beat, its climb, its drop), and its spawners, pickups and crates.
- **The laws:** every law the map is held to and what each says. This is the machine gate, measured on the map as
  built; the eyes gate is the person's, who plays it.

The level's own page carries a small plan of its zones in their places' keys.

## Not yet

Things that move beside the way (the benchmark says them missing), the boss's second form, the weapon its fall gives the hero, the boss's fight in
its room, the hero's climb clip seen from behind. After them: a metroidvania (the zones as rooms on a grid, doors gated by powers, the map
shown in the game; its box laid in greybox: [metroidvania-map.md](metroidvania-map.md)), and the 3D platformer's courses told the same way.

## Guard stations

An across run can specify one station per spawner. The opening's market uses
`{ run: 'across', screens: 4, teach: 'advanced', spawners: 2, stations: ['rush', 'swoop'] }`.
The first guard needs room to charge. The second moves forward to threaten the approach.
The bestiary list still determines which foe fills each role.

The level keeps its hatches, platform geometry and checkpoints. A guard can move up to
0.6 screens from its hatch onto a nearby floor with a clear approach. The search splits
floors at crates and leaves at least 0.55 screens between neighbouring guards when
repositioning. A missing station or an impossible request keeps the hatch position.
The side-map encounter table defines the distances in metres.

| Station | Purpose |
| --- | --- |
| watch | Give a patroller room to turn. |
| volley | Keep a clear approach to a stationary sentry. |
| vault | Give a hopping enemy room on both sides. |
| rush | Leave eight metres for the first charge. |
| heavy | Leave ten metres for a heavy charge. |
| swoop | Move the drone's join point toward the approach. |
| cover | Move a rear sentry toward the preceding threat. |

In the opening, the two chargers at the market and bridge can now meet a running
hero on a stretch of level ground. Test the route with both a ranged and a melee
pilot. A shot can interrupt a charge early, so measure actual travel separately
from available floor.

## Optional upper routes

An across run can carry a `gantry` array. Measure each span in metres from the run entrance along the lane and above its starting floor. For example, on a flat rest run with a regular Galaxy Boy jump, try

```js
{ run: 'across', screens: 2, beat: 'rest', gantry: [
  { start: 5, end: 10, rise: 1.96 },
  { start: 10, end: 13, rise: 1.96, fragile: true },
  { start: 15, end: 20, rise: 1.96 },
] }
```

Keep spans ordered and at least a metre wide. Leave a takeoff floor at the first edge and headroom on the lower path. Layout checks the frame and estimates jump reach. Play the route with the intended pilots to check actual timing.

The camera zone carries the resolved surfaces to both the renderer and the movement rule. Only the pilot lands on them, from above. Down drops through. Ground probes for walking foes still see the original floor. A fragile span needs a continuous floor beneath it. It shakes on landing, falls after 0.82 seconds and returns four seconds after contact. Each span has its own timer in the running world.

## Outdoor panoramas

Give an open horizontal run a skyline and a mechanical deck with a `panorama` on its zone.

```js
{ run: 'across', screens: 3, beat: 'rest', open: true,
  panorama: { theme: 'relay' } }
```

Choose `relay` for the blue radio skyline or `sunrise` for clouds and a suspension bridge. The browser draws a deterministic sky for both. Keep that default on hosts without image generation unless the user supplies art.

Where an agent has image generation, it can supply an optional painted horizon. For example, set `panorama: { theme: 'sunrise', image: 'sky/dawn.webp' }` and ship that file relative to the level HTML. Use a roughly 2:1 image with its main features inside the central two thirds. Leave out actors, platforms, foreground cables and UI. Use a relative path of simple directory and file names with a PNG, JPEG or WebP extension. The renderer keeps the procedural sky until the image loads.

The camera pans slowly across the horizon, faster past the bridge cables and at full speed past the deck. The floor art follows the clipped floor spans. None of these visual layers participates in ground probes. A run without a panorama keeps its existing dressing.

## Reading attacks at side-map scale

The combat view runs on side maps with a pilotable buster or a moveset with strike effects. Cel pilots use a coloured edge light on the existing normals, with the face mostly excluded. Other figures keep their ink. A buster shot pushes the arm back before the torso follows. Blade cuts wind up and follow through on their normalized swing time. The final cut has a longer trail.

The rig writes a fresh pose before the view adds its offsets. A dash keeps two previous poses using the existing bone geometry. A shared triangle buffer draws projectile wakes, muzzle stars, hit sparks and fragments. The simulation clock drives their ages. All of this is presentation only. Keep contact windows, damage and floor probes in the movement and combat rules.

### Powered attacks

For pilots with a Crush meter, the power view uses one extra mesh. Charge bands follow the unlocked tiers. The top buster shot carries its own orbit. Lightning Step traces the dive angle before leaving a forked trail, and Moondragon spirals up from takeoff.

Both ultimates use the same simulation event. Galaxy Crush pulls streaks into the disk and ejects two jets. A Star Saber pilot draws a seven-point seal and five alternating cuts. Their brightest frame follows the burst flag, 0.72 seconds into the default 1.6-second move. Change the rule's beat to retime both the hit and its visual cue.

## Ground and depth

Use a zone's optional `deckProfile` to dress the existing solid surfaces. Pick `roof` for blue steel, `relay` for antenna dishes and exposed trusses, `bridge` for ivory flight decks, `market` for neon, `plant` for amber industrial stairs, or `tower` for violet shafts. The `foundry` and `reactor` profiles add moving machinery behind a room's floor.

Keep the brightest continuous detail on the playable edge. Use broken vertical light strips on climbable walls. Near-side braces, cables and conduit stay below the foot plane. The contact shadow follows the grounded pilot and clips to the current span. One-way and collapsing gantries keep their own visual treatment.

Combine `deckProfile: 'bridge'` with `panorama: { theme: 'sunrise' }` or `deckProfile: 'relay'` with `panorama: { theme: 'relay' }` on an open horizontal run. Both support a local image or the built-in drawn sky. The sky is projected beneath the deck using the same camera and scroll as the horizon. Appearance changes never add ground hits or move the camera.

### Combat lighting

Decks reuse the six nearby shot lights. The material directs a narrow highlight along the walking surface and a softer wash onto armour and supports. A separate uniform follows the active pilot's charge, dive, rise or ultimate without displacing other lights. It clears when the pilot releases the attack, goes down or leaves the scene. The highlight approximates brushed metal and does not render a second view of the scene. It has no occlusion test, so nearby panels can catch light across a gap.

### Sparks and damage

Use the spark fan in `spark-view.js` with the combat streak buffer. Its inputs are a world-space origin, fan angle in the Y/Z plane, age in seconds, seed and style. Sample it on the world clock so it pauses with a hit. Use `wire` for electrical snaps, `scrape` for bright metal contact, `hit` for the initial spray and `fault` for delayed embers. Deck decoration exposes terminal positions on the update function. Keep terminals below walking height and well apart.

The active blade samples the nearest entering face of a deck span or wall. It shortens only the rendered endpoint and emits at most once every 85 ms. Unskinned levels without deck metadata do not emit surface sparks. The damage shader follows each enemy plate in local space. Below half health, a periodic spray indicates a fault and speeds up at quarter health. All of these cues leave hit detection, destructibility, damage and movement to the simulation.

### Orbital suits

The toy armour language accepts `orbit: 'flight'` for a shallow chest arc and round centre, or `orbit: 'comet'` for a swept chevron and diamond. Both fit the trim to the shell profile. The round caps and side pivots attach to the upper arms. Equipping chest gear enlarges the caps and carries the starfield into the pivots. Omit `orbit` for the original toy armour. Both pilots use `collar: 'none'` so the neck can turn freely below the helmet.

The orbital chest includes a separate lower wrap. The flight profile curves slightly below the abdomen and the comet profile dips to a point. The side lights follow the chest upgrade. Set ornament to zero to remove the waist stripe and side lights. The wrap remains available with `brief: 'none'`.

Keep the suit continuous at the hips. A rigid triangle split by dominant bone leaves alternating points on opposite sides of a moving joint. The cel-shaded orbital pilots retain per-vertex weights across the pelvis, thighs and knee folds. The remaining parts still use rigid transforms. When updating an existing level, remap joint indices by bone name and replace both sides of the seam together.

### Orbital pilot movement

The combat channel layers movement on a freshly sampled orbital rig. The flight suit braces the right arm and tucks into a jump. The comet suit sweeps the arms back and opens the trailing leg. Read lateral speed from side-map displacement and landing strength from the last airborne vertical velocity. Solve the knees against the animated ankle during compression. The movement layer yields to shots, cuts, wall contact, tumbles and special jumps. Keep state on the rig and use simulation time so a paused frame holds its pose.

### Helmet follow-through

The orbital twin tails use the head's hair face range. Each five-sided sweep has six links. Leave its tie and first ring fixed, then rotate the remaining sections from their resting lengths. Both tails react to travel, heading, head tilt and vertical velocity on simulation time. The optional ink hull follows the same vertices. The dash trail captures the current hair pose. Other hair layouts stay rigid when the sweep topology is unavailable.

### Action and contact

Sample combat gestures from the current swing phase or shot time. Keep recoil, shoulder rotation and leg counterbalance on the displayed skeleton. The simulation still decides when attacks connect. Test support a short distance ahead of the pilot across all adjacent deck spans so a panel seam never triggers the ledge pose. Drive contact sparks from changes in travel speed and wall contact. Use simulation time so pausing a replay holds the pose and sparks together.

### Robot edge lighting

The eight orbital enemy types, Bulwark and Drake share the pilots' view-dependent edge lighting. Use a narrower reflection on metal, with cool upper edges and a restrained warm bounce underneath. Leave broad panels saturated, preserve dark joints and keep warning colours visible. The combat room's ink comparison remains available.
