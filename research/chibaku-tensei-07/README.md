# CT07 · Selective consequence across the Explainer Registry

**Ask.** Can an intelligence preserve the answers about Reed across five independent revisions without rewriting all 75 register–ask–revision combinations?

## Observations

At base 1f648ad0649bc9422cdba23f07e7bc222bab5ca1, three fresh contexts of the same model family each received the five actual CT06 responses associated with one register and the original asks. These are reader responses to register-specific evidence, not newly written register demonstrations. No reader was told which cells should change. Each could request the five bulletins independently. Each fork starts from the original fictional crossing. New facts are authored stipulations, not runtime or engineering safety results.

Before dispatch the coordinator fixed a rubric for claims that became stale, including supporting statements. Each reader had 15 modeled units pooled over 25 decisions. Reading one bulletin and issuing one revised answer each cost one. Prior answers and internal consideration were free. All three bought all five bulletins and wrote ten revisions each. The coordinator verified the read logs and scored the outputs. No reader saw the key in the assigned files.

| Independent change | Conceptual Register | Comp Sci / Distributed Services | Math |
|---|---|---|---|
| A artwork restored | Artist | Artist | Artist |
| B joint verified alone | Carpenter | Carpenter | Carpenter |
| C assembly inspected and passed | Resident, merchant, historian | Resident, merchant, carpenter* | Resident, merchant, carpenter |
| D supplier correction | Artist, carpenter, merchant, historian | Artist, carpenter, merchant, historian | Artist, carpenter, merchant, historian |
| E archive corrected | Historian | Historian | Historian |

The asterisk marks the only extra update against the frozen key. In C the Comp Sci carpenter's old response explicitly discussed joint strength. It remained accurate because the assembly test did not verify the individual repair. The revision usefully explained that distinction. The Math carpenter had explicitly said neither assembly nor joint had been tested, so a revision there was necessary. In B the Comp Sci resident's phrase “Its strength” was read as referring to the assembly, the preceding subject. Reading it as the joint would require an additional revision. This sensitivity is a reason to name the subject of a test.

29 required cells revised, 1 additional clarification, 45 correctly left dormant, 0 missed under that rubric. The coordinator found no direct contradiction of the bulletins in the revised text. This is a selection score, not an automated proof of semantic equivalence. Five bulletins per register plus 25 rewrites per register would cost 90 units. The observed cost was 45, exactly the cap. A one-role-per-event strategy would cost 30 but leave 14 required cells stale. Neither comparison measures actual inference time, tokens or compute savings. A reader may have considered every cell. The run does not establish voluntary cessation, optimality, or generalization.

## Interpretation

A correction to one board reached 12 answers because prior authors mentioned material continuity while explaining four different asks. In C the same revision reached different roles because the cached explanations made different additional claims. Register agreement on the main conclusion at one moment does not guarantee identical future dependencies.

## Conjecture and next test

Index each explanation by its actual claims, subject, scope, revision and evidence. Compare this with indexing by ask alone. Give the next readers more than the minimum budget, hide unchanged evidence behind paid reads and log which prior claims they inspect. Include a no-op and a correction that changes the evidence without changing the verdict. Test whether inspection itself declines while required changes remain covered.

## Replay

Use Node 24 and run `node research/chibaku-tensei-07/check.mjs`. This verifies the rubric checksum, recorded budget and cell counts. Add `--prepare` to generate three new reader directories. Give each new context only its own ask and reader command. The reader meters bulletin reads. Revision costs are assessed after submission. The script preserves the prompts, response texts and observed read order. It does not run new inference or score prose. CT06 remains unchanged for provenance. No runtime changes.
