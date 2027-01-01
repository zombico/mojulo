# 0101 × The Virtual Cosmos Cube · Board and strategy games

**Three authors read the same design questions and built three different kinds of contest.** Give the agent a way to inspect an actual turn, then let it decide which rule to change. In Ember Pass, the best revision the author found was to take away a piece's ability to move.

## What a fresh agent gets

At [×14](../14/README.md) the engine already knew how to play tabletop games. Our briefs reached either the general game guide or a numerical choice rehearsal. Neither opening directed the creator to test the board it would export.

For explicit new board, worker placement and turn-based strategy commissions, `forward_context({intent})` now asks what a player sees and can do, what the rival can deny and how play ends. It points to the installed `get_game_vocab({id:"tabletop"})` and invites the author to choose the implementation. This adapts the [parallel rail lessons](../12-rails/README.md) to the existing tabletop kernel. It does not load a specimen game or prescribe a scoring system. General games retain their previous route.

The author can pass the same game object through rehearsal, creation and export. For example, with an authored `game` object, try this in `run_experiment_sweep`.

```js
({ play: { tabletop: { game, seed: 1 }, trials: [[], [0, "auto"], [1, "auto"]] } })
```

An empty line lists the opening. Each line restarts. Index the **current** legal list from zero. Each `"auto"` takes one bounded planner turn. An invalid selection stops before mutation. A null outcome leaves a question open. Use up to 12 lines of 24 actions each, with no clock. These are designer traces and may reveal private choices. Do not show them to the opposing seat.

## What the authors did independently

Three fresh agents received separate briefs and the same meter. They worked in parallel with separate state and serialized CLI access. Each had one free orientation and six paid calls. All three chose one vocabulary lookup, three sweeps, creation and export. Each folder contains the brief, opening, requests and trace digests in `visit.json`, the final playable request in `game.json` and the author's notes.

| Game and author's notes | What changed during rehearsal | Lines | Actions | Finishes |
| --- | --- | ---: | ---: | ---: |
| [Strait Lines](islands/README.md) | Kept connected fleets and contested ports. Dropped a regional bonus when sampled scores stayed the same. | 28 | 290 | 17 scores |
| [Frostwick Lantern Fair](workshops/README.md) | Changed four rounds of two workers to three of three. Lowered the Lantern from ten to nine so a rival could punish depleted supplies. | 27 | 295 | 14 scores |
| [Ember Pass](crossings/README.md) | Fixed both Beacons after mobile royals escaped for 24 moves. All five sampled final continuations reached mate in five to eight moves. | 28 | 266 | 8 mates |

Of 83 lines, 39 reached a result, 42 stopped at an open position and two attempted out-of-range moves. These include deliberately short probes and earlier revisions. The ratio of finishes to probes is not a win rate or completion rate.

## Principles to carry forward

1. **Teach the agent how to investigate.** Ask for a turn, a credible reply and an ending. Give the agent the vocabulary and leave the design decision with it.
2. **Compare from one position.** After Market, Pine can afford a Lantern. After Apiary, the same opposing Foundry move leaves Pine short of tin. A score alone hides that difference.
3. **Expose why a move disappeared.** Supply counts, costs and occupied stalls distinguish being unable to pay from being blocked by a rival. Re-read the legal list after each move.
4. **Try removing a rule.** Take away a scoring clause or a movement option and run the same lines. A simpler rule can make a threat easier to see.
5. **Carry the tested rules into the page.** Explain the unfamiliar scoring or capture rule where a player can find it. Confirm the game still accepts input after help and restart.
6. **Play the export separately.** After D1×D3 the one-step planner answered D5×D3. The browser opponent chose C4×D3. A sample continuation shows possibility. It cannot establish a forced win, balance or difficulty.

## What changed after the visits

The authors reported missing player instructions and limited visibility into costs. We added optional `tabletop.ui.howToPlay` (1–480 characters), fixed the card surface covering Menu and added position summaries for board and worker trials. Only the instructions were added to the three saved requests. The check compares all game rules to the last rehearsal and creation call. The original trace digests exclude the new position field. No second group of agents has tested whether those additions improve authorship.

The measured visits ran through the local CLI. Replaying their openings and trials over packed MCP reproduced all nine sweep digests and exported all three revised requests. In offline desktop Chromium, pointer input reached checkmate for Ember, a 22–8 win for Rowan and a 10–8 win for Coral. These are scripted smoke tests. Human play quality and mobile layout remain unmeasured. The exported games need no model calls.

## Reproduce

Use Node 24 with the control dependencies installed. For a packaged build, set `BOARD_CONTROL` to the installed mojulo package directory containing `lib`. From the repository root run the following. The last two checks require a CLI built from this branch and Python Playwright with Chromium respectively.

```sh
study=research/0101/board-strategy
node "$study/check.mjs"
node "$study/render.mjs" /tmp/board-games
python3 "$study/transport.py" /path/to/mojulo
python3 "$study/browser.py" /tmp/board-games
```

The browser check accepts an optional Chromium executable path after the directory. The recorded input sequence assumes the shipped opponent settings.
