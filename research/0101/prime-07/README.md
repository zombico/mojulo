# 0101 × Prime 07 · The Inheritance of a Journey

[Prime](../../../docs/4.0/PRIME-0101.md) · [First visit](first.txt) · [Return visit](return.txt) · [Browser check](browser.mjs) · [Public replay](verify.py)

**The Last Rain at Kasane** starts with a traveller, a shrine and three bandits on Cloudfall Bridge. The winter edition opens at the exact point reached by the player in rain. Its recipe contains the same world and the player’s newer input recording.

## What carries forward

| Evidence | Rain | Winter |
| --- | --- | --- |
| [Player handoff](visits/player.json) | Earned at tick 303 | Resumed at tick 303 |
| Position and health | 6.5 m, centre, 60 HP | 6.5 m, centre, 60 HP |
| Discovery | Rainkeeper’s Bell | Rainkeeper’s Bell |
| Opponents | Reed defeated, One-Eye and Kuro remain | Same names, order and status |
| [Same next input](visits/rain-next.json) | One-Eye defeated at tick 456 | Identical recording, events and state |
| First hit from 60 HP with / without bell | 58 / 50 HP | 58 / 50 HP |

Winter reached [Kasane at tick 739](visits/finish.json), with three guards defeated, 60 HP and the bell. Crossing the end of the bridge at 20 m and actually arriving at 23 m are separate conditions. The latter is the victory check.

## Three fresh visits

| Visit | Public surface | Calls | Result |
| --- | --- | ---: | --- |
| [71](visits/71.json) | Prime 06 CLI | 6 | Rain at Kiri Pass produced a campaign book and an offline exploration export with gems. The studio flagged an unreachable ladder exit. The recipe did not supply the requested swordsman, shrine or three fights. No completed crossing was observed. |
| [72](visits/72.json) | Candidate CLI | 6 | Opened the journey card, authored the world and exported it on call two. The third call supplied a string where an array was required. Three subsequent trials ran. One cleared all guards but stopped 1.5 m short of victory. |
| [73](visits/73.json) | Candidate packed MCP | 3 | Checked Prime World availability, read the card, then revised the original recipe with the player recording. Preserved the original files. |

Each fresh visitor had one orientation, six calls including errors and lookups, a 12,000-character cap per reply and 150 seconds per operation after the lock. Token use and elapsed time were uncontrolled. The earlier book and the new adventure are separate works. The second author had a new, purpose-built route. This is one example of cooperation through an explicit contract. It does not establish general campaign migration.

Between visits 72 and 73 an independent Chromium driver played the rainy export using keyboard events and a controlled animation clock. It collected the bell, returned to centre and defeated Reed. Only the original edition and player recording went to the successor. The same driver played the second duel in both editions and completed winter. These checks and the package implementation took additional work outside the visit budgets. After the visits the vocabulary card gained an explicit array example. All five successful authoring calls reproduced byte-identical HTML on the final clean install.

## How to operate the package

1. Call `get_game_vocab` with `{"id":"sword-journey"}`. Inspect `forward_context` with `{"manual":{"tool":"design_game","field":"journey"}}` or request the tool audit.
2. Submit `journey` alone to `design_game`. Use the example or the request in visit 72, call 2. It writes a standalone WebGL page, a portable recipe, a controller recording, an event report and an editable plan painting. World names, route spacing, one to four guard names, health, toughness, reward, shrine side and season are configurable.
3. Walk with WASD or arrows, hold F to strike, tap R to roll. Use Save journey to download a checkpoint and Load to reopen it. Change only `journey.season` for a visual revision. Replace the original `journey.checkpoint` with the player save to continue. Add a `journey.play` array for measured trials.
4. Keep the original export. Compare state and events before accepting a revision. A new identity, reordered guards or changed reward rejects the old recording. The replay establishes reachable state under these rules. It cannot authenticate who played.

The studio and offline page use the same journey function, the existing sword controller, and shared duel figures, architecture and rendering primitives. The earlier duel stage reassembles byte for byte. The plan drawing derives its bridge, shrine, guard positions, clearance and traveller marker from the measured state. It is an editable overhead painting. It does not project the third-person camera or depict the precise pose within a duel.

The optional Prime World runtime was unavailable in the successor’s installation. This path uses a portable recipe and input recording, independent of the native resident store. It does not import arbitrary book saves or model rain, snow or traction through EARTH. Seasons affect the rendering. Movement uses a straight crossing with successive locked duels. Recordings are limited to 12,000 simulation ticks.

## Reproduce

With Node 24, Python 3, Chromium, and control build dependencies installed, run from the repository root. Set `MOJULO_CHROMIUM` to the Chromium executable.

```sh
work=$(mktemp -d)
(cd control && npm pack --pack-destination "$work")
npm install --prefix "$work" --omit=optional --no-audit --no-fund "$work"/mojulo-*.tgz
kit="$work/node_modules/mojulo"
pass=research/0101/prime-07
node research/0101/prime-01/check.mjs "$kit"
python -B "$pass/verify.py" "$kit" "$work/proof"
for season in rain winter
do
  page=$(node -p "require('$work/proof/$season.json').path")
  node "$pass/browser.mjs" "$kit" "$(dirname "$page")" "$work/player"
done
(cd control && node_modules/.bin/vitest run lib/world/journey lib/world/duel lib/graph/visual-development --maxWorkers=1)
```

For a new visit, run `python -B "$pass/setup.py" "$work/first" "$kit" "$MOJULO_CHROMIUM" 72 CLI` and give a fresh visitor `python "$work/first/visit.py" 72`. For a successor, use a new directory, slot 73 and MCP, with two extra arguments giving a directory of handoff files and their description. Supply only the original recipe and export, the player’s newer recording and location information.
