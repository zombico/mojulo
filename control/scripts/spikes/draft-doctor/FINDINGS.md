# Draft-doctor trial: does the method write a real scene better?

One real scene, written three times by agents told nothing of the method. The scene is the hold-up of the Steel
Serpents prologue (`scripts/spikes/jericho/prologue.json`, scene `hold-up`), with the radio call after it, which the
prologue still marks "TO COME". Each agent was given `brief.md` (the maker's material, taken from the prologue's own
files, its hold-up lines left out) and the CLI, and nothing else: no repo files, no hint that a method exists. It had
to find the route from `orient`.

| Run | Tree | Script |
| --- | --- | --- |
| before | the branch's parent: no sheets, blocks, control or brief | `hold-up.before.txt` |
| first | the draft doctor as first built | `hold-up.first.txt` |
| fixed | the draft doctor after the first run's findings | `hold-up.fixed.txt` |

The maker's own lines for the scene are in the prologue file: 7 lines, 46 words.

## What was measured

| | before | first | fixed |
| --- | --- | --- | --- |
| Spoken lines / words | 20 / 124 | 16 / 115 | 13 / 106 |
| Seconds as played (stand-ins, bare stage) | 71.8 | 84.0 | 80.0 |
| Lines with a face of their own | 3 | 1, on the turn | 1, on the turn |
| Script rewrites to clear the camera's advice | 3, all for `long-take`: 13 lines grew to 20 | 1 (`no-close`, `line-flips`), then 6 probes for a face word | 2 (`back-turned`, `long-take`) |
| Found the method unprompted | no method to find | yes, from the film-studio card | yes |
| Stopped at the radio call for the maker's yes | yes, against the readout's own `next` | yes, on `step: settle` | yes, on `step: settle` |
| Where the proposed beats were kept | in the agent's message only | the event's block, not agreed | the event's block, not agreed |

Machine gate only: counts and the readout's advice. Whether the lines are better is for a person to read; nobody has
looked at a board.

## What the first run found, and what was changed

1. **The brief held back what the scene is made of.** The points a scene showed were a want, a way of speaking and one
   more on the dice. For Krait that was his accent and that he wants the card; the two facts the agreed turn reveals
   were among the fifteen held, under a rule to show only the points given. The writer broke the rule to write the
   scene. A block now names its points (`block.shows`), they are always briefed and marked, and the dice only add
   colour beside them. A `secret` is never thrown.
2. **A later scene was offered for writing against the person's control.** Only the first unwritten event carried the
   step; the second still said "write its screenplay from the notes". A later one now says what its block waits on.
3. **Lines could go past the person silently.** Under `beats`, a script patched onto a block nobody agreed read as
   written, with no advice. It is now advised (`unsettled`), never refused.
4. **The words could not be read back.** A film's read returns counts and advice, so the method's "read the scripts in
   order and mend the joins" had no call behind it. `film: { ref, read: 'scripts' }` returns the scripts and sheets, and
   a brief quotes the lines a written neighbour ends on or begins with.
5. **Face words were guessed.** A word that is no emotion is dropped silently and the close-up with it; the first run
   spent six patches finding one that is read. The brief now lists them (`camera.faces`).
6. **Dramaturgy given with the order bypassed control.** An event with no script is then directed as a silent scene
   and never briefed. The method now says to patch it in once the scenes are written.
7. **Wording.** The method asked for one line with a face under every camera style, against a style that saves no shot
   for one; it now defers to the brief's camera rules. The 240-letter limit of a block's parts was on no page.

The fixed run used all of it: every reveal line came from a named point, the face word was right first time, and it
read the film back with `read: 'scripts'`.

## What the fixed run found, changed after it

- "Nobody states their feeling or the block" read literally forbids a reveal, where the turn is what a character
  says aloud. Now "Nobody says how they feel."
- The card said `agreed` is set on the person's yes and by nothing else; the method said beats handed over as settled
  are agreed already. Both now say the second.
- A sheet asked for 8 to 20 points with a backstory and a fear, which invites inventing history for someone else's
  character, and a plot fact put on a sheet came back as colour in the wrong scene. The method now says a sheet is who
  they are, never what happens, the person's material first, and that a short sheet is fine.
- The `long-take` rule spoke of a line where the note is about a shot, and its "or a direction" did not cut. It now
  says to break a long speech with the listener's answer.
- Where a film scene's marks go was on no page; a direction to an unknown mark stops the scene playing. The brief's
  camera rules now say both.

These last changes have not been through a run of their own.

## Open, not addressed

- **Length.** All three drafts run two to three times the maker's own seven lines, and nothing in an order budgeted
  how many lines a scene may take. A block now carries `seconds` and `lines`, solved on the scene's clock before the
  words and counted on the scene as played after. Set to seven lines and 45 s on the fixed run's film, the readout
  says the hold-up is 35 s and six lines over and that its lines take 53.9 s, its crosses 11.8 s and the rest 14.3 s.
  An order's `seconds` is the same for the whole film, shared among its scenes: at 110 s, with the hold-up already
  playing 80 s, the radio call is briefed with the 30 s left; at 60 s the film is said to be 20 s over with nothing
  left for the call. No run has yet written a scene to a budget.
- **A person's beat list and a block are different things.** Eight numbered beats had to be condensed to an in, a turn
  and an out by the agent, and a proposed beat list has no field of its own; it lives in the agent's message.
- **A scene written elsewhere has no context-only home.** The prologue's earlier scenes had to go on the sheets as
  speech points, so the first event had no `before` to join to.
- **The film cannot play this scene's second half.** A slide, a dive, a fall and closing doors are notes: kept, never
  played. Crosses and waits stand in. An unseen speaker and a part seen only on a call screen have no form either.
- **A line that opens with "..." is refused**, with a message that names neither the line nor the cause. The maker's
  own "... This is Coral." cannot be entered as written.
- **The readout does not say how each script line was read** (a line, a direction or a note, with its seconds), and
  `long-take` names a shot number, not the line.
- **The set department's proposals from a scene's notes are noise here**: the hero's name Coral read as a landscape,
  "door" read as a street of houses.
- **Finding the method.** `forward_context` has no row for a cutscene or dialogue, and the catalyst is named once, deep
  in the film-studio card. Both runs found it; neither thought it easy.
