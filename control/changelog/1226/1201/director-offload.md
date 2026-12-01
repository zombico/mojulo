### Director offload: refusals at the write, not at export

- A world's `play` block is checked when it is written, whether or not it asks for a UI direction: an item of a kind
  the game does not have (`keepsake`), a cue or a menu that does not read, is refused at `mint_building`,
  `create_sketch` or `update_sketch`, naming what it may be, instead of first at export. A house's play block was not
  checked at the write at all.
- A building level's goal is checked when it is written: a goal that names no room is refused at the mint or the
  edit, listing the rooms it could name, instead of failing at the level's first read.
- A building level's goal may name a room by its glyph (`'B'`) or its name (`'lounge'`) when exactly one room has it.
  A goal that resolved before resolves to the same room.
- The cues card (`get_play_vocab({ id: 'ui-cues' })`) carries a worked "things found" example: each thing opens its
  menu every time it is used and counts once (a cue on `cue:<id>` with `once: true`), and the ending reads the count.
  It says what one press of the interact key does where use zones overlap: it answers the place nearest the walker,
  so two cues that each declare an area at one spot leave one never fired, while two that name the same anchor or
  spot share its place and both fire.
- A new UI law, `use-apart`, advises when two use cues each declare an area at one spot, and names the fix.
- A building's rooms, doorways and pieces can be named by a play block's cues, as a stage's anchors are: a room by its
  tag (`'101'`), a doorway by its door's (`'101A'`), a piece as `<room>/<type>@<n>` (`'201/dresser@1'`), or an item the
  person placed and named by its name. A cue such as `when: { use: { anchor: '201/dresser@1' } }` is placed beside the
  dresser with no coordinates written. Ids are scoped to their room, so furnishing a room again renumbers only that
  room's pieces.
- A cue on a building's anchor reaches in feet (about five, more for a long piece) and holds to its own floor, so an
  upstairs dresser is not reached from the room below. With no `r`, a cue on a room watches the room itself.
- `mint_building` and `update_sketch` answer with a building's anchors when it is a level or carries a play block, and
  a cue naming one it has not is refused where it is written, listing the anchors it has.
- A building without a play block is built exactly as before; a stage's cues lower exactly as before.
