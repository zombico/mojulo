# 0101 × Game publications

A ferry clerk's anecdote, a price list and a patrol manual have different jobs. The agent decides what to write. The game supplies the portions it can substantiate. The existing publication press, reader and play library all read the resulting book.

## Start from the reader's next decision

1. **Ask who carries it.** The clerk's ledger hints at a vulnerable connection. The workshop sheet puts the costs next to the rewards. The patrol manual teaches a capture and its counter.
2. **Use the right source.** Let an author invent a clerk or describe a tactic. Draw starting positions and copy costs from the saved rules. Leave unassigned numbers out of a monster entry.
3. **Test the example.** Ask the kernel for legal choices at each step. Reject a move that no longer works. Even a line ending in mate cannot establish the opponent will follow it.
4. **Leave room to play.** Use a short table or a stat block for comparison. Use ruled lines for a score, discovery or alternative defence.
5. **Preserve both the book and its recipe.** The fixed edition travels offline. Reissue from the recipe to resolve current game data. Check authored text separately after changes.

## Use the installed tools

Start with `forward_context({"intent":"Write a patrol manual for my board game."})`. On either CLI or MCP read `get_game_vocab({"id":"game-publications","ref":"GAME_REF"})` through pack_game. Omit ref for a standalone document. The card gives the blocks available on that game and the public opening moves where supported. A book request creates no new game.

For the [Ember Pass](../board-strategy/crossings/game.json) game, pass this to `publish_game_book` after inserting the existing game ref.

```json
{
  "form": "manual",
  "title": "Hold the Pass",
  "ref": "GAME_REF",
  "chapters": [{
    "title": "A decoy on the ridge",
    "blocks": [
      {"from":"board"},
      {"p":"Which piece can take back on D3?"},
      {"from":"example","moves":["D1xD3","D5xD3","C2xD3"]},
      {"lines":3}
    ]
  }]
}
```

Each successful call creates a separate local outcome. It leaves the source ref and earlier editions alone.

| File | Use |
| --- | --- |
| book.html | Read, follow the chapter links or print from the browser |
| reader.html | Turn pages with arrows or swipes, offline |
| book.json | Supply as the book in a level's play.library entry. Use found for a discovery flag. |
| recipe.json | Edit the prose, replace ref when moving stores and reissue to refresh links |

## Evidence and limits

[Five authored examples](editions.mjs) cover the three [tabletop games](../board-strategy/README.md) plus a Lorecube monster manual and skill tree. The mechanical checks changed the Lantern from two wax to three and nine points to seven. Reissuing updated the table and rejected the old third move. The tactical example ended in mate. An unnumbered creature retained no invented statistics. A library flag revealed the manual. Original inputs stayed unchanged.

The checks used the local branch build. Packed MCP created the three game refs in an empty store, inspected the available blocks, and produced the same press HTML, reader HTML and publication JSON as direct rendering. Offline Chromium checked page turns, 390 px press width and print proofs. The sample sheet fits one Letter page. The engine does not guarantee arbitrary chapters fit a single page. These were scripted commissions, without a second independent author study.

Automatic links target ordinary open board positions and worker placement games. The diagram supports square grids up to 16 × 16, four seats and one piece per square. Examples take up to 24 unambiguous named moves from the opening, without a clock. Hidden hands, sealed bids and arbitrary game state are outside the source vocabulary. The supported RPG inputs are Lorecube data supplied by the author. A reference does not turn free text into verified rules or attach a book to the game.

## Reproduce

With Node 24 and the control dependencies installed, run from the repository root. Set BOARD_CONTROL to the installed package root to test the same revision from a local CLI build. The last command uses Python 3 and the stdio CLI from that build.

```sh
study=research/0101/game-books
node "$study/check.mjs"
node "$study/proof.mjs" /tmp/game-editions
python3 "$study/transport.py" /path/to/mojulo /tmp/game-editions
```
