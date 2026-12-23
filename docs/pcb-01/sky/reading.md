# Sky | When should the audience know?

A creator should be able to say “let them hear the choir later” and receive a revised scene in which the singers still come as a surprise, the exit is still usable, and a second author can explain the timing. My organizing unit is **a change in what the audience understands**. A single change can involve several objects, media and moments. No one asset owns it.

## How to read the board

Start with the commission and follow two questions in parallel. What should someone discover on each route? What must survive even if the director completely changes the staging? They meet where the author assigns cues. An experience score is a small editable list of intended discoveries. For each, write who can encounter it, what they should notice first, what must stay hidden, what can signal it, and when that restraint ends. A still image might need only one entry. No universal timeline is required.

Follow the assignments into candidate changes, then reunite image, action, sound and interface in a rehearsal. A perfectly timed entrance in isolation can fail because a subtitle has already named the singer. Review the whole performance before showing a viewer the intended interpretation. A log can establish when a signal became available. Only an audience can say what it gave away.

The arrows describe dependencies across repeated edits. An editorial refusal can change the next arrangement. A successful publication supplies the next base. The history preserves the authority of earlier directions without turning every successful experiment into a rule. The graph shows a managed work in full. In Freestyle a person can carry the score, controls and decisions in ordinary source and notes, edit a copy and deliver it directly. The revision owner and persistent exception store impose no runtime requirement on that path.

## Worked example | The chapel

Imagine an interactive chapel. On entering, visitors should sense company before seeing who is there. A low note leads. A screen opens later to reveal the choir. The side exit stays legible and sunlight stays fixed. For this example I chose a minimum three-beat interval between hint and reveal. That number is a reviewable assumption.

| Take | First hint | Reveal | Interval | Ruling under the example rule |
| --- | ---: | ---: | ---: | --- |
| Original | 4 | 9 | 5 | Keep as the base |
| Delay the note | 6 | 9 | 3 | Accept |
| Open earlier on the original base | 4 | 8 | 4 | Individually feasible |
| Combine both | 6 | 8 | 2 | Reject |

I exercised the revision owner directly with those integer fields plus exit = 1 and sun = 7. The supplied validator required the interval and both unchanged values. Combining both forks failed and left revision zero intact. Publishing the delayed note succeeded at revision one. The earlier opening was now stale. A fresh attempt at beat eight failed, as did switching off the exit. The owner enforced a rule I supplied. It has no knowledge of singers or legibility.

The next test would start a second visitor in the side aisle with sound muted. At beat six, an anonymous caption such as “A low note sounds” could carry the hint. If a reflection shows robes at beat five, the timing rule passes while the discovery fails. Try angling the screen on a branch and recheck both routes, exit and light. Ask viewers when they suspected a choir and what gave it away. A returning visitor who already knows the answer needs a separate expectation. The caption, reflection, visual checks and audience responses remain hypothetical.

## What changes the design

- **Absence can be an authored choice.** A bright exit may be essential even during a quiet passage. Store the protected relationship separately from the current technique. The Last Orange archive reports that both shade reversals also changed fully open lighting, a useful counterexample to coupling motor direction and sunlight.
- **An unchanged picture can hide a consequential edit.** In Bellwater a lower preference survived under a higher one and became visible on expiry. A handoff containing only the winning choice would lose a future transition. Edit revisions there count changes to an evening, independently of the steps within it.
- **A closer match can still lose.** Alpha 6D reports six improvements to local features that all increased regional RGB error. Neither measure resolves artistic preference. Keep both readings with the rejected take. A creator may still choose the less faithful image for the sake of the sequence.

## Evidence boundary

I read the 4.0 baseline and its architecture, intelligence, world and evidence companions, the two working agreements, composition guidance and selected studies in the supplied ed607def1 checkout. I ran all five Bellwater tests with Python in memory, including comparison with full recomputation across twelve revisions, expiry, interruption and rejection. The stock Node test runner could not initialize the Vitest suites. I used Node 24 directly with control/lib/world/contracts.js for the chapel assertions above. I did not run the complete checkout suite, render the chapel, repeat the archived observer studies or test a human audience.

Observed records cover only those isolated behaviors. The board proposes the score, cue assignments and rehearsal as a way to join them. A reference on a proposal identifies its motivation. It does not establish implementation. An important open question is how a successor detects an unlisted route or an unintended cue. Saving an explicit list of untested paths would at least prevent a clean rehearsal from silently claiming complete coverage.
