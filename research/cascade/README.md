# Mojulo 4.0 · CASCADE consolidation

This executable slice of Mojulo 4.0 integrates the RIVER handoff and The Violet Channel. It uses the PCB checkpoint engine already present on 1224-consolidated. No new engine, scheduler or runtime dependency is required.

## Run

From the repository root with Node 24, Python 3 and Bash, run the following.

    bash research/cascade/check.sh
    FULL=1 BROWSER=1 bash research/cascade/check.sh

The first checks both existing PCB studies, the engine, live RIVER handoffs, archived observations and installed commands. It builds play/Violet-Channel-4.0.html. FULL enumerates legal histories and checks guide answers, which takes several minutes. BROWSER uses Python Playwright and Chromium. Set CHROME to an absolute Chromium executable path if needed. The repository baseline runs the native Vitest world checks.

## Install in an empty scratch project

Run this from the repository root. The command host executes trusted local JavaScript only.

    root="$PWD"
    cli="$root/research/pcb-integration-02/pcb.mjs"
    game="$root/research/cascade"
    cd "$(mktemp -d)"
    cp "$game/start/settlement.json" .
    node "$cli" install beacon < "$game/guides/beacon.mjs"
    for edition in short long; do
      printf '{"edition":"%s","tide":3,"walk":["slip","sand","slip"]}' "$edition" | node "$cli" run beacon 4
    done

The short session needs one undo. The long session has one winning continuation from the current position. The same digest and settlement serve both. Existing untagged PCB commands retain their original inputs. Install these versions into a new project first, as legacy CASCADE 05/06 commands still contain their own limits. An old installation is not automatically upgraded.

## Where to make changes

- violet.mjs defines the two editions, tide, move limit, stable lens IDs, victory, legal history checks and medal search. The host explicitly chooses short or long for each guide request. Revision 4 identifies the map. The edition is session input and is not a permission boundary.
- The PCB worker supplies rules to modules declaring game = 'violet-channel/1'. The browser embeds the same module and uses it for play, scorekeeping and all eight guides. The historical editions remain selectable. The browser keeps progress only for the lifetime of the page.
- guides contains the CASCADE 06 implementations adapted to one contract. Bearings compares exits, Compass advises on medals, and Beacon counts continuations. Passages, Navigator, Courses and Routes seek the nearest recoverable prefix. Atlas seeks global record routes. The browser uses the richer Compass from Short Storm for both editions.
- test.mjs exercises real installations, bad input, stale revision and the two-move detour. paths.py independently encodes the expected rules for this fixed map. All endpoints are above the three tides. check.py checks primary guide advice. extras.py follows proposed routes for unfinished histories. The checks do not audit every sentence after a victory.
- verify.mjs and archives.mjs preserve the CASCADE 02 duty transfer, evidence and archive examples using river.mjs. They are separate from the game's move budget.

The exhaustive run shares identical Low and High histories across editions and evaluates both Storm budgets. It compares guide behavior on the saved fixture. It does not establish performance on arbitrary large graphs or the safety of untrusted extensions.
