# Study 23 · Persistent attention maps

How many required sensor identities can we track through a changing world without misattributing a single threshold failure? The highest warm capacity was 11,088 targets. Continuous coverage through an unannounced provider replacement topped out at 2,988.

## Maximum targets per 2,048-byte live window

| Strategy | Stable | One change | 1% change | 10% change | All change | Replacement | Mixed |
|---|---:|---:|---:|---:|---:|---:|---:|
| A · Cold absolute IDs | 526 | 526 | 526 | 526 | 526 | 526 | 526 |
| B · Retain IDs, refresh entire map on edits | 11,088 | 651 | 651 | 651 | 651 | 526 | 526 |
| C · Retain IDs, patch changed banks | 11,088 | 11,064 | 8,928 | 3,260 | 651 | 526 | 526 |
| D · Retain map, choose patches or compact snapshot | 11,088 | 11,064 | 8,928 | 3,696 | 3,696 | 2,988 | 2,988 |
| E · Cold compact snapshot | 2,988 | 2,988 | 2,988 | 2,988 | 2,988 | 2,988 | 2,988 |

Each bank has four addresses. One is required. The question is which required addresses ever fell below 90 across 120 readings at 50 ms intervals. Every window regenerates the signals, alternating sparse and dense dips. Stable refers only to the mapping. Edits switch to a different address in the same bank between windows. Percent counts round up. Replacement swaps all required addresses and starts a new provider epoch at revision zero. The mixed schedule runs stable, one, 1%, stable, 10%, all, replacement, one.

D versus E isolates persistence under the same four-way encoding. It gives 3.71 times the warm capacity on a stable map and 2.99 times at 1% churn. B versus C isolates patching. A versus E isolates the advantage of exploiting the bank layout. Study 22 used JSON address and risk pairs. This study omits unused ranking hints and uses binary payloads inside JSON. Attributing the whole increase over Study 22 to persistence would be misleading.

## Setup and recovery

D starts with a separately metered map. At 11,088 targets that takes 4,286 bytes across three setup allowances (353, 1,965, 1,968). Each live response then costs 2,047 bytes including confirmation. At 8,928 targets and 1% churn setup costs 3,566 bytes. At 2,988 targets setup costs 1,498 bytes. No live window may borrow bytes. An operator starting with no map can use E immediately and retain the snapshot for subsequent windows. Larger warmed capacities need preloading. If the provider changes above the cold ceiling, the answer must become unknown until discovery completes.

At a common 500 targets, the eight-window mixed run costs the following total observation bytes, including setup.

| Strategy | Setup | Eight live windows | Total |
|---|---:|---:|---:|
| A | 0 | 15,784 | 15,784 |
| B | 1,838 | 10,635 | 12,473 |
| C | 1,838 | 5,508 | 7,346 |
| D | 670 | 3,136 | 3,806 |
| E | 0 | 6,424 | 6,424 |

D saves 40.8% against E over that run. It pays more than E if every window replaces the provider and the initial setup is wasted.

## Procedure

A full absolute map costs two bytes per bank before base64. A compact snapshot costs two bits per bank. A patch stores a two-byte bank index and one byte for its new offset. A bitmap takes one bit per bank. C and D switch to a full map when patches are at least as large in binary. At roughly 8.33% churn D crosses that threshold. Reuse requires identical epoch and map revision. A patch needs its exact base. A new provider requires DESCRIBE and a compatible Study 21 plan. Every observation carries the window sequence, epoch, revision and coverage. A second stamp confirms the snapshot before the client publishes its decoded IDs. State is replaced only after validation.

The meter charges UTF-8 compact JSON for the description when needed, map pages or updates, bitmap, framing fields and confirmation. It excludes requests, preinstalled catalogue, transport headers, internal work and model tokens. Setup pages assume a frozen snapshot and reliable ordered delivery. Mapping memory lives outside the observation allowance. At the stable limit the retained Uint16Array uses 22,176 bytes and the monitor performs 1,330,560 sample checks per window.

The sweep prices every size from 1 to 16,384, the limit of four channels per 16-bit address bank layout. For each maximum the runner checks actual serialization and compares every client map and decoded failure list with source addresses and an independent scan. The next size exceeds budget in at least one window. Each of the 35 boundaries uses 32 seeds over eight windows. Another 32 seeds run the paired 500-target trial across all five strategies. Sizes are deterministic because all sequence and revision fields in these eight windows use one digit. Longer sessions need extra bytes as counters grow.

## Precision and limits

All 10,240 guarded windows matched the source. For a deliberately unsafe comparison we took the exact current bitmaps from the paired run and always decoded them through the initial map. That produced wrong sets in 184 of 256 windows and attributed 14,085 of 36,078 failures to the wrong address. The count of failures remained correct. The identity of the affected sensor was lost.

Thirteen guard tests cover replacement, sample coverage metadata, stale confirmations, invalid patches, missing state, oversized restoration and page charging. The simulation trusts the provider's declarations, complete samples and ordered channel. A false but internally consistent mapping, changes during a sampling window and lost setup pages need separate tests. The confirmation establishes a snapshot at a point in time. Later actions would need a fresh check. No production ISA change, live LLM performance claim or physical timing guarantee follows from these synthetic trials.

## Replay

With Node 24.24.0, sh and sha256sum, run `sh docs/forward-context/isa/study23/verify.sh` in the extracted directory. This runs the guards, regenerates results.json and verifies hashes. The file contains maximum sizes, next-size costs, page charges, example traces, per-seed totals and the frozen-map comparison. Study 22 is preserved separately in the same archive.
