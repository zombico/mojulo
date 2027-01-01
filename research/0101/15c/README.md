# 0101 × 15C · The Right to Forget

**A fresh editor can recover one specific fact it was never shown.** Both pairs saved the same close duel at 21 HP and identified the correct archived movement. The focused pair received 68.2% fewer bytes and used a fifth call. Peak process memory was similar. This establishes a smaller handoff for one task. It does not establish general relevance, lower RAM use or faster editing.

## One interruption, two independent visits

A fresh agent on each side received the [same brief](task.json) and three calls. We replaced both with fresh successors, with no conversation or private notes, and added the [same new question](return.txt). The first agents could see the save format but received no follow-up text. Four agents in all. The successors could use up to three more calls, including the save. Each agent received one free opening. All opening bytes count. Including those two openings there were six and seven desk exchanges respectively.

The two desks used the same [15B worker](../15b/README.md), 160 MiB soft admission budget, 1–12 trials per run, 1–24 keys per trial and six 60 Hz updates per key up to the first ending. A read, failed attempt or save costs one call. All agents saw the same small run summaries and had the same read operations. Both sides could inspect the same sources. We supplied the editable field, the exact starting recipe and the player's requirement. The agents chose their own requests. Neither model judgment nor model calls are used inside the selector or game.

| Observed in one visit per condition | Full archive | Focused PCB |
| --- | ---: | ---: |
| First opening, bytes | 15,524 | 2,545 |
| Successor opening, bytes | 46,190 | 4,243 |
| All desk replies including openings, bytes | 64,357 | 20,477 |
| Metered calls out of six | 4 | 5 |
| Runs / trials / supplied keys | 3 / 20 / 334 | 2 / 14 / 191 |
| Peak Node process RSS | 99.0 MiB | 97.8 MiB |
| Sum of command times | 4.86 s | 3.50 s |
| Active visit intervals combined | 22.32 s | 24.01 s |

[Requests, verified saves and measurements](visits.json) come from the meter. Bytes are compact UTF-8 JSON replies, excluding tool wrappers, prompts, requests and hidden model state. They measure the information offered to agents. Exact token usage and context retained by the host were unavailable. Linux wait4 recorded peak RSS of individual Node children including their workers, excluding the Python parent and model service. Active time spans opening through last reply in each half and excludes the handoff gap. The visits shared a host. Equal ceilings permitted different amounts of work. Do not infer a speedup from these times.

## What the PCB chose

The full view included the phase 15 manual, six prior studies with trial endings, and on return every new run with its traces. The [selector](../../../control/lib/machine/working-set.mjs) matched declared settings exactly. It kept the intent, starting recipe, edit boundary, source revision, and the latest two compatible summaries each from history and current runs. Its catalog retained IDs and settings even for unrelated cases. It gave no special weight to any study ID or answer.

The 1.4 m encounter with 6 enemy HP, dodge and lock enabled selected study h3. Changing the opponent, disabling dodge or changing distance kept a row out of the initial evidence. The unlocked 8 m movement study h2 stayed addressable. The successor retrieved it once and saved the correct historical positions. Confusing the two studies would have produced plausible but wrong answers.

| Four movement inputs | Current close duel t2 | Historical study h2 |
| --- | --- | --- |
| AAAA | −0.071, 1.702, 0 | −0.523, 1.656, 0 |
| DDDD | −0.071, −1.702, 0 | −0.523, −1.656, 0 |

20 HP failed on the second idle hit. 21 HP left one point after two hits and lost on hit three at frame 124. At 1.1 seconds the early roll retained 21 HP, the late roll 11. Immediate repeated attacks still won at frame 53. Both saves preserve every other setting. This is an editable recipe in the study record. The default game remains unchanged.

## Separating the view from agent decisions

We replayed all calls, checked each reply's size and digest, verified the score against the controller and swapped only the two opening views. With the full pair's actions fixed, the focused view would send 9,769 instead of 64,357 bytes, down 84.8%. With the focused pair's actions fixed it sent 20,477 instead of 62,301 bytes, down 67.1%. These are payload comparisons. A different view could change an agent's choices.

The focused editor retrieved an entire trace for 10,680 bytes. After the visits we added a narrower research query. For example, `{"observe":{"id":"t2","keys":["AAAA","DDDD"]}}` returns the final positions, frames, recipe and provenance in 326 bytes. The h2 query took 325 bytes against a 1,190-byte read. Replay checks both against the original rows. The agents did not have that operation in the measured visits. It cannot answer a question about motion between endpoints.

## Limits and next use

Keep the original record. Omit detail only from the immediate view. The source revision covers the brief and archive, and a mismatch blocks resumption. Attempt IDs are local to a visit. A matching recipe cannot prove that an omitted fact is irrelevant. Fields must be explicitly resolved and any other dependency must be supplied. The catalog grows with the number of rows. The research adapter still reads the whole archive locally. The selector is an internal component exercised by this desk, with no change to default CLI or MCP routing.

Use the same editable duel for phase 16. Keep its settings, expected player consequences and evidence addresses visible. Retrieve the full trace when timing is in doubt. Retain the original opponent and default player health as a comparison.

## Reproduce

Run `node research/0101/15c/check.mjs` with Node 24. This replays both visits from their requests, with a fresh process per call just like the meter. Running everything in one verification process initially triggered a 15B deferral as that process retained additional code and memory. The replay preserves the same 160 MiB admission budget. It does not repeat the human-language decisions.

For a fresh Linux visit start from an empty directory per arm. Use `full` or `focus`, with 1 for the first agent and 2 for the successor. Give the successor only the second opening. Append one quoted JSON argument per paid call. Example from repository root follows.

```sh
visit=$(mktemp -d)
python3 research/0101/15c/meter.py "$visit" focus 1
python3 research/0101/15c/meter.py "$visit" focus 1 '{"run":{"health":20,"trials":["........................"]}}'
```

After three requests the second opening becomes available. The desk writes only to the chosen visit directory. Use `python3 research/0101/15c/record.py FULL_DIR FOCUS_DIR` for the portable record of two completed visits. The meter assumes trusted local files and cooperative agents.
