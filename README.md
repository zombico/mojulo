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

Claude Code installs mojulo itself, and the plugin adds a skill for each way in ([plugins/mojulo](plugins/mojulo/README.md)). In the Claude app it is under **Customize > Plugins**.

**Any other agent** (Codex, Claude Desktop, Hermes, any MCP host):

```bash
npx mojulo init
```

You need **Node 22.14+**. `init` finds the agents on your machine, asks once for each, and opens the dashboard at `http://localhost:3001`. Use the plugin or `init`, not both. In ChatGPT: [Mojulo for ChatGPT](plugins/mojulo-chatgpt/README.md).

Then start a fresh agent session and ask for something: **"build a plywood chest of drawers"**, **"a longsword and a shield"**, **"a lake in the hills at sunset"**, **"make me a kart racer"**. Or ask **"what is this?"** for a tour: with nothing in mind yet, it offers five ways to start (a character, a game, an object, a 3D exhibit, or a home or a room).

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

## What you can make

Start small and go as far as you like: an object, the gear a hero carries, the hero, a place to put them in, a world that moves, a game to play in it.

### 3D objects

![A plywood chest of drawers pulled apart into its pieces: the two sides, the top and bottom, the divider, the back, four drawer boxes with their fronts, the drawer slides and the screws, each floating where it fits](docs/images/dresser-pieces.jpg)

<sub>"Build a plywood chest of drawers, 900 wide, four drawers."</sub>

Anything you can describe, at its real size, down to the pieces it is made of: furniture you can build, with its cut list, hardware and assembly order; a bracket for your shelf; a Raspberry Pi case. Print it at true size, or keep it as an OpenSCAD program you go on editing.

### Game items

![Eight game items on a dark ground: a longsword, a staff with a sapphire in a branching head, a heater shield, a recurve bow; a long-barrelled revolver with a walnut grip, a white pulse rifle with blue lights, a railgun with a scope and bipod, a vibroblade with a glowing edge](docs/images/game-items.jpg)

<sub>"A longsword, a mage's staff, a shield and a bow" · "a revolver, a pulse rifle, a railgun and a vibroblade."</sub>

Swords, staffs, shields and bows in a historical, elven or dwarven style; guns and knives, modern or from the future, in the finish you name. Karts, supercars, aircraft, spacecraft, boats, trains and walking mecha. The props that fill a level.

### Characters

![One anime heroine, a golden bob and a guard's crimson dress, shown front, three-quarter and back in her own clothes and in six alternate outfits: a crimson parade jacket with gold frogging and a navy cape; an open teal vest over a rolled-sleeve shirt; a pale pilgrim's tunic and tabard with an amber pendant; a slate wool greatcoat and a fur hat; an open desert robe over indigo trousers with a headscarf; a dark hooded travelling cloak](docs/images/character-outfits.jpg)

<sub>"Come up with some alternate outfits for Artesia. Let's have these be cosmetic, like a skin."</sub>

![Coral, a realistic special-forces operative in a black combat shirt, dark green cargo trousers, boots and a belt of pouches, shown front, three-quarter and back, then low in his crouch walk](docs/images/character-coral.jpg)

<sub>Coral, Steel Serpents' operative, with the moves a stealth game needs: his crouch, his crawl, his climb and his hang from a ledge.</sub>

Heroes in a realistic, cartoon or anime look, with faces that act; hair, clothes, armour and gear fitted to the body; creatures and animals mid-stride. Every character comes rigged and animated, ready for a game or your 3D tools. Bring a model of your own (GLB, VRM, glTF, OBJ, STL) and it is read, measured and rigged as a body or a mascot. More: [the realistic body](docs/realistic-body.md), [garments](docs/garment-principles.md).

Dress them as a costume designer would, in words: the cut, the cloth, the colours and the trim. A hussar jacket with gold frogging, a wool greatcoat and a fur hat, an open robe and a headscarf; piping along the seams, fleurs worked into the braid. A character can keep a whole wardrobe: alternate outfits over the same body, face and hair, so every move they have plays in each. In a game they are cosmetic skins: earned as you play, chosen between levels, and only the one worn is loaded.

### Homes and rooms

![A homeowner uploads their floor plan and asks, in their own words, for ideas for living in it. The house is built from the picture, and the living room, the dining room and the big bedroom are designed; asked for sage green walls and the sofa facing the windows, the living room is repainted and rearranged, shown from eye level before and after; then a walkthrough of the three rooms is filmed](docs/images/decor-demo.gif)

