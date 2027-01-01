# 1231 × 16 · The Return of Craft II

31 December 2026 · [Plan](../../../docs/4.0/1231.md) · [Receipts](results.json) · [Visual review](review.json) · [Room review](fit.json) · [Operator replay](audit.json)

**Pixel hypothesis.** Given six studio calls, can an independent creator make a world, see a problem in its pixels and verify a change to that same world? Would the room checks from 14 and the defaults from 15 reach the creator on the route they actually choose?

**The transfer test missed its target.** The scores exactly repeated 08. All four workshops reached a first view, both rivers arrived without pictures and no portrait reached a browser within budget. No visit established all the requested visual qualities. No fresh agent used the room preview or the opt-in Golden Defaults route. This study measures access to those capabilities through normal authoring. It cannot evaluate their performance when enabled.

| Cohort | Visits | Page delivered | First view inspected | Visible revision |
| --- | ---: | ---: | ---: | ---: |
| F07C | 10 | 5 | 2 | 0 |
| 1231 × 08 | 10 | 6 | 4 | 3 |
| 1231 × 16 | 10 | 6 | 4 | 3 |
| Target | 10 | 10 | 9 | 8 |
| 16 · Workshop | 4 | 4 | 4 | 3 |
| 16 · Portrait | 4 | 0 | 0 | 0 |
| 16 · River | 2 | 2 | 0 | 0 |

**What changed on screen.** In 04, the lamp became visible above the bench. In 07, the press moved away and the room washed out. In 10, the brick and bench brightened but the press still obstructed the composition. All three used calls 4, 5 and 6 for first picture, edit and second picture. A rejected finish in 01 delayed the first picture until call 5. The remaining call could pay for only half the edit and export sequence.

**Where the time went.** The adapter recorded 59 paid calls. Thirteen timeouts accounted for approximately 2,050 of 2,719 seconds of elapsed call time (75%). Ten of those timeouts occurred during character creation. That is where most of the measured time went before any of these creators could see a face. The measurements include the study's process overhead. They say nothing about frame rate, Mac performance or AI token consumption.

## What existed without a receipt

| Portrait visit | Build attempts | Saved sketches | What reached the creator |
| --- | ---: | ---: | --- |
| 02 MCP | 3 | 2 | Three timeouts |
| 05 CLI | 2 | 0 | Two timeouts and an empty recipe list |
| 08 MCP | 3 | 3 | Three timeouts |
| 09 CLI | 2 | 1 | Two timeouts, then a reference from listing recipes on call 6 |

Each saved sketch had a sword assigned. Distinct references and recipes are recorded independently from call responses. Each row's creation time is approximate to a second. It cannot establish exactly when a commit became visible. A time limit by itself says nothing about whether it is safe to start over.

**Operator check.** After the visits, [exporting](recovery.json) the first saved mage in a database backup took 19.429 seconds. The fitted portrait opened offline. Play advanced the timeline. The two recorded endpoints do not establish expressive motion. The visible collar was burgundy, the sword was outside the frame and the requested blue robe was unverified. No recipe changed. This was a separate, unscored export. It does not establish a faster creation path.

**Offline river.** On the returned page from 03, a 560 × 390 live screenshot timed out after 210 seconds. The [fallback](step.py) used a paused browser clock, manually advanced it and captured the original page at 420 × 293. The opening view showed a figure above a dark river valley. The river camera showed rocks, conifers and a pink sky. The viewpoints differ. They cannot establish moving water, wind or smooth playback. The [offline replay](audit.json) also covers the final exports from 04 and 07 and the separate recovered portrait. The four replays recorded no HTTP requests or page errors.

## Was the room review available where it mattered?

All four opening recipes chose a steel press and oak workbench. Replaying the [14 review](../14/README.md) against the originals found press overlap with both the inner wall and the bench bounds in **4 of 4**. Three also had a ceiling conflict. A bounds overlap flags a risk. It cannot prove a mesh collision or tell which surface the artist wanted to see. The checks run in Prime World recipe preview. None of the four studio create receipts contained these warnings.

In two edits (04 and 10), the studio accepted `dress: false` on the individual room as well as on the stage. The [room checks](../../../world/stage-checks.mjs) declined that shape. Removing only the room flag from a disposable copy restored eligibility in both cases. There is no equivalence claim for the copies. Keep the original verdict unknown until the two render paths are compared.

**Engineering priority.** Return a durable handle for accepted work, let a retry resume it, and separate delivery of the saved file from the optional preview. Preserve validation, expose pending and failed states and bind the picture to the exact returned page hash. Include the existing fit warnings in the studio create and update receipts wherever supported. Check for lost detail on the actual image and retain the earlier page. Repeat the same visits before raising the score. These changes remain proposals.

## What the creators inherited

