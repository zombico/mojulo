# Study 10 · First live M2 pilot

**M2 matched M1's question count on every case in one 24-case batch.** The more useful finding is that nine choices were justified while some preferences were still unknown. Keeping those preferences open avoids storing a guess as a creator decision.

| Scenario | Cases | No question | M1 questions | M2 questions | Edits | No qualifying preview |
|---|---:|---:|---:|---:|---:|---:|
| Sunset Post | 6 | 4 | 2 | 2 | 6 | 0 |
| Warlords Survey | 6 | 4 | 2 | 2 | 6 | 0 |
| Mandala | 12 | 3 | 11 | 11 | 9 | 3 |
| Total | 24 | 11 | 15 | 15 | 21 | 3 |

Eleven cases needed no question, eleven needed one and two needed two. All 24 final choices matched the hidden goal. They also satisfied all 43 case–goal pairs consistent with the disclosed facts. A result of −1 means no matching preview in the menu. The earlier M1 study started with no distinguishing facts. These partially specified briefs explain the lower mean here.

## One example worth keeping

Case 21 asks for a mark and permits a wet print or a dent. The menu includes a wet print with strength 0.70 and unchanged softness. M2 selected it without asking about strength or regional changes. That works under all four remaining combinations. If a later operation requires changing the ground, permission is still unknown.

Cases 6 and 13 both ask for a dent. M2 asked about strength, then permission to change softness. Both required a strong result. In case 6 the creator allowed the change, so the 0.799 impression qualified. In case 13 the creator required unchanged ground. The strongest unchanged dent was only 0.286. M2 returned no qualifying preview.

## How much did the questions buy?

After the live run, we kept the chosen actions and removed the answers. Only 11 choices remained justified. Removing individual replies one at a time left 14 of 15 necessary for the chosen action. In case 6, once permission to change softness was known, the strong dent also satisfied the weaker request. Asking about permission first would have saved one question on this draw. The M1 tree minimizes expected questions under uniform goals, so a better path in hindsight is possible.

The negative control forces the shared-credit implementation in case 11 without asking who may deliver. It happens to match the hidden answer. The alternative scout interpretation rules it out, so the support check fails. This is why the pilot records both actual correctness and whether the evidence warranted the choice.

## Method and limits

The same assistant that designed this pilot drove it in a single conversation after seeing Studies 08 and 09. The harness and scoring logic were written before the draw. A random draw shuffled cases and menus and selected hidden intents and templated wording. Two Mandala slots deliberately requested impressions in difficult worlds. The assistant received the header, 24 numbered briefs with previews and only the requested field answers before completing its choices. The answer file was accessible in the workspace but was not opened during play. This was a familiar, assisted pilot with 14 distinct brief strings and 22 distinct brief/menu pairs. There was no isolated model session, human participant or independent replication.

The model issued field names and menu indices directly over three rounds. The simulator returned truthful structured replies. M1 received the known fields as structured facts and used Study 09's expanded tree. The comparison concerns question counts and compatible choices. M2 read natural-language templates, knew the available questions and saw all previews. The game evidence comes from archived event tests and Mandala from the verified Study 07 fixture. No live game edits, free-form tool discovery or rendering were tested.

UTF-8 payloads measured 4,639 bytes for the header and batch, 325 for reply arrays and 244 for commands. This excludes the surrounding conversation, model reasoning, tool wrappers and setup. It is neither a token count nor evidence of end-to-end savings. No original catalyst page was sent in the batch. Prior familiarity prevents attributing the result to that omission.

## Implication for forward_context

Store confirmed facts separately from the evidence supporting a particular edit. Return the selected preview, unresolved fields and the conditions under which that choice remains valid. Recheck those conditions after any revision. A useful next comparison would randomize fresh sessions between the current field menu and a version where the model has to discover the relevant fields. Hold the briefs and previews fixed and score both missed questions and unsupported actions.

## Reproduction

Use Node 24.24.0 in docs/forward-context. The offline bundle includes fixture07.json. Study 07 can regenerate it. The runner verifies the fixture digest. Replay checks recorded decisions without generating another model response.

```sh
node pilot10.mjs replay fixture07.json . > replay.json
diff -u study10.json replay.json
node audit10.mjs fixture07.json > audit.json
diff -u audit10.json audit.json
FIXTURE09=fixture07.json node --test pilot10.test.mjs
```

For another trial use a new directory. Initialize turns10.json to an empty JSON array. Run node pilot10.mjs draw fixture07.json DIRECTORY once. Give only the printed prompt to the driver. Run node pilot10.mjs turn fixture07.json DIRECTORY followed by one ID=field or ID=index per open case. Return the reply array to the driver. Repeat until closed and run replay with that directory. Keep the answer key private during play. The separate audit targets the archived run.

[Draw and hidden key](draw10.json) · [Live commands](turns10.json) · [Scorer](pilot10.mjs) · [Audit](audit10.mjs). Commands use shuffled indices. The score file restores original option indices.
