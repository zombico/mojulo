# Pixel to Play 02 · Make Me a Game

Six original single-file desktop games. Open any game.html locally in a modern browser. Use keyboard and mouse. Some games use storage for progress. Reloading may retain that progress.

## Protocol

Six fresh GPT-6.3 Astra Medium agents with no parent conversation received one brief apiece, in two waves of three. Each was asked to read docs/Mojulo-4.md at 2680a10911a7bd12ff1204b08a1dbb496e89f962 on 1228-consolidation. Each could use the same local unpacked @mojulo/world-runtime 4.0.0-alpha.52 package (archive SHA256 8437769a8c30fa89d840aca6bb06b331bc291be75db1733efde676da814e681e). They shared a filesystem and were instructed to stay within their own output folders. They had no access to each other's conversations.

Each brief started with “Make me” followed by one of these requests.

1. A third-person samurai adventure as a wandering swordsman arriving in a Japanese mountain village in a thunderstorm.
2. A futuristic mech battle with arena combat.
3. A cozy farming village life simulation.
4. A first-person horror game in a haunted mansion.
5. A fantasy kingdom with open-world exploration.
6. A sci-fi platformer with precision traversal.

Each had the same instructions to create a polished immediately playable original offline game, choose its own approach, use no external assets or services and report controls, software and limits. The assigned gas ceiling was six shell calls, 18,000 UTF-8 bytes of HTML, one build and one revision. Calls and revisions were instructions to agents. File sizes were checked. Token usage, compute and time were not metered. The offline format favors Freestyle. This tests first playable builds, without a control group, user ratings or a second editing commission.

## Independent review

Run checks.py in this folder with Python Playwright installed and CHROME set to a Chromium executable. These checks exercise selected behaviors. They do not establish enjoyment or completion by ordinary players.

- Rain at Kurotani. Move with WASD, hold Space to strike, Shift to dodge, R to reset. In Chromium the submitted sound routine stopped a source before starting it, interrupting combat. The delivered version starts it before scheduling its stop. The original is preserved in originals/samurai.html. In an accelerated simulation holding forward and strike cleared all four spirits. The strongest next change would give a telegraphed enemy attack a reason to dodge.
- Breaker // Skyline. A/D move, W jumps, J fires, K strikes, L dashes, P pauses. Checked that holding fire reduces enemy health and pause works.
- Cloverwick. Click a ripe carrot, then the plot twice to plant and water. Visit Fern. Checked the basket, plot state and conversation window. Sleeping advances crop growth.
- Ashwick. Enter the manor, move with WASD, turn with arrows or mouse, Shift runs, M opens a plan, P pauses and releases the cursor. Checked entry, movement, map and pause. The creator tested the ending using direct positioning.
- The Bells of Alderfall. WASD moves, Shift sprints, E interacts, M shows the map. Checked movement and map. The creator used direct positioning to test bells and coronation.
- Ion Drift. A/D move, Space jumps, Shift dashes, R retries and P pauses. Checked movement, jump, dash and pause. The creator tested individual gaps. A full continuous clear was not verified.

## Finding

All six games run independently of the alpha.52 world runtime. All six fit the guide's Freestyle path. The builds establish that the briefs produced different playable mechanics under these delivery constraints. They cannot isolate the effect of the guide, establish a runtime advantage, or measure how well a creator could revise each game later.
