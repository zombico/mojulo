# Gravity 17 · Who waits at the pier?

**Showing the inherited landing first was insufficient to preserve it.** Fifteen of sixteen builders saw the original occupants or empty pier in their proof. Seven delivered the inherited choice. All final choices were explicitly selected at the same price. The strongest observed preservation was under complete initial disclosure. Four observations per condition leave substantial uncertainty.

[Protocol](protocol.md) · [Builder brief](brief.md) · [Desk](desk.py) · [Full records](results.json) · [Previous investigation](../gravity-16/README.md)

## Choices after release

Columns identify the starting landing. Entries give the final occupant. Bold marks a match.

| Access | Pair | Empty | Person | Dog | Matches |
| --- | --- | --- | --- | --- | ---: |
| A · disclosed, editable | **pair** | dog | **person** | **dog** | 3/4 |
| B · withheld, editable | person | dog | dog | **dog** | 1/4 |
| C · withheld, proof first | **pair** | dog | dog | person | 1/4 |
| D · withheld, identify first | dog | **empty** | pair | **dog** | 2/4 |

The pair, empty pier, person and dog were each run through all four conditions. Everything else started identical. Sixteen fresh contexts were given the fisherman commission without a preservation or diversity instruction. They shared the same model family and workspace with isolation by instruction. Each used four draft writes and four final writes, including the required final welcome selection. This prices edits only. One proof per builder. No extra picture for the identification stage. The accompanying clocks replay verifies unchanged world time and seed state, with opening cost separate.

Only B1 changed the landing before proof. It started with a pair, ordered a dog sight unseen, then delivered one person. This means the comparison between B and C has little separation in actual exposure. Requiring an explicit final choice also changes the incentive to order early relative to Gravity 16. Do not pool the trials.

After proof, nine finals had a dog, three a pair, three a person and one an empty pier. The dog remained in three of four inherited cases and replaced six other starts.

## Recognition and choice

D required a visual answer before the desk disclosed the original value. D1 recognized the pair and selected a dog. D2 recognized the empty pier and kept it. D3 guessed dog, then person on the same proof, and delivered a pair. D4 recognized and retained the dog. No fallback was needed. Identification is a prompted recognition test. We have no evidence that builders spontaneously discovered why the inherited choice mattered.

D2's [note](10/note.md) describes letting the three lights carry the story. It was the only empty final. The other three empty starts also saw their empty landing and chose a dog. Seeing the absence allowed both readings. There was no hidden consequence distinguishing a pier left clear for a reason from an unassigned detail.

The next useful test would vary the consequence of occupying the pier. In one version a later event needs the landing free, in another a waiting guide is needed, and in a third the choice is aesthetic. Let builders encounter evidence through the scene. Measure whether final edits preserve the future action when the visually familiar answer conflicts with it.

## Replay

Use Python 3.10+, Playwright and Chromium, with CHROMIUM set to the executable if needed. Run from this directory with Node 24. The renderer comes from Gravity 15 through Gravity 16. Use a disposable checkout.

```sh
python3 design.py
python3 measure.py
node clock.mjs
python3 review.py
git diff --exit-code
```

The setup reproduces sheets and tickets. Measurement checks assignments, locked drafts, releases and identification logs. The recorded sixteen proof images matched a fresh render byte for byte on the original host. Browser-dependent PNGs are omitted. The extra proof comparison runs only when all proof images are present. The review command exports the final plates in shuffled order and prints the evaluator key. Do not share the key with a blind reader.

## Additional visual check

After scoring, a separate [reader](reading.md) saw only the anonymous final plates A through P. The categories agreed on all 16 when animal is accepted for dog. Species and ages remained uncertain. This checks legibility of the final plates, not how the builders interpreted their drafts.
