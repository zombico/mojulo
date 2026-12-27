# CHIBAKU TENSEI 19 × Generative Sufficiency × Conditioned Potential for Manifestation

**North Reach survived Tor's disappearance in both layouts under all five seeds.** The smallest successful standing order was one recursive invitation. Its effectiveness depended on an actual transfer of skill, a closed network of providers and some reserve from which work could begin.

## Authoring and investigation

Ten founders acted independently. Tor could give one last fishing demonstration to one resident, replacing any previous craft. Ten fresh successors received the resulting lesson entry and standing order after Tor disappeared. No founder rationale, private seed or conversation went with it. Each chain shared five registry reads, with at most two before winter. Reads could be declined.

| Seed supplied to founder | Extra UTF-8 bytes | Founder reads | Successor reads | Winter coverage |
|---|---:|---|---|---|
| A · Commission and common interface | 0 | 2, 2 | 2, 2 | 4/4 in each layout |
| B · Station equipment and stock | 121 | 1, 1 | 2, 3 | 4/4 in each layout |
| C · Existing supply links and missing provider | 94 | 0, 0 | 2, 2 | 4/4 in each layout |
| D · Dormant recursive order | 112 | 2, 2 | 2, 2 | 4/4 in each layout |
| E · Expanded settlement record | 335 | 0, 0 | 2, 2 | 4/4 in each layout |

Columns within each pair follow layout 0 and layout 1. Byte counts exclude common instructions, labels used by the interface, the shared model and all engine machinery. The founders and successors spent 31 of 50 reads. This is observation cost only. C tied E for fewest reads with 241 fewer seed bytes. A required no private seed but both founders obtained needs and craft records. D's founders still chose to check local facts. Two runs per seed are insufficient to rank the methods generally.

## The two villages

Each household needs one good. An enabled producer can meet another household's need by spending one of its own reserves. The existing commons engine delivers one unit on first use of a trade, two thereafter. It selects feasible work by need and elapsed time. Each household has capacity six. No household can supply itself. A pass requires all four to have at least four units within 24 autonomous steps.

| Layout | Fishing lesson | Resulting provisioning cycle |
|---|---|---|
| 0 | Iva | Iva gives fish to Ren, Ren salt to Ula, Ula line to Bea, Bea heat to Iva |
| 1 | Bea | Bea gives fish to Ren, Ren salt to Ula, Ula heat to Iva, Iva line to Bea |

In each layout only the vacant station could learn Fish without displacing another essential trade. It also held the four initial reserve units. All founders taught the vacant station and issued a single invitation starting there. Every successor retained it. Both before and after handoff, all ten constitutions yielded four links, 21 autonomous exchanges and ending reserves of 5, 5, 5 and 6 for Iva, Bea, Ren and Ula. A turn-nine checkpoint handoff reproduced each full work history and final balance.

## What had to survive?

- **Skill.** Removing the demonstration while keeping the order failed in all ten cases. Enumerating every possible learner, including nobody, found only one viable learner per layout.
- **Initiation.** Removing the order without a successor failed. With direct orders alone, all four effective edges were necessary. A single recursive invitation from any resident worked in a complete cycle. The learner was constrained. The initiator was interchangeable.
- **Working reserve.** Rotating the four starting units to each household still worked. Even one total unit at any of the four stations sufficed in these layouts. Zero units yielded no work.
- **Written memory.** Two extra successors received no standing order and no learner name. They knew one lesson had occurred, had three reads each and spent two each. Both independently chose Iva as invitation origin, including in the layout where Bea had learned fishing. Both passed and explicitly kept the learner's identity uncertain. This tests recovery with a surviving skill and accessible registries.

## Additional controls after the primary runs

Across all 24 assignments of four distinct trades, all four starting households and all four single invitation origins, every one of the 96 four-cycle combinations passed. None of the other 288 passed with the four initial units concentrated at one household. These are deterministic combinations, not independent model samples.

Two separate trading pairs isolate reach from reserves. Each row uses the same four units in total.

| Pairs enabled | Opening distribution | Final stocks | All supplied |
|---|---|---|---|
| First only | 4, 0, 0, 0 | 6, 5, 0, 0 | No |
| First only | 2, 0, 2, 0 | 5, 6, 2, 0 | No |
| Both | 4, 0, 0, 0 | 6, 5, 0, 0 | No |
| Both | 2, 0, 2, 0 | 5, 6, 5, 6 | Yes |

For a separate five-winter check, deduct four from each household at the end of each winter, carry the surplus and crafts forward, and restart practice at zero. Both layouts passed each season without further agent input. After the initial winter the opening surplus was 1, 1, 1, 2 and each new season took 20 exchanges. This is finite replay with an imposed seasonal reset. The practice bonus is an explicit productivity assumption. No fish population, depletion, weather or demography was modeled.

## Conceptual Register

A rule can be cheap to author because existing relationships do most of the work. Its reach depends on the particular world. A dormant network can contain every necessary craft and still fail to awaken. For a generative seed record what it can produce, where it can reach and what must already be available for the first act.

The lesson and recursive invitation are experimental operations. The invitation follows matching providers to enable trades before execution. The four residents, needs, shared grammar and productivity law were given. The agents chose who learned and where activation began. Mojulo's commons selected all individual exchanges. This establishes sufficiency inside a bounded provision model. It does not demonstrate spontaneous creation of residents, invention of recursive generation or recovery from the loss of a skill after Tor was already gone.

## Replay

Run `node research/chibaku-tensei-19/check.mjs --detail` on Node 24. The [script](check.mjs) checks the design prefix, records briefs and original answers, reconstructs each village, runs the native commons, verifies checkpoint continuity and applies controls. Use `--prepare` for founder packets, `--handoff` for recorded successor packets and `--lost` for the extra controls at indices 9 and 2. The replay does not resample model answers. All 22 contexts used the same model and were isolated by separate folders and instructions.

## Next inquiry

Remove the supplied recursive invitation. Allow readers to author one local response to a delivery, a shortage or a missing provider. Test whether propagation is discovered and whether the resulting policy wakes a disconnected household without requiring a complete village census.