All four first portrait requests chose the [example](../../../control/lib/mcp/catalysts/fit-sand-surface.md) plate `leela`, seed 287, age 36, bob cut and `listening` expression. Those exact choices were absent from the client brief. The creators varied clothing or hair tint. This is convergence in requests. The study cannot establish how different the rendered faces would look or what the creators would choose without the example.

Both river recipes recognized mountain, river, grass and dawn. Both listed flowing, ripples and breeze as unread. The renderer can include its own motion. There is no basis to claim those words controlled it. Three attempts requesting a picture wrote a complete page and timed out. On both interfaces a page returned without a picture matched the corresponding earlier file byte for byte.

| Visit / call | Interface | Seconds until write | Seconds left until timeout | Bytes |
| --- | --- | ---: | ---: | ---: |
| 03 / 4 | CLI | 36.67 | 113.60 | 22,180,591 |
| 03 / 6 | CLI | 39.43 | 110.72 | 22,180,591 |
| 06 / 5 | MCP | 36.23 | 119.12 | 21,880,852 |

The interval after writing measures everything after the file write, including any remaining studio, capture, transport and shutdown work. It cannot isolate GPU time. The outside copies did not count toward delivery. Every returned page was retained separately by call number.

**A visible change can hurt.** In workshop 07, the number of pixels with all three channels at least 230 rose from 4 to 468,014 of 491,400. The lamps remained discernible. Most detail in the bench and masonry disappeared. The 230 cutoff is descriptive and was chosen after seeing the damage. The same page reopened offline at 560 × 390 with 208,328 of 218,400 pixels meeting the same cutoff. Several things changed together. No individual light has been isolated as the cause.

## Method

Repeat [F07C](../../1228f/craft/README.md) and [08](../08/README.md) with ten fresh independent agents on private candidate 4.0.0-rc.4.1231.8. No development context, solution hints, revision requirement or communication between sessions. Each received one [verbatim brief](../../1228f/craft/briefs.json), the invocation format, permission to inspect returned pictures and the budget. Each used a separate local home. Calls were serialized, including free initialization. Odd visits used the CLI and even visits used packed MCP. The original adapter truncates displayed text at 12,000 characters. Manuals, retries and errors cost a call. The CLI process timeout and the MCP response wait are 150 seconds. MCP startup and termination can add time. The clock samples file timestamps outside the queue. Times are approximate, specific to this host and unsuitable for comparing hardware.

Count a visit once in each applicable column. Delivery requires returned HTML. A first view requires a matching capture actually inspected by the participant. Revision requires an observed first view, successful edit of that reference, changed recipe and page, a second observed frame and an identifiable visible consequence. The pixel count uses a difference above 12 on any 8-bit RGB channel. Animation alone is insufficient. These counts describe the route, independently of artistic merit. Small samples, varying prompts chosen by agents and host load preclude attributing differences between cohorts to a particular change.

## Repeat and verify

From the repository root, verify the historical evidence with `python3 -B research/1231/16/check.py`. The study is research only. No studio behavior changed. [Kit hashes](SHA256SUMS) identify the private build used. A repack may have different timestamps. Use Node with node:sqlite, Python with Pillow and Playwright, the original F06E archive and a compatible local Chromium. Keep a new cohort in a separate worktree to preserve this one.

```sh
d=research/1231/16
study=/tmp/craft-ii
export MOJULO_CHROMIUM=/absolute/path/to/chromium
bash "$d/prepare.sh" /absolute/path/to/F06E.zip "$study"
root="$study/trial"
python3 -B research/1231/08/clock.py "$root" &
clock=$!
python3 -B "$d/observe.py" "$root" &
watcher=$!
```

Follow the [08 procedure](../08/README.md) with the adapter at `$root/visit.py`. The operator watches only for completed writes on timed-out exports. The collector records first portrait choices from the guide and first request for this cohort. Adapt those extractions to the actual call order on a new run. After all visits, allow the timing log to record the last call.

```sh
touch "$root/done"
wait "$clock" "$watcher"
python3 -B "$d/record.py" "$root"
node "$d/fit.mjs" "$root" > "$study/fit.json"
```

The following commands refer to this cohort's private evidence. The operator uses a SQLite backup and a longer export deadline. Keep these actions separate from participant scoring. The report reproduces studio frames and later captures unchanged. Only returned pages, their available recipes and captures, and the scored findings enter the scenes archive.

```sh
python3 -B "$d/recover.py" "$root" 2 sk_qrzhmrca30
python3 -B "$d/reopen.py" "$root" portrait 4-6 7-6
python3 -B "$d/step.py" "$root"
python3 -B "$d/check.py" "$root"
python3 -B "$d/report.py" "$root" "$study/1231-16-The-Return-of-Craft-II.html"
python3 -B "$d/qa.py" "$study/1231-16-The-Return-of-Craft-II.html"
python3 -B "$d/scenes.py" "$root" "$study/1231-16-Scenes.zip"
```
