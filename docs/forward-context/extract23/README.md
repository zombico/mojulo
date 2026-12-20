# Study 23 · What can a technique inherit from SATI?

A fresh operator could reproduce the original read sequence while having insufficient evidence to decide what to tell the user. Preserving the request resolved that problem on this experiment. A short clarification also worked.

## Results

Three independent extractors wrote a Skill and a JSON contract. Two new operators per extraction saw only that artifact and the common API. Two more received the original request and API directly. Each submitted one program before seeing any test output. The evaluator ran every submission on the same 16 frozen cases.

| Material used to author the Skill | Correct call trace | Exact answer | Both |
|---|---:|---:|---:|
| A · Five recorded action and outcome sequences | 30/32 | 12/32 | 12/32 |
| B · Same five plus original request | 32/32 | 32/32 | 32/32 |
| C · Same request and five extra replay examples | 32/32 | 32/32 | 32/32 |
| D · Direct request, no extraction | 32/32 | 31/32 | 31/32 |

Primary total was 107/128 joint passes. The reference program passed all 16. One direct operator reported unknown when no usable route existed. The required answer was unsupported. Neither direct operator invented a minimum. This one difference is too small to establish an advantage over the prompt.

## What the receipts could establish

Four successful historical decisions were alerts at 72. The fifth machine had no usable route. A misleading reading of 97 was rejected before a fallback verified 72. None of these cases says whether 89 is safe. Strict thresholds of 80, 90 and 95 all reproduce every recorded decision. Neither the payloads nor the five answers establish a required 50 ms interval.

Extractor A explicitly marked these gaps. Its operators preserved the reading and returned unknown on novel verified minima. This conservative response loses exact-answer credit. Both also attempted a read at the wrong clock. Each matched six complete cases, all on missing or inconclusive evidence. No accepted holdout minimum was the familiar 72.

The original request included the six-second window, spacing, strict threshold, route preference, independent verification and budget. B and C both retained those distinctions. C had examples of equality, a clean run, a first-sample dip, a gap and a failed summary without recovery. The extra examples yielded no observable accuracy improvement here.

## Exploratory clarification

After inspecting A's artifact, I gave it to two further fresh operators with one additional author note.

> Require 50 ms spacing. For a verified window, alert below 90 and otherwise report clear.

They each passed all 16 cases. The original request remained hidden. The answer came from the known author policy, not from inference over the receipts. This follow-up reuses the same holdouts. It does not show that an automated system can always identify the right question.

## Provenance and scope

The source is Quiet Watch v1.0, a research technique formalized in Study 22. No native SATI transcript of that work was available. I imported operator 1's five first-run receipts into a new SQLite turns database using the table and turn hashing conventions from zombico/SATI nodejs/server.js at d5fa1ede47fc910cdadac14dfa9393ec7d04a4ea. Each reconstructed turn stores the original request, the returned decision as llm_response and the recorded calls and charges in machine_state. Five more records come from scripted replay of that operator. Timestamps are import times. The checksums establish internal consistency from import onward. This is not a recovery of the original chats or an independently collected production history.

The test harness preserved the Study 22 reference providers and trusted verifier. Cases included unseen dip locations and values on either side of 90, equality, zero, incomplete coverage, incompatible timing, missing capability, replacement, alternate path and a false claim with and without recovery. Routes were reversed on selected inputs. The timing test uses a real 25 ms provider and a host shim that refuses incompatible reads. Several families appeared during training, including the cutoff tie for C. Exact test instances were withheld. This tests transfer within one task family.

The grader checks state and numerical minimum, discovery, ordered route attempts, binding and verification flags and aggregate payload limit. It does not require byte-for-byte identical serialization, nor prove enforcement under arbitrary payload sizes. The host enforces the 2,048-byte allowance. The API description exposes the semantics of verification and two route names even to A. Agents cooperatively used separate directories, with no exposure to the original implementation by design. One extractor per condition and two operators per artifact do not establish population reliability. No model was trained.

## Recommendation for Skill capture

Store the user's decision rule alongside the route and relevant counterexamples. Label each rule as stated, observed, inferred or unresolved. Before publishing, identify two policies consistent with the history that would disagree on a new input. Ask the author only about the disagreement. Keep the resolved case as a regression test. Never promote a measured byte count into a guaranteed upper bound.

## Replay and artifacts

Under docs/forward-context/extract23 in the portable archive, use Node 24.

~~~sh
node --test audit.test.mjs
node run.mjs > replay.json
cmp primary.json replay.json
~~~

A, B and C contain the original extractor inputs and unedited artifacts. C/SKILL.md and C/contract.json are the fuller example. A1 through E2 hold actual operator packets, assumptions and submitted functions. The SQLite database and history.mjs preserve the reconstruction. Run node history.mjs with a fresh directory name to regenerate input projections, then compare them with the archived histories. The frozen protocol and holdout hashes precede extraction. The cumulative Forward Context patch applies to the Study 08 base. The archive includes the separate ISA dependency. No runtime installation, merge or push was performed.
