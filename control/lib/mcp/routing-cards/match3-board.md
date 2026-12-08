---
{
  "id": "match3-board",
  "name": "A match-3 in full light: Philosopher's Stone, its gems real minerals cut and lit on a slab",
  "summary": "The match-3 saga, timed trial or free play as a 3D level: each reagent a crystal from the mineral library, cut and lit, the specials glowing, played by tap and drag in the play shell.",
  "when": "\"a match-3 where the gems look like real crystals\", \"a 3D jewel-swapping game with sparkle\", \"Philosopher's Stone in high fidelity\", \"a gem puzzle with proper lighting\", \"match three with shiny minerals\"",
  "entry": "design_game",
  "form": "game"
}
---
→ `design_game({ quick: { goal: 'match3' } })`: one level, the board in full light, made in a call. `mode: saga | trial |
free` (saga: `level`, the saga map's; trial: `reach`), `set: alchemy | jeweller | { stones, stone? }` (each stone a gem of
the crystal library with its cut, pose and glow), `kit` the room round the slab. The pixel cabinet's core is the referee:
the same moves score the same on both. Levers: `get_game_vocab({ id: 'gameworld-quick-match3' })`; the rail:
`gameworld-rails` (philosophers-stone). (The same game on one pixel page → `create_pixelizer_game`, the arcade-board
card.) Full family → `get_creative_toolset({ form: 'game' })`.
