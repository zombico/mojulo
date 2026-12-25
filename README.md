![mojulo, a 3D creative studio for your agent, over a world it made: an island city at dusk, its coast running up from a dark sea to a waterfront and lit towers. Beneath, three steps: your idea, in words, a sketch or a plan; one studio for design, heroes, worlds, music and film; and a game to play, in a browser or your engine](docs/images/nutshell.png)

[![npm](https://img.shields.io/npm/v/mojulo)](https://www.npmjs.com/package/mojulo)
[![license](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)
[![node](https://img.shields.io/badge/node-%E2%89%A522.14-brightgreen)](control/package.json)

Make a game with your agent, from the idea to a first level you play. Mojulo turns the agent you already use into a studio: it designs the game with you, makes its heroes, its worlds, its music and its cutscenes, and hands you a level that runs in your browser, or the assets, animation and levels your team opens in Godot, Unity, Unreal or Blender. The same studio makes the smaller things too: an object to 3D-print, a character, a room, a city at real scale.

You bring the idea, in words, a sketch or a plan; it brings the craft. Change anything by asking, and everything that uses it changes too, and what you make stays yours. It works in Claude Code, Codex, the Claude app, ChatGPT or any MCP host. No API key, no account, no telemetry.

## Get started

**In Claude Code**, add the plugin:

```
/plugin marketplace add zombico/mojulo
/plugin install mojulo@mojulo
```

Claude Code installs mojulo itself, and the plugin adds a skill for each way in ([plugins/mojulo](plugins/mojulo/README.md)). The Claude app's plugin directory (**Customize > Plugins**) lists an earlier mojulo, 3.0, which cannot be updated there yet: for this version, add this repository's marketplace as above. With both installed, this one wins, and your work in `~/.mojulo/` carries over.

**Any other agent** (Codex, Claude Desktop, Hermes, any MCP host):

```bash
npx mojulo init
```

You need **Node 22.14+**. `init` finds the agents on your machine, asks once for each, and opens the dashboard at `http://localhost:3001`. Use the plugin or `init`, not both. In ChatGPT: [Mojulo for ChatGPT](plugins/mojulo-chatgpt/README.md).

Then start a fresh agent session and ask for something: **"a case for my Raspberry Pi"**, **"a lake in the hills at sunset"**, **"make me a kart racer"**. Or ask **"what is this?"** for a tour: with nothing in mind yet, it offers five ways to start (a character, a game, an object, a 3D exhibit, or a home or a room).

Nothing on your machine at all? In the Claude app, Grok chat, Google AI Studio or Meta Muse, tell the agent: *Open a Linux box and install the mojulo npm package in it.* In ChatGPT, say the same in work mode. [More on where it runs.](#where-it-runs)

<details>
<summary>Wire it by hand</summary>

```bash
# Claude Code without the plugin (--scope user makes mojulo available in every project):
claude mcp add --scope user mojulo -- npx -y mojulo

# Codex: add to ~/.codex/config.toml
[mcp_servers.mojulo]
command = "npx"
args = ["-y", "mojulo"]
```

```jsonc
// Claude Desktop: add under "mcpServers" in claude_desktop_config.json, then restart.
// If it fails with "spawn npx ENOENT", replace "npx" with the absolute path from `which npx`.
"mojulo": { "command": "npx", "args": ["-y", "mojulo"] }
```

Open the dashboard on its own with `npx -y mojulo-ui`.

</details>

## How a session goes

- **Say what you want, or pick a start.** A thing asked for plainly is made at once.
- **Bring what you have.** Sketches, a floor plan, a document, a photo, lore, rules, a 3D model you already own. Each one is used, or you are told why it was set aside; nothing is quietly dropped, and you are not asked again what it already said.
- **For a game, a home or an exhibit, a few questions first.** One at a time, only what you alone can answer, then it says back what it will make before it makes anything.
- **Look, play, change it by asking.** Everything that uses what you changed changes with it.

---

## Worlds

| | |
|---|---|
| ![A sandstone draw in the look of a sixth-generation console game: a sandy trail between flat-shaded boulders, a dark red bluff rising on the right, and far ahead a domed desert stronghold on its stepped butte, hazy pink against a mauve range](docs/images/world-horizon-gen6.jpg) | ![The same draw in the look of a seventh-generation console game: dry grass and wildflowers, cracked boulders, the bluff's banded red rock in sun, and the stronghold on its butte standing in the haze over the dunes](docs/images/world-horizon-gen7.jpg) |

<sub>One zone of a world of zones, in a sixth-generation look and a seventh. The hold on the horizon is the world's heart, two zones away, where it really lies.</sub>

A world is generated in layers, and each layer reads the ones before it, so the whole agrees without anyone holding it together by hand.

- **The look comes from a sentence.** "A cold stone night lit by fire", "sherbet pastels: peach ground, pink blossom, a mint accent." Its colours are worked out from what you say, around any colour you name.
- **The hour moves the light, never the paint.** The same land at dawn, at noon and at dusk.
- **The ground is read from the shape of the land.** The trail is path, the shore is sand, a stream's banks are wet, a steep face is bare rock and the foot of a cliff is scree, and the rock beneath breaks through the soil where that rock would: limestone as pavement, sandstone as flats.
- **What lives there keeps to its ground.** Trees, grass, shrubs and flowers, moss, rock plants on the scree, animals where they belong, all painted in the world's own colours.
- **Towns stand on that land, at that hour.** Streets laid on the slope, each plot levelled, buildings in the place's style: an American street, a Japanese post town, a Moroccan medina, a Javanese kampung, a whole city at real scale.
- **Zones see each other.** A world of many zones keeps its geography on every skyline. Each zone's far look is read from its own level, so the hold two zones away stands at its real bearing, in its own stone and light, and only where it rises clear of the land between.

The same recipe makes the same world on any machine. Change one layer and the layers that read it follow.

| | | |
|---|---|---|
| ![A dirt trail winding up a green valley between cracked boulders, a grey cliff on the left and young trees, pale hills far off](docs/images/geocube-valley.jpg) | ![A dry golden meadow with a pale boulder, pink-leaved orchard trees and snowy hills behind](docs/images/geocube-orchard.jpg) | ![A grey limestone escarpment above dry grass, thin autumn trees, a sand-coloured range fading in the haze](docs/images/geocube-crags.jpg) |
| <sub>A valley trail, walked</sub> | <sub>An orchard in dry grass</sub> | <sub>Limestone crags in autumn</sub> |
| ![An island from the sea: a banded stone mesa over a red beach, turquoise shallows round it](docs/images/geocube-island.jpg) | ![A small town of tiled roofs and a chapel on a winding street, in a green hollow under a grey cliff](docs/images/geocube-town.jpg) | ![A rust-red mesa streaked with frost on a sandy plain under an orange sky](docs/images/geocube-mars.jpg) |
| <sub>An island from the sea</sub> | <sub>A town under its cliff</sub> | <sub>Another planet: Mars</sub> |

Caverns, islands, planets, a historic city in its period. Walk them in the browser, and turn on destruction: glass shatters, brick blasts apart, and what loses its support comes down under its own weight. Give them a score and sound made from scratch, and film them: flythroughs and cutscenes with actors who play a role from a script. More: [destructible environments](docs/rupa.md), [cinematics](docs/cinematics.md).

## Characters

![Thirteen generated heads in two rows. The anime row, cel-shaded with ink outlines, each dressed for their part: a heroine with long pink hair in a mustard sundress, a lead with dark hair in a green adventurer's tunic, a rival with a sleek purple bob in a duelist's dark red cape, a princess with a black hime cut in ivory and gold, a stoic with short white hair in a navy warden's coat, a kid with messy golden hair and a single upright strand in a blue tee, and a fighter with tall blue spiked hair in an orange gi. The realistic row, each in their own clothes: a western man of 38 with a short crop in a dark suit, an east Asian woman of 27 with long dark hair in a white blouse, an African man of 45 in a black leather jacket, a Latin woman of 33 with shoulder-length black hair in a yellow sundress, a south Asian man of 24 with a full beard in a grey sweatshirt, and a Mediterranean woman of 46 with long brown hair in a high-collared white shirt](docs/images/character-heads.jpg)

<sub>Anime heads from a word or two each (heroine, lead, rival, princess, stoic, kid, and a lead with spiked hair), dressed for the part; realistic faces rolled from a seed, a people and an age.</sub>

Faces are generated, not picked from a library. The anime head is drawn as that tradition draws one: the line of the nose, the band of the lid, the block of the brow, the light in the eye. The realistic head is built from its parts: the brow, the eye sockets, the cheekbones, the nose, the lips, a jaw on its hinge, the ears, and the teeth and tongue inside. Each feature takes one of a few named shapes (a chin pointed, soft, heart-shaped or strong; a nose button, fine, soft or classical), and they are chosen to agree on one character, from soft to angular and from delicate to strong, around the average face of a man or a woman. Say what matters ("a soft chin, a classical nose, thick brows") and the rest is rolled around it. The same seed gives the same face every time; another seed gives a stranger. Realistic faces go to your engine and your 3D tools ready to act: expressions and their blends, a glance, a blink, the mouth shaped to the words.

![Four bodies side by side at their own heights, facing front: a man and a woman, then the same pair recast as saikyo, hulking but lean, with big arms, a full chest and a blocked core](docs/images/body-types.jpg)

<sub>Male and female, then both recast as saikyo, each at its own height.</sub>

A body type changes the skeleton, not just the surface. Saikyo is hulking but lean: big arms, a full chest and a blocked core, sweeping lats, strong legs, its muscles laid on the body from a card of masses you can dial from a few shapes to every head of every muscle. Everything else reads the new skeleton (the flesh, the balance, the rig, the clothes, the animation), so a costume fits every body and every move plays in each. Realistic bodies take dials for bulk, tone, weight and height, and no two people of one height share one head. A mascot is designed backwards from what it stands for; creatures walk on four legs, as centaurs, as dragons.

<table>
<tr>
<td width="50%"><img src="docs/images/character-outfits.jpg" alt="One anime heroine, a golden bob and a guard's crimson dress, shown front, three-quarter and back in her own clothes and in six alternate outfits: a crimson parade jacket with gold frogging and a navy cape; an open teal vest over a rolled-sleeve shirt; a pale pilgrim's tunic and tabard with an amber pendant; a slate wool greatcoat and a fur hat; an open desert robe over indigo trousers with a headscarf; a dark hooded travelling cloak"></td>
<td width="50%"><img src="docs/images/character-coral.jpg" alt="Coral, a realistic special-forces operative in a black combat shirt, dark green cargo trousers, boots and a belt of pouches, shown front, three-quarter and back, then low in his crouch walk"></td>
</tr>
<tr>
<td><sub>A wardrobe: Artesia's alternate outfits, over the same body, face and hair.</sub></td>
<td><sub>Moves: Coral's crouch, crawl, climb and ledge hang, what a stealth game needs.</sub></td>
</tr>
</table>

The rest is generated the same way, from words. Dress a character as a costume designer would: the cut, the cloth, the colours and the trim, a hussar jacket with gold frogging, a wool greatcoat and a fur hat. A character can keep a whole wardrobe, and in a game each outfit is a cosmetic skin, earned as you play. Every character comes rigged and animated, ready for a game or your 3D tools. Bring a model of your own (GLB, VRM, glTF, OBJ, STL) and it is read, measured and rigged as a body or a mascot. More: [the realistic body](docs/realistic-body.md), [garments](docs/garment-principles.md).

## How characters move

![Five panels on how a character is rigged. One: the stick, named joints from the head to the ankles joined by bones. Two: each joint's range seen from the side, the shoulder a 180-degree cone, the elbow a 150-degree hinge that folds forward, the hip a 62-degree cone, the knee a 150-degree hinge that folds back. Three: a pose written in words (left arm up, right arm out with the elbow bent, right knee raised, a twist) and the stick standing in it over its rest. Four: the same pose wrapped in rings of skin coloured by the bone each rides, the elbow's ring shared by the upper arm and the forearm. Five: the pose on an adult, a brute and a chibi, and out to the World page, a GLB with its skeleton, and Blender, Godot, Unity and Unreal](docs/images/stick-rig.jpg)

Under every character is the same stick: named joints from the head to the ankles, each with the range a body has. A shoulder swings in a wide cone and a hip in a narrow one; an elbow folds only forward and a knee only back, so no pose can take a joint past what it can do. The skin is bound to the bones by name, and at a joint a ring of it is shared between the two bones that meet there, so it bends instead of creasing. Proportions are a dial on the same joints, so a move made once plays on every body, from the adult to the chibi, and the skeleton goes with the model to your engine and your 3D tools.

**You direct it in conversation.** A pose or a move is words, not keyframes: "raise his right knee, the arm out and the elbow bent", "a heavier walk that drags the left foot", "make the roll slower". The agent writes those words into the character's recipe, the same words make the same move every time, and a change remakes only the move it names. You look at it and say what to change next.

**Templates are saved tunings.** Each template keeps its feel as a card of numbers in mojulo's code ([the cards](control/lib/graph/gameworld/feel/cards.js)): how fast the hero walks, runs and sprints, how long a roll lasts and which of its frames are safe, how long a blow winds up, lands and recovers, and how far its wind-up and follow-through swing. A game started from a template begins with its card. Ask for a faster roll or a lighter step and your game's own numbers are set over it; ask for something between two templates and the two cards are blended. The rest of the card stays as it was, and because the cards are open code, a template itself can be retuned, and every game made from it reads the new numbers.

## Gameplay

Bring an idea, a sketch, a map or a design document. In one session the agent takes it to a first level: who is in it, what the player does again and again, the level built, how it feels.

**How it feels decides what game it is.** Feel is numbers: how fast the hero reaches top speed, how long a jump gathers before it leaves the ground, how long it hangs at the top, how far you can steer in the air, how long after running off a ledge you can still jump, how long a roll keeps you safe. Tune them one way and you have a platformer: no gather, instant turns, a jump cut short when you let go, a moment's grace off every edge. Tune them another and it is a soulslike: no jump at all, every blow committed for a third of a second, a roll that keeps you safe for most of its length, one stamina pool for running, guarding and swinging, three flasks drunk slowly. A stealth game walks carefully and rolls slowly with no safety in it; an action game hits top speed at once and freezes both bodies on a hit.

**The level follows the feel.** Every jump the hero can make is measured by playing the hero's own movement, and the level's gaps and ledges are sized from those measures, each one teaching the move it needs. Make the jump heavier and the course is laid again for it. Every level is played through to its win by the machine before you get it; whether it is the game you want is yours to say, by playing it.

- **It comes as a game:** a start screen, menus, a HUD, pause, results between levels and the next level after. Enemies from grunts to a boss; two to four players on one screen or split screen.
- **Any kind of game you know:** a platformer, a side-scrolling run and gun or beat-em-up, a metroidvania, a party RPG or an action RPG, a stealth mission, a first-person or arena shooter, flight and space combat, mech action, racing, fighting, sports, rhythm, puzzle, farming, tower defence, strategy, a board game, a pen-and-paper RPG with its printed game book. [What can be made today](docs/tool-surface/hillclimb.md#the-genre-probes).
- **Or say it in one sentence** and get a whole first game to change: "a split screen deathmatch for four friends", "a stealth game: sneak past the guards to reach the exit".

More: [from nothing to a first level](docs/zero-to-level-one.md), [foes](docs/foes.md), [local multiplayer](docs/local-multiplayer-principles.md).

### Start with these templates

Each of these is a demo, a first level you can play in the browser, and a template you can start your own from. Ask for one by name: it gives your game its structure, its feel and how it is seen, and the name, the hero, the world and the story are yours. Say where yours departs (its levels, its action, its hero or its world) and the rest is kept.

<table>
<tr>
<td width="33%" valign="top">
<a href="https://zombico.github.io/TF-warlords-of-mars-mojulo-demo/"><img src="docs/images/warlords-of-mars-cover.jpg" alt="Cover art of the Vanguard watching sunrise over Mars from an asteroid" width="260"></a><br>
<b><a href="https://zombico.github.io/TF-warlords-of-mars-mojulo-demo/">Warlords of Mars</a></b><br>
<sub><i>Mech action, after Armored Core.</i> Pilot a mining company’s frame in the asteroid belt. Scan rocks, escort ore bound for Mars and refit your frame between missions.<br><a href="https://zombico.github.io/TF-warlords-of-mars-mojulo-demo/">Play</a> · <a href="docs/images/warlords-of-mars.jpg">Screenshot</a> · <a href="https://github.com/zombico/TF-warlords-of-mars-mojulo-demo">Source</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://zombico.github.io/galaxy-boy-astro-girl-mojulo-demo/"><img src="docs/images/galaxy-boy-astro-girl-cover.jpg" alt="Astro Girl leading Galaxy Boy above an orbital city" width="260"></a><br>
<b><a href="https://zombico.github.io/galaxy-boy-astro-girl-mojulo-demo/">Galaxy Boy &amp; Astro Girl</a></b><br>
<sub><i>Side-scrolling action, after Mega Man X and Metroid.</i> Choose Galaxy Boy’s arm cannon or Astro Girl’s saber. Dash and wall-kick your way to Drake in Regular or Fully Powered mode.<br><a href="https://zombico.github.io/galaxy-boy-astro-girl-mojulo-demo/">Play</a> · <a href="docs/images/galaxy-boy-astro-girl.jpg">Screenshot</a> · <a href="https://github.com/zombico/galaxy-boy-astro-girl-mojulo-demo">Source</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://zombico.github.io/fallen-angel-mojulo-demo/"><img src="docs/images/fallen-angel-devils-neon.jpg" alt="Fallen Angel: Lucien, sword raised, surrounded by monsters in the Devil's Neon" width="260"></a><br>
<b><a href="https://zombico.github.io/fallen-angel-mojulo-demo/">Fallen Angel</a></b><br>
<sub><i>Stylish action, after Devil May Cry and Bayonetta.</i> Long sword strings, launchers and air combos, guns between, a meter that fills to a transformation, rooms that break.<br><a href="https://zombico.github.io/fallen-angel-mojulo-demo/">Play</a> · <a href="https://github.com/zombico/fallen-angel-mojulo-demo">Source</a></sub>
</td>
</tr>
<tr>
<td width="33%" valign="top">
<a href="https://zombico.github.io/fable-of-artesia-mojulo-demo/"><img src="docs/images/fable-of-artesia-cover.jpg" alt="Cover art of Artesia in a red cape above the harbour of Lagoona" width="260"></a><br>
<b><a href="https://zombico.github.io/fable-of-artesia-mojulo-demo/">Fable of Artesia</a></b><br>
<sub><i>An action adventure or an action RPG, after A Link to the Past.</i> Guide Artesia from the coast road to the Storm Drake’s lair. Explore on foot or horseback and fight with sword and shield.<br><a href="https://zombico.github.io/fable-of-artesia-mojulo-demo/">Play</a> · <a href="docs/images/fable-of-artesia.jpg">Screenshot</a> · <a href="https://github.com/zombico/fable-of-artesia-mojulo-demo">Source</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://zombico.github.io/steel-serpents-mojulo-game-demo/"><img src="docs/images/steel-serpents.svg" alt="Steel Serpents — Tactical Stealth Action" width="260"></a><br>
<b><a href="https://zombico.github.io/steel-serpents-mojulo-game-demo/">Steel Serpents</a></b><br>
<sub><i>Stealth action, after Metal Gear Solid.</i> Infiltrate Hidden Jericho as Coral. Crawl behind cargo, climb past patrols and slip through the hangar unseen.<br><a href="https://zombico.github.io/steel-serpents-mojulo-game-demo/">Play</a> · <a href="https://github.com/zombico/steel-serpents-mojulo-game-demo">Source</a> · <a href="docs/images/steel-serpents-hidden-jericho.jpg">Screenshot</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://zombico.github.io/ebon-spirits-mojulo-demo/"><img src="docs/images/ebon-spirits-watchtower.jpg" alt="Ebon Spirits: the Warrior faces Horthval under the watchtower's bell, the dusk through the broken wall behind him" width="260"></a><br>
<b><a href="https://zombico.github.io/ebon-spirits-mojulo-demo/">Ebon Spirits</a></b><br>
<sub><i>A soulslike, after Dark Souls.</i> Committed blows, the roll and the guard on one stamina bar, bosses read by their wind-ups, one arena and one duel a level.<br><a href="https://zombico.github.io/ebon-spirits-mojulo-demo/">Play</a> · <a href="https://github.com/zombico/ebon-spirits-mojulo-demo">Source</a></sub>
</td>
</tr>
<tr>
<td width="33%" valign="top">
<a href="https://zombico.github.io/philosophers-stone/hd/index.html"><img src="docs/images/philosophers-stone-hd.jpg" alt="Philosopher's Stone: an eight by eight board of cut and rough gemstones, emerald, amethyst, sapphire, aquamarine, cinnabar and quartz, in a stone cell lit by a torch" width="260"></a><br>
<b><a href="https://zombico.github.io/philosophers-stone/hd/index.html">Philosopher's Stone</a></b><br>
<sub><i>A match-3, after Bejeweled.</i> Real minerals in a jeweller's light box, chains, specials and the Stone itself; a saga of levels, free play, and a trial against the fire.<br><a href="https://zombico.github.io/philosophers-stone/hd/index.html">Play</a> · <a href="https://github.com/zombico/philosophers-stone">Source</a></sub>
</td>
</tr>
</table>

<sub>Each made with mojulo 3.3.0.</sub>

## In pixels

| | |
|---|---|
| ![A kart race seen from behind the player's kart: a grey track between olive grass, rival karts ahead with their drivers, low-poly trees and a pale sky](docs/images/kart-race-3d.jpg) | ![The same race in pixel art: the frame drawn in large square pixels from one small palette, every kart and driver ringed in a dark outline, the grass flat greens](docs/images/kart-race-pixel.png) |

<sub>A kart race asked for in one sentence, then in pixels: the same race a moment apart. It plays the same; only the picture changes.</sub>

Any game or world can be drawn as pixel art. Ask for it in pixels and you get the look a pixel artist would call right, not a blurry shrink of the picture:

- **320×180, every pixel the same size.** The frame is scaled up by a whole number, so pixels stay square and even at any window size.
- **One small palette, held.** Thirty-two colours by default, read from what the level draws and then kept, so nothing flickers between colours. The scenery and the characters get their own colours, so a hero never fades into the ground. Or use your world's palette, or one you bring.
- **Characters outlined.** A one-pixel dark line runs round every character and vehicle, so they read on busy ground.
- **No shimmer.** Fine textures read as their colour, and where the view scrolls the camera moves in whole pixels.

Ask for more lines, fewer colours or no outline and the same game is drawn again. Characters can also be drawn straight to pixel sprites, in the colour limits of the 8-bit, 16-bit or 32-bit eras.

---

## Take it with you

Your game comes with its **game bible**, the book it is made from, open in the browser: the cover and the levels in the order they are played, the world map, the look of the land with a colour key for every palette, who lives there and what they build, a page for each level, the characters, the feel, the foes, the sound and the score. It is the design document your team works from, and it always matches the game, because both are read from the same recipe.

Changes are targeted. Each part of the bible carries your approval; change one thing and only what it touches is remade and comes back for another look, while everything you approved and did not touch stays as it was. What you changed by hand is left as you left it. Hand the game to your engine again and only mojulo's own folder is replaced: your scenes and project settings stay as you set them up.

| | What you get |
|---|---|
| **Play it** | A game in a folder for any web host, or a desktop app that runs offline. Any world opens in the browser to walk around. |
| **Open it in your engine** | A Godot 4, Unity 6, Unreal 5 or Blender project: each level's materials, light, sky, markers and cameras. |
| **Use it in 3D tools** | `.glb` with rigs and animation, and OpenUSD, at true scale. |
| **Print it** | STL or 3MF at true size in millimetres, ready for your slicer. |
| **Watch and hear it** | Flythroughs, turntables and films as video; music and sound effects as audio. |

Every export says plainly what did not make the trip. Whether it looks good is your call: nothing in mojulo claims a person has looked.

## More than games

### Homes and rooms

![A homeowner uploads their floor plan and asks, in their own words, for ideas for living in it. The house is built from the picture, and the living room, the dining room and the big bedroom are designed; asked for sage green walls and the sofa facing the windows, the living room is repainted and rearranged, shown from eye level before and after; then a walkthrough of the three rooms is filmed](docs/images/decor-demo.gif)

<sub>"We just moved in, here's our floor plan! Some ideas for how we could live in it?"</sub>

A room to redo, the home you moved into, a house from nothing, a shop or a café to fit out. Send a picture of your floor plan and you get your house built to the inch, each room designed in a style and a palette with furniture at true size. Ask for sage green walls and you see the room before and after. Bigger buildings are planned before they are built: a multi-level base, an office, a torch-lit dungeon ([the long tour](docs/tour.md#a-facility-planned-before-it-is-built) shows one).

### Useful things

![Eight useful things drawn as printable solids: a screw-on wall hook, a phone stand with a cable slot, a box with its lid beside it, a Raspberry Pi case with its standoffs; a storage bin, an M8 bolt with its nut and a washer, a pair of meshing spur gears, a stepper motor with a timing pulley on its shaft](docs/images/everyday-objects.jpg)

<sub>A wall hook, a phone stand, a box with a lid, a Raspberry Pi case; a storage bin, a bolt, nut and washer, meshing gears, a motor and its pulley.</sub>

The things around a house or a workshop: a hook for the hall, a stand for your phone, a case for a board, a bin for the drawer, a bracket, a spare part, a gear train. Say what it is for and the sizes that matter, and you get a solid at true size in millimetres, with real screw threads, holes cut for the bolts that go in them, and lids that fit their boxes. Change one measurement and the rest follows. Print it as STL or 3MF, or take it into your CAD tool.

### 3D exhibits

A concept to show a class or a gallery, fitted to who comes and how long they have: one exhibit, a guided tour, or a gallery of rooms. Science demos run on real laws; your knowledge stays yours, and nothing is claimed for you.

## Where it runs

On your machine (macOS, Windows, Linux) you get everything: the dashboard at `localhost:3001`, your work kept under `~/.mojulo/`, and any Blender, slicer, OpenSCAD or game engine you have, picked up automatically.

In a chat app's own Linux box, nothing touches your machine. Ask for the bundle (one zip with the playable page, the 3D model, a print file and the recipe) and keep it: on most hosts the box is gone when the session ends, and the recipe rebuilds the same thing at home. A box with no MCP client: tell the agent to run `npx mojulo orient` first.

<img alt="persistent" title="persistent" src="docs/images/tick-green.svg" width="14"> keeps your work · <img alt="ephemeral" title="ephemeral" src="docs/images/tick-blue.svg" width="14"> a throwaway box (keep the bundle). Blank means not verified yet, not "does not work".

| agent | macOS | Windows | Web agent's Linux box |
|---|:-:|:-:|:-:|
| Claude Code | <img alt="persistent" title="persistent" src="docs/images/tick-green.svg" width="14"> | <img alt="persistent" title="persistent" src="docs/images/tick-green.svg" width="14"> | |
| Claude app (macOS, Windows, web, iOS) | <img alt="persistent" title="persistent" src="docs/images/tick-green.svg" width="14"> | <img alt="persistent" title="persistent" src="docs/images/tick-green.svg" width="14"> | <img alt="ephemeral" title="ephemeral" src="docs/images/tick-blue.svg" width="14"> |
| ChatGPT (work mode; Codex) | <img alt="persistent" title="persistent" src="docs/images/tick-green.svg" width="14"> Codex | | <img alt="ephemeral" title="ephemeral" src="docs/images/tick-blue.svg" width="14"> |
| Hermes Agent | <img alt="persistent" title="persistent" src="docs/images/tick-green.svg" width="14"> | | |
| Grok (Build; chat) | <img alt="persistent" title="persistent" src="docs/images/tick-green.svg" width="14"> Build | | <img alt="ephemeral" title="ephemeral" src="docs/images/tick-blue.svg" width="14"> |
| Meta Muse (iOS, web, macOS app; one session across them) | | | <img alt="persistent" title="persistent" src="docs/images/tick-green.svg" width="14"> |
| Google AI Studio | | | <img alt="ephemeral" title="ephemeral" src="docs/images/tick-blue.svg" width="14"> |

## Your work stays yours

- **Everything is on your machine**, in `~/.mojulo/`. Exports are plain files you open in anything.
- **Keep what you like.** Ask to save something and it goes into your own cookbook, a local folder you can search later by describing what you made.
- **No telemetry.** Nothing is sent to the maintainer or to an analytics service. Full list of what touches the network: [docs/tech-requirements.md](docs/tech-requirements.md#network-posture).
- **Shared recipes can carry code.** Treat one from someone else like code.

It is for one person on their own machine, reachable only from localhost; don't expose it to the internet. [SECURITY.md](SECURITY.md), [TERMS.md](TERMS.md). The open-source mojulo is and stays Apache-2.0 with no external telemetry.

## How it works

For the [Mojulo 4.0 research branch](docs/4.0/MOJULO-4.md), try [The Violet Channel](research/cascade/README.md). Change the tide or move budget and see how the same saved world supports different decisions.

Everything you make is kept as a small recipe, not a heavy file. Your agent writes it; mojulo builds the real thing from it, the same way every time. That is why you can change anything by asking, why every place a piece shows up stays in step, and why something made in a throwaway box rebuilds the same at home. For the details: [docs/AGENT-REFERENCE.md](docs/AGENT-REFERENCE.md), [docs/tech-requirements.md](docs/tech-requirements.md), [AGENTS.md](AGENTS.md) (non-Claude hosts).

**Upgrading from 2.x?** Read [Upgrading from 2.x](control/CHANGELOG.md#upgrading-from-2x) first: an unpinned `npx mojulo` moves to 3.x on its next start, and 3.x re-encrypts saved provider keys so 2.x can no longer read them. The 2.x versions are unmaintained and have known security issues ([SECURITY.md](SECURITY.md#known-issues-in-2x)).

## Where the defaults come from

Mojulo's runners, functions and capabilities come from the creator's own study of game development: research drawn from interviews, and years of personal study of art direction and of how game systems are made. Claude helped translate that study and integrate it into mojulo's systems, so it works smoothly for the people using it. Everything mojulo makes is generated by its own code from the parameters in a recipe. It does not decompile games or take their assets, and it ships none. The defaults are a starting point: going beyond them takes iteration, by tuning the recipe, bringing your own references, looking at the result and revising.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[Apache License 2.0](LICENSE). The name is a trademark: fork freely, under your own name ([TRADEMARKS.md](TRADEMARKS.md)).
