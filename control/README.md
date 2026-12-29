![mojulo, a 3D creative studio for your agent, over a world it made: an island city at dusk, its coast running up from a dark sea to a waterfront and lit towers. Beneath, three steps: your idea, in words, a sketch or a plan; one studio for design, heroes, worlds, music and film; and a game to play, in a browser or your engine](https://raw.githubusercontent.com/zombico/mojulo/main/docs/images/nutshell.png)

Make a game with your agent, from the idea to a first level you play. Mojulo turns the agent you already use into a studio: it designs the game with you, makes its heroes, its worlds, its music and its cutscenes, and hands you a level that runs in your browser, or the assets, animation and levels your team opens in Godot, Unity, Unreal or Blender. The same studio makes the smaller things too: an object to 3D-print, a character, a room, a city at real scale.

You bring the idea, in words, a sketch or a plan; it brings the craft. Change anything by asking, and everything that uses it changes too, and what you make stays yours. It works in Claude Code, Codex, the Claude app, ChatGPT or any MCP host. No API key, no account, no telemetry.

## Get started

**In Claude Code**, add the plugin: `/plugin marketplace add zombico/mojulo`, then `/plugin install mojulo@mojulo`. Claude Code installs mojulo itself, and the plugin adds a skill for each way in ([the plugin](https://github.com/zombico/mojulo/tree/main/plugins/mojulo)). In the Claude app it is under **Customize > Plugins**.

**Any other agent** (Codex, Claude Desktop, Hermes, any MCP host):

```bash
npx mojulo init
```

You need **Node.js 22.14+** ([nodejs.org](https://nodejs.org), or ask your agent to install it). `init` finds the agents on your machine, asks once for each, and opens the dashboard. Use the plugin or `init`, not both. In ChatGPT: [Mojulo for ChatGPT](https://github.com/zombico/mojulo/tree/main/plugins/mojulo-chatgpt).

Then start a fresh session and ask:

```
a case for my Raspberry Pi 4
make me a hero in an anime style
a lake in the hills at sunset
here's our floor plan, some ideas for living in it?
build a New York-style city at real scale
make me a kart racer
what is this?
```

With nothing in mind yet, ask "what is this?": it offers five ways to start (a character, a game, an object, a 3D exhibit, or a home or a room).

Nothing on your machine at all? In the Claude app, Grok chat, Google AI Studio or Meta Muse, tell the agent: *Open a Linux box and install the mojulo npm package in it.* In ChatGPT, say the same in work mode. Ask for the bundle on the way out (one zip with the playable page, the 3D model, a print file and the recipe) and keep it: the recipe rebuilds the same thing on your own machine. A box with no MCP client: tell the agent to run `npx mojulo orient` first.

<details>
<summary>Wire it by hand</summary>

```bash
# Claude Code without the plugin:
claude mcp add --scope user mojulo -- npx -y mojulo

# Codex CLI: add to ~/.codex/config.toml
[mcp_servers.mojulo]
command = "npx"
args = ["-y", "mojulo"]

# Claude Desktop: add under "mcpServers" in claude_desktop_config.json, then restart it
"mojulo": { "command": "npx", "args": ["-y", "mojulo"] }

# Claude Code on the web, a Codex cloud task: no one at the keyboard
npx -y mojulo init --yes --no-ui
```

Other MCP hosts: register the same `npx -y mojulo` stdio command.

</details>

## How a session goes

- **Say what you want, or pick a start.** A thing asked for plainly is made at once.
- **Bring what you have.** Sketches, a floor plan, a document, a photo, lore, rules, a 3D model you already own. Each one is used, or you are told why it was set aside; nothing is quietly dropped.
- **For a game, a home or an exhibit, a few questions first.** One at a time, only what you alone can answer, then it says back what it will make before it makes anything.
- **Look, play, change it by asking.** Everything that uses what you changed changes with it.

## Worlds

A world is generated in layers, and each layer reads the ones before it, so the whole agrees without anyone holding it together by hand.

- **The look comes from a sentence**, its colours worked out from what you say, around any colour you name.
- **The hour moves the light, never the paint:** the same land at dawn, at noon and at dusk.
- **The ground is read from the shape of the land:** the trail is path, the shore sand, a steep face bare rock, the foot of a cliff scree, the rock beneath breaking through the soil where it would.
- **What lives there keeps to its ground:** trees, grass, flowers, rock plants on the scree, animals where they belong, in the world's own colours.
- **Towns stand on that land, at that hour:** streets laid on the slope, buildings in the place's style, up to a whole city at real scale.
- **Zones see each other:** each zone's far look is read from its own level, so what you see on the horizon stands where it really lies.

The same recipe makes the same world on any machine; change one layer and the layers that read it follow. Walk them in the browser, break them, score them and film them.

## Characters

- **Faces are generated, not picked.** An anime head drawn as that tradition draws one; a realistic head built from its parts, each feature one of a few named shapes chosen to agree on one character. Say what matters ("a soft chin, a classical nose") and the rest is rolled around it; the same seed is the same face every time. Realistic faces go to your engine ready to act.
- **Body types change the skeleton:** saikyo, for one, is hulking but lean, its muscles dialled from a few shapes to every head. The flesh, the rig, the clothes and the animation all read it, so a costume fits every body and every move plays in each.
- **The rest from words too:** a wardrobe of outfits designed as a costume designer would, creatures mid-stride. Rigged and animated. Bring a model of your own and it is rigged as a body or a mascot.

## How characters move

- **One stick under every body:** named joints with the ranges a body has (a shoulder in a wide cone, an elbow folding only forward), the skin bound to its bones by name, so a move made once plays on every body and the skeleton goes with the model to your engine.
- **Directed in conversation:** a pose or a move is words ("raise his right knee", "make the roll slower"), written into the recipe; the same words make the same move every time.
- **Templates are saved tunings:** each template's feel is a card of numbers in the code (speeds, how long a roll is safe, how a blow winds up and recovers). Your game sets its own numbers over it or blends two, and the cards are open to retune.

## Gameplay

Bring an idea, a sketch, a map or a design document. In one session the agent takes it to a first level you play.

- **How it feels decides what game it is.** Top speed, how long a jump gathers, how long it hangs, how far you steer in the air, how long a roll keeps you safe: tune them one way for a platformer, another for a soulslike with no jump, committed blows and one stamina pool.
- **The level follows the feel.** Every jump the hero can make is measured by playing its own movement, and the gaps and ledges are sized from it. Every level is played through to its win by the machine before you get it; whether it is the game you want is yours to say.
- **It comes as a game:** a start screen, menus, a HUD, pause, results and the next level. Enemies from grunts to a boss; two to four players on one screen or split screen.
- **Any kind of game you know**, or one sentence and a whole first game to change.

**Start with these templates**, each a demo level free to play in the browser: Warlords of Mars (mech action), Galaxy Boy & Astro Girl (run and gun), Fallen Angel (stylish action), Fable of Artesia (action adventure), Steel Serpents (stealth), Ebon Spirits (a soulslike). Start from one by name: its structure and feel are kept, and the name, the hero, the world and the story are yours. [Play them](https://github.com/zombico/mojulo#start-with-these-templates).

## Take it with you

Your game comes with its **game bible**, the book it is made from: the levels in order, the world map, the look of the land, the characters, the feel, the foes, the sound and the score, always in step with the game. Changes are targeted: change one thing and only what it touches is remade and comes back for another look; what you approved and did not touch stays as it was, and hand-made changes are left alone. Hand it to your engine again and only mojulo's own folder is replaced.

- **Play it** in the browser, as a game folder for any web host, or as a desktop app that runs offline.
- **Open it in your engine:** a Godot 4, Unity 6, Unreal 5 or Blender project with each level's materials, light, markers and cameras.
- **Use it in 3D tools:** `.glb` with rigs and animation, and OpenUSD, at true scale.
- **Print it:** STL or 3MF at true size in millimetres, ready for your slicer.
- **Watch and hear it:** flythroughs, turntables and films as video; music and sound effects as audio.

Every export says plainly what did not make the trip. Whether it looks good is your call: nothing in mojulo claims a person has looked.

## More than games

- **Homes and rooms.** A room to redo, your house from a picture of its floor plan built to the inch, a house from nothing, a shop or a café, each room designed with furniture at true size.
- **Useful things.** A wall hook, a phone stand, a case for a board, a storage bin, a bolt and its nut, a gear train: a solid at true size in millimetres with real threads and fits, ready to print or to open in your CAD tool.
- **3D exhibits.** A concept to show a class or a gallery, fitted to who comes and how long they have.

### Drawing and storytelling from a terminal

Run these from your project directory with a build that lists them in `mojulo --help`. Use `node /path/to/control/scripts/mcp-stdio.mjs` in place of `mojulo` when working from source.

```sh
mojulo script paint-2d --pad studio.html
mojulo script paint-2d Painting.json painting.png brush.json
mojulo script paint-2d --study horse bay 4 61
mojulo script publication shelf notebook
mojulo script drawn-plate plates alchemy --finish wash
mojulo script export-wire-svg --source mesh.json --out views
mojulo script table-rpg --packet
```

Open `studio.html`, select **Draw by hand** and save a session as `Painting.json` beside the page. Keep that session to replay the whole drawing. The optional `brush.json` carries the remaining ink onto a fresh sheet. The horse study gives text readings. Use `--study wait dog 4 43` for the second portrait, or append `--reveal` to see the stages. The wire exporter takes a mesh with vertices and faces. The publication command makes both a press page and a reader.

## Where it runs

On your machine (macOS, Windows, Linux) you get everything: the dashboard, your work kept under `~/.mojulo/`, and any Blender, slicer, OpenSCAD or game engine you have, picked up automatically. In a chat app's Linux box nothing touches your machine; keep the bundle.

Where it has been run. <img alt="persistent" title="persistent" src="https://raw.githubusercontent.com/zombico/mojulo/main/docs/images/tick-green.svg" width="14"> keeps your work · <img alt="ephemeral" title="ephemeral" src="https://raw.githubusercontent.com/zombico/mojulo/main/docs/images/tick-blue.svg" width="14"> a throwaway box (keep the bundle). Blank means not verified yet, not "does not work".

| agent | macOS | Windows | Web agent's Linux box |
|---|:-:|:-:|:-:|
| Claude Code | <img alt="persistent" title="persistent" src="https://raw.githubusercontent.com/zombico/mojulo/main/docs/images/tick-green.svg" width="14"> | <img alt="persistent" title="persistent" src="https://raw.githubusercontent.com/zombico/mojulo/main/docs/images/tick-green.svg" width="14"> | |
| Claude app (macOS, Windows, web, iOS) | <img alt="persistent" title="persistent" src="https://raw.githubusercontent.com/zombico/mojulo/main/docs/images/tick-green.svg" width="14"> | <img alt="persistent" title="persistent" src="https://raw.githubusercontent.com/zombico/mojulo/main/docs/images/tick-green.svg" width="14"> | <img alt="ephemeral" title="ephemeral" src="https://raw.githubusercontent.com/zombico/mojulo/main/docs/images/tick-blue.svg" width="14"> |
| ChatGPT (work mode; Codex) | <img alt="persistent" title="persistent" src="https://raw.githubusercontent.com/zombico/mojulo/main/docs/images/tick-green.svg" width="14"> Codex | | <img alt="ephemeral" title="ephemeral" src="https://raw.githubusercontent.com/zombico/mojulo/main/docs/images/tick-blue.svg" width="14"> |
| Hermes Agent | <img alt="persistent" title="persistent" src="https://raw.githubusercontent.com/zombico/mojulo/main/docs/images/tick-green.svg" width="14"> | | |
| Grok (Build; chat) | <img alt="persistent" title="persistent" src="https://raw.githubusercontent.com/zombico/mojulo/main/docs/images/tick-green.svg" width="14"> Build | | <img alt="ephemeral" title="ephemeral" src="https://raw.githubusercontent.com/zombico/mojulo/main/docs/images/tick-blue.svg" width="14"> |
| Meta Muse (iOS, web, macOS app; one session across them) | | | <img alt="persistent" title="persistent" src="https://raw.githubusercontent.com/zombico/mojulo/main/docs/images/tick-green.svg" width="14"> |
| Google AI Studio | | | <img alt="ephemeral" title="ephemeral" src="https://raw.githubusercontent.com/zombico/mojulo/main/docs/images/tick-blue.svg" width="14"> |

**Upgrading from 2.x?** Read [Upgrading from 2.x](https://github.com/zombico/mojulo/blob/main/control/CHANGELOG.md#upgrading-from-2x) first: an unpinned `npx mojulo` moves to 3.x on its next start, and 3.x re-encrypts saved provider keys so 2.x can no longer read them. The 2.x versions are unmaintained and have known security issues ([SECURITY.md](https://github.com/zombico/mojulo/blob/main/SECURITY.md#known-issues-in-2x)).

## Dashboard

```bash
npx -y mojulo-ui                # opens in your browser
npx -y mojulo-ui --port 3999    # pin the port
npx -y mojulo-ui --no-open      # don't open the browser
```

Browse everything you have made, walk your worlds, play your games in the Arcade, and review films, music and voices. You make things by asking your agent; the dashboard shows them. It ships in every language under `messages/`, right-to-left scripts included (**Settings → Language**).

## Command line

The same `mojulo` command works without an agent, for spot checks and scripts: `npx mojulo tools`, `npx mojulo help <tool>`, `npx mojulo call <tool>`.

## Your work stays yours

Everything lives on your machine in `~/.mojulo/`, and exports are plain files you open in anything. Ask to save something and it goes into your own cookbook, a local folder you can search later by describing what you made. Nothing is sent to the maintainer or to an analytics service ([what touches the network](https://github.com/zombico/mojulo/blob/main/docs/tech-requirements.md#network-posture)). It is for one person on their own machine, reachable only from localhost. Shared recipes can carry code: treat one from someone else like code.

What you make today rebuilds the same tomorrow: new releases add to what mojulo can make and never change what you already made. See the [changelog](https://github.com/zombico/mojulo/blob/main/control/CHANGELOG.md).

## More

- Full repo and docs: <https://github.com/zombico/mojulo>
- What it needs: [docs/tech-requirements.md](https://github.com/zombico/mojulo/blob/main/docs/tech-requirements.md)
- Terms: [TERMS.md](https://github.com/zombico/mojulo/blob/main/TERMS.md), [docs/responsibility-model.md](https://github.com/zombico/mojulo/blob/main/docs/responsibility-model.md)

## License

[Apache License 2.0](https://github.com/zombico/mojulo/blob/main/LICENSE). The name is a trademark: fork freely, under your own name ([TRADEMARKS.md](https://github.com/zombico/mojulo/blob/main/TRADEMARKS.md)).
