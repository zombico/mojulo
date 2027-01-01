# 0101 × Game interface · Who owns the next input?

The original [Mana UI design](../../../docs/mana-ui.md) separates the game, its interface and the way that interface looks. That separation lets a creator rehearse a consequential choice before commissioning a look. The agent chooses the composition. The game still decides what a command means.

[Running transfer tally](../TRANSFER.md) · [Battle City](../battle-city/README.md) · [Game screen research](../../../docs/game-ui-research.md)

## Five intentions worth keeping

| Intention | How to apply it | A check that can fail |
| --- | --- | --- |
| Design for where the player looks | During action reserve the centre for play. Put time or danger at an edge. Between turns, let players scan options. Give prices, history and comparisons room while paused. | Can a player read the finish without the results panel over the line? |
| Give a fact one owner | Bind names, marks, resources and turn order to the host. Keep focus, tabs and unconfirmed drafts local. An effect records what a seat asked for. A game decides whether that happened. | Did selecting a purchase spend anything before the host accepted it? Does the broadcast already own the scoreboard? |
| Settle controls before styling | Begin with a working greybox. Use a familiar part that reads the right facts and emits the right request. Compose parts when the question is new. Give a disabled action a reason. | Does a theme change which choice is selected? Does Back bypass a required choice? |
| Make identity replaceable | A crest, a portrait or the surrounding material can carry fiction. Keep rank, scores, prompts, language and input glyphs live. Ship a usable fallback without artwork. | Change language at the result. Can a player still find the same replay and get the same marks? |
| Hand control back deliberately | Give keys, touch and pads one active destination. A menu owns input while open. Stop the review when play resumes. Preserve the original position, focus and recording. | Does one press trigger both replay and a new race? Does anything still poll the pad when the desk returns? |

## Agent entry

Ask forward_context to design a pause menu for a track meet. Read get_play_vocab with id game-interface, then ui-idiom-pause-menu. The first card groups the installed names by family. The second gives one part's inputs, effects and example. On the installed branch, the following design_game request is enough to see what a player can ask the game to do.

```json
{
  "rehearse": {
    "study": "interface",
    "interface": {
      "parts": ["vitals", "pause-menu"],
      "press": ["down", "accept"]
    }
  }
}
```

The report identifies the data source, observed bindings, missing values, focus after each command and effects with their originating seat. Here the pause menu asks for the party screen. The preview records that request and leaves the game untouched. The offline page starts at the opening so a human can play a different line. In the preview a single destination such as an open request becomes an emitted request. In a game the actual host owns navigation.

Use a part name to try its installed example. Pass an object with use and props to bind your own facts. An explicit state replaces the sample. The following study checks two offers. Remove the disabled flag only when the game says the second is affordable.

```json
{
  "rehearse": {
    "study": "interface",
    "interface": {
      "theme": "storybook",
      "parts": [{
        "use": "choice-prompt",
        "props": {
          "title": "Lantern Fair",
          "ask": "Which stall will you visit?",
          "columns": 2,
          "choices": {"bind":"market.offers"}
        }
      }],
      "state": {"market":{"offers":[
        {"label":"Gather wax","then":{"emit":"gather"}},
        {"label":"Pour a lantern","disabled":true,"why":"Needs two wax","then":{"emit":"pour"}}
      ]}},
      "press": ["right","accept","back"]
    }
  }
}
```

A study admits one screen and up to six HUD parts, 24 presses and a 48,000 character input. With broadcast set to true, a second owner of a covered part is rejected. A missing binding can be optional. An empty missing list establishes that observed paths exist, without proving the values are correct. Rehearsal is read-only and cannot install a screen in a game.

## What reached a playable surface

Battle City's coaching desk still edits a plan. **Review race** opens the shared results screen, using place and lane from the referee. Select the close call to see it at one eighth speed. Pause and step one recorded frame, or replay the whole event. Switch to French at the result. Back returns to the desk. The report uses official marks, while the replay clock shows the current 60 Hz frame. Frame time and interpolated finish time can differ.

The review and preview use [the same stage](../../../control/lib/graph/playscape/ui/game-interface.js). Its recipe includes the compositions reached by the selected screens and HUD. The review mounts on first opening and disconnects its controls on exit. The runtime and style sheet still travel in the offline file. The timing desk remains in English.

## Evidence and limits

- A scripted sweep instantiated 75 HUD parts and 44 screens. It exposed a radar requesting geometry from a list of markers, absent street player and stage data, and an unspecified loading error. The example bindings now resolve. The samples for loading and a required choice stayed open on Back.
- A disabled purchase and an enabled exit kept the same focus trace, bindings and effects across the 14 preset themes. The comparison used English and French words. This is one control sequence, not a visual audit of every theme and part.
- The CLI and packed MCP emitted identical HTML for the vitals and pause example. The browser checked that the party action matched the report.
- Offline Chromium drove the track with keyboard, pointer, emulated touch and synthetic gamepad input. It checked both phone orientations at eight lanes, reduced motion, a one-frame advance and the return to the coach. The saved race was byte-identical. No physical controller or independent player study was involved.

Run from the root with Node 24, Python Playwright, Chromium and a matching branch CLI. BOARD_CONTROL may point at the installed package root.

```sh
study=research/0101
node "$study/game-interface/check.mjs" /tmp/competition
python3 "$study/battle-city/transport.py" /path/to/mojulo /tmp/competition
python3 "$study/game-interface/browser.py" /tmp/competition /path/to/chromium
python3 "$study/battle-city/browser.py" /tmp/competition /path/to/chromium
```