<sub>"We just moved in, here's our floor plan! Some ideas for how we could live in it?"</sub>

A room to redo, the home you moved into, a house from nothing, a shop or a café to fit out. Send a picture of your floor plan and you get your house built to the inch, each room designed in a style and a palette with furniture at true size. Ask for sage green walls and you see the room before and after. Bigger buildings are planned before they are built: a multi-level base, an office, a torch-lit dungeon ([the long tour](docs/tour.md#a-facility-planned-before-it-is-built) shows one).

### Worlds

| | |
|---|---|
| ![A sandstone draw in the look of a sixth-generation console game: a sandy trail between flat-shaded boulders, a dark red bluff rising on the right, and far ahead a domed desert stronghold on its stepped butte, hazy pink against a mauve range](docs/images/world-horizon-gen6.jpg) | ![The same draw in the look of a seventh-generation console game: dry grass and wildflowers, cracked boulders, the bluff's banded red rock in sun, and the stronghold on its butte standing in the haze over the dunes](docs/images/world-horizon-gen7.jpg) |

<sub>One zone of a world of zones, in a sixth-generation look and a seventh. The hold on the horizon is the world's heart, two zones away, where it really lies.</sub>

| | | |
|---|---|---|
| ![A dirt trail winding up a green valley between cracked boulders, a grey cliff on the left and young trees, pale hills far off](docs/images/geocube-valley.jpg) | ![A dry golden meadow with a pale boulder, pink-leaved orchard trees and snowy hills behind](docs/images/geocube-orchard.jpg) | ![A grey limestone escarpment above dry grass, thin autumn trees, a sand-coloured range fading in the haze](docs/images/geocube-crags.jpg) |
| <sub>A valley trail, walked</sub> | <sub>An orchard in dry grass</sub> | <sub>Limestone crags in autumn</sub> |
| ![An island from the sea: a banded stone mesa over a red beach, turquoise shallows round it](docs/images/geocube-island.jpg) | ![A small town of tiled roofs and a chapel on a winding street, in a green hollow under a grey cliff](docs/images/geocube-town.jpg) | ![A rust-red mesa streaked with frost on a sandy plain under an orange sky](docs/images/geocube-mars.jpg) |
| <sub>An island from the sea</sub> | <sub>A town under its cliff</sub> | <sub>Another planet: Mars</sub> |

Terrain from a sentence, from the painted look of a sixth-generation console game to the grass, leaves and rock of a seventh. A world of many zones keeps its geography on every skyline: the zones around you stand at their real bearings, in your land's own stone and light, hazier the farther they lie, and a castle or a stronghold sits behind its mountain instead of floating on it. Caverns, islands, planets; a historic city in its period; cities at real scale in the style of New York, Paris, London or Tokyo. Walk them in the browser, and turn on destruction: glass shatters, brick blasts apart, and what loses its support comes down under its own weight. Give them a score and sound made from scratch, and film them: flythroughs and cutscenes with actors who play a role from a script. More: [destructible environments](docs/rupa.md), [cinematics](docs/cinematics.md).

### 3D exhibits

A concept to show a class or a gallery, fitted to who comes and how long they have: one exhibit, a guided tour, or a gallery of rooms. Science demos run on real laws; your knowledge stays yours, and nothing is claimed for you.

---

## Games: from an idea to a first level you play

Bring an idea, a sketch, a map or a design document. In one session the agent takes it to a first level: who is in it, what the player does again and again, the level built, how it feels. Every level is played through to its win by the machine before you get it; whether it is the game you want is yours to say, by playing it.

- **Start from a kind of game you know.** A platformer, a side-scrolling run and gun or beat-em-up, a metroidvania, a party RPG or an action RPG, a stealth mission, a first-person or arena shooter, flight and space combat, mech action, racing, fighting, sports, rhythm, puzzle, farming, tower defence, strategy, a board game, a pen-and-paper RPG with its printed game book. It is a template; the game is yours. [What can be made today](docs/tool-surface/hillclimb.md#the-genre-probes).
- **Or say it in one sentence** and get a whole first game to change: "a split screen deathmatch for four friends", "a stealth game: sneak past the guards to reach the exit".
- **It comes as a game:** a start screen, menus, a HUD, pause, results between levels and the next level after. Enemies from grunts to a boss; two to four players on one screen or split screen.
- **Take it where you need it.** Play it in the browser, ship it to the web or as a desktop app that runs offline. For a team, its levels, characters and animation open in Godot, Unity, Unreal or Blender, and handing it over again after a change keeps the team's own work in the scene.

More: [from nothing to a first level](docs/zero-to-level-one.md), [foes](docs/foes.md), [local multiplayer](docs/local-multiplayer-principles.md).

## Made with mojulo

Games made with mojulo, each free to play in the browser.

<table>
<tr>
<td width="360"><a href="https://zombico.github.io/TF-warlords-of-mars-mojulo-demo/"><img src="docs/images/terraformers-warlords-of-mars.jpg" alt="Terraformers: Warlords of Mars: an assault frame on an asteroid crag" width="360"></a></td>
<td>
<b><a href="https://zombico.github.io/TF-warlords-of-mars-mojulo-demo/">Terraformers: Warlords of Mars</a></b><br>
A mech game in the asteroid belt. Fly an assault frame with your wingman, guard the company's rocks from Rock Hydra's drones and frames, and spend your pay on new parts between missions.<br><br>
<a href="https://zombico.github.io/TF-warlords-of-mars-mojulo-demo/">Play</a> · <a href="https://github.com/zombico/TF-warlords-of-mars-mojulo-demo">Source</a><br>
<sub>Made with mojulo 3.2.1.</sub>
</td>
</tr>
<tr>
<td width="360"><a href="https://zombico.github.io/galaxy-boy-astro-girl-mojulo-demo/"><img src="docs/images/galaxy-boy-astro-girl.jpg" alt="Galaxy Boy and Astro Girl: the two heroes either side of the title" width="360"></a></td>
<td>
<b><a href="https://zombico.github.io/galaxy-boy-astro-girl-mojulo-demo/">Galaxy Boy &amp; Astro Girl</a></b><br>
A side-scrolling run and gun. Pick Galaxy Boy and his arm cannon or Astro Girl and her saber, play them as they start or at full power, and fight through the Demo Level: dash, wall-kick, charge your shot or your cut, and bring down its boss.<br><br>
<a href="https://zombico.github.io/galaxy-boy-astro-girl-mojulo-demo/">Play</a> · <a href="https://github.com/zombico/galaxy-boy-astro-girl-mojulo-demo">Source</a><br>
<sub>Made with mojulo 3.2.1.</sub>
</td>
</tr>
<tr>
<td width="360"><a href="https://zombico.github.io/fallen-angel-mojulo-demo/"><img src="docs/images/fallen-angel-devils-neon.jpg" alt="Fallen Angel: Lucien, sword raised, surrounded by monsters in the Devil's Neon" width="360"></a></td>
<td>
<b><a href="https://zombico.github.io/fallen-angel-mojulo-demo/">Fallen Angel</a></b><br>
A 3D brawler. Lucien, an angel cast out, walks into the Devil's Neon, a dive bar whose regulars are monsters underneath. Fight them with your fists and your sword, smash the tables and chairs, and when your meter is full take your Halo form: a statue's skin and wings to glide on.<br><br>
<a href="https://zombico.github.io/fallen-angel-mojulo-demo/">Play</a> · <a href="https://github.com/zombico/fallen-angel-mojulo-demo">Source</a><br>
<sub>Made with mojulo 3.2.1.</sub>
</td>
</tr>
<tr>
<td width="360"><a href="https://zombico.github.io/fable-of-artesia-mojulo-demo/"><img src="docs/images/fable-of-artesia.jpg" alt="Fable of Artesia: Artesia, her sword drawn, faces the coast road as a goblin closes in" width="360"></a></td>
<td>
<b><a href="https://zombico.github.io/fable-of-artesia-mojulo-demo/">Fable of Artesia</a></b><br>
An action adventure. Artesia, chief of the royal guard, comes home from exile with only her sword to free the dragons a wizard has bound. Cut through goblin bands on the coast road, then cross Lagoona: its harbour village, the shore road and the drowned ruins, the plains on horseback, and the storm drake's reef.<br><br>
<a href="https://zombico.github.io/fable-of-artesia-mojulo-demo/">Play</a> · <a href="https://github.com/zombico/fable-of-artesia-mojulo-demo">Source</a><br>
<sub>Made with mojulo 3.2.1.</sub>
</td>
</tr>
<tr>
<td width="360"><a href="https://zombico.github.io/steel-serpents-mojulo-game-demo/"><img src="docs/images/steel-serpents-hidden-jericho.jpg" alt="Steel Serpents: Coral crouched behind a cargo crate in the hangar, a guard ahead of her with his back turned" width="360"></a></td>
<td>
<b><a href="https://zombico.github.io/steel-serpents-mojulo-game-demo/">Steel Serpents: Hidden Jericho</a></b><br>
A stealth game's prologue. Coral goes in alone, 300 km off the coast of Maine, to find out what the fortress of Hidden Jericho is building under its sea pen. Ride in on the supply boat, keep low and out of the guards' sight, dart the ones in your way, and work down through eight chapters to the walker bay.<br><br>
<a href="https://zombico.github.io/steel-serpents-mojulo-game-demo/">Play</a> · <a href="https://github.com/zombico/steel-serpents-mojulo-game-demo">Source</a><br>
<sub>Made with mojulo 3.2.1.</sub>
</td>
</tr>
<tr>
<td width="360"><a href="https://zombico.github.io/ebon-spirits-mojulo-demo/"><img src="docs/images/ebon-spirits-watchtower.jpg" alt="Ebon Spirits: the Warrior faces Horthval under the watchtower's bell, the dusk through the broken wall behind him" width="360"></a></td>
<td>
<b><a href="https://zombico.github.io/ebon-spirits-mojulo-demo/">Ebon Spirits</a></b><br>
A dark-fantasy action game. You are the Warrior, a knight in a great helm, and the Ebon Praetors hold the land. Each level is one arena and one duel: read the Praetor's wind-up, keep your guard and your stamina, and bring down Svothrir in the treasury, Caillus in the barrow-king's tomb, Volgoth in the fighting pit and Horthval on the watchtower at dusk.<br><br>
<a href="https://zombico.github.io/ebon-spirits-mojulo-demo/">Play</a> · <a href="https://github.com/zombico/ebon-spirits-mojulo-demo">Source</a><br>
<sub>Made with mojulo 3.2.1.</sub>
</td>
</tr>
</table>

---

## Take it with you

| | What you get |
|---|---|
| **Play it** | A game in a folder for any web host, or a desktop app that runs offline. Any world opens in the browser to walk around. |
| **Open it in your engine** | A Godot 4, Unity 6, Unreal 5 or Blender project: each level's materials, light, sky, markers and cameras. |
| **Use it in 3D tools** | `.glb` with rigs and animation, and OpenUSD, at true scale. |
| **Print it** | STL or 3MF at true size in millimetres, ready for your slicer. |
| **Watch and hear it** | Flythroughs, turntables and films as video; music and sound effects as audio. |

Every export says plainly what did not make the trip. Whether it looks good is your call: nothing in mojulo claims a person has looked.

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

Everything you make is kept as a small recipe, not a heavy file. Your agent writes it; mojulo builds the real thing from it, the same way every time. That is why you can change anything by asking, why every place a piece shows up stays in step, and why something made in a throwaway box rebuilds the same at home. For the details: [docs/AGENT-REFERENCE.md](docs/AGENT-REFERENCE.md), [docs/tech-requirements.md](docs/tech-requirements.md), [AGENTS.md](AGENTS.md) (non-Claude hosts).

**Upgrading from 2.x?** Read [Upgrading from 2.x](control/CHANGELOG.md#upgrading-from-2x) first: an unpinned `npx mojulo` moves to 3.x on its next start, and 3.x re-encrypts saved provider keys so 2.x can no longer read them. The 2.x versions are unmaintained and have known security issues ([SECURITY.md](SECURITY.md#known-issues-in-2x)).

## Where the defaults come from

Mojulo's runners, functions and capabilities come from the creator's own study of game development: research drawn from interviews, and years of personal study of art direction and of how game systems are made. Claude helped translate that study and integrate it into mojulo's systems, so it works smoothly for the people using it. Everything mojulo makes is generated by its own code from the parameters in a recipe. It does not decompile games or take their assets, and it ships none. The defaults are a starting point: going beyond them takes iteration, by tuning the recipe, bringing your own references, looking at the result and revising.

## Contributing

One maintainer, no SLA. The easy contribution is a [recipe book](control/book/) entry: a folder with a card and a recipe, with no change to core. Bug reports with a pasted recipe (they reproduce exactly), correctness fixes, translations and tests are welcome; concept PRs that change how mojulo works will likely sit, and forks are the open door. Full stance: [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[Apache License 2.0](LICENSE). The name is a trademark: fork freely, under your own name ([TRADEMARKS.md](TRADEMARKS.md)).
