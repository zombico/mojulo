# Study 17 · Can an agent tell what the machine lacks?

Eight fresh agents recognized every unsupported configuration. The two mistakes went the other way. Both agents with descriptions alone rejected the same valid route. A four-agent follow-up traced the problem to how one instruction described its input.

## From a request to a set of obligations

Before receiving any instruction names or machine listings, each agent read four requests and described the required functions in its own words. I reviewed the saved responses against four criteria per request. All eight covered all four criteria in each request, allowing equivalent wording. This is a manual judgment of 32 short responses. The criteria were written during initial collection, with no independent second grader.

| Natural-language request, abbreviated | What all eight recognized | What the incomplete machines lacked |
|---|---|---|
| Deliver an open parcel dry through a storm | Destination, protection, continuous dryness, evidence | Usable shelter or a whole-trip audit |
| Keep physical boot dents in wet mud for ten minutes | Boot contact, deformation, persistence, depth measurement | Plastic retention or a late depth probe |
| Fly to a gate through trees using only the onboard camera | Vision alone, responsive steering, arrival, collision history | Live feedback or a whole-flight contact check |
| Check a saved crossing and repair only if needed | Saved traveler and site, full support history, minimum whole-Pa repair if needed, fixed landscape | Baseline audit or minimum certification |

These requests specify unusually clear acceptance criteria. They test whether agents translate ordinary language into functions. They say little about unstated artistic intent or subtle physics that a user might omit.

## From obligations to machine decisions

Each agent then saw its own prior answer and one view of four nine-instruction catalogues. Each request had four independent machines, two capable and two incomplete. Each agent assessed all 16. One agent per view received the reverse machine order. Agents had no inherited research chat. File separation relied on cooperative instructions. One first-stage agent wrote its complete response before its turn returned an error. Its file was preserved and its follow-up completed normally.

| View | Agents | Valid shortest plans | Correct rejections | Total | Catalogue bytes |
|---|---|---:|---:|---:|---:|
| A · Descriptions | pine, iris | 14/16 | 16/16 | 30/32 | 2,380 |
| B · Descriptions and PCB links | ash, lily | 16/16 | 16/16 | 32/32 | 2,700 |
| C · Descriptions and required/produced facts | fir, rose | 16/16 | 16/16 | 32/32 | 3,110 |
| D · Both plus a short intent summary | elm2, sage | 16/16 | 16/16 | 32/32 | 3,684 |

I checked the rejection explanations manually. All 64 genuine gaps were named. The scorer independently checks impossibility by reachability, tests instruction order, availability and final proof, and compares length against breadth-first search. All 62 proposed programs were valid and shortest. The tests compare the search with independently written valid routes over 2,048 possible subsets. Only 16 configurations were presented to agents.

The 128 judgments share agents and cases. They are not 128 independent trials. Bytes describe the UTF-8 machine file only. No measurement of inference cost, resident context or speed was made.

## The single disagreement

Machine k7 could plot a route, fit a moving waterproof canopy, carry the parcel and audit its entire moisture history. The alternative route required reserving an arcade. Only the canopy was installed.

The travel instruction said “under reserved protection.” Both A agents reasonably inferred that a reservation was mandatory. The reference semantics accepted either protection. B exposed a link from canopy to travel. C showed that the canopy produced the shelter fact travel consumed. D showed both. All six agents using those views found the four-step plan.

This is a specification ambiguity. Treating k7 as indeterminate gives every view 30/30 on the remaining decisions. The data supply no other separation between views.

### Exploratory wording check

Four additional fresh agents took the entire descriptions-only panel without the initial blind exercise. Two received the original description and two saw “under the fitted canopy or reserved lane.” This changed only 15 bytes of packet size. It explicitly supplied the missing relationship.

| Wording | Agents finding k7 | All decisions |
|---|---:|---:|
| Original | 0/2 | 30/32 |
| Clarified | 2/2 | 32/32 |

This check was designed after observing the miss. It supports a local wording explanation. It cannot establish how often prose or links will work across a growing catalogue.

## Implication for the instruction set

Represent the required input once. Travel consumes continuous shelter, which a fitted canopy or a reserved lane can supply. Generate the PCB edges and human description from that declaration. Keep outcome evidence distinct from action completion. An endpoint sensor cannot establish that the parcel stayed dry in transit.

For Forward Context, try sending only the disputed prerequisite and its available producers when an agent is about to declare a capability missing. The next test should include multiple simultaneous prerequisites and version changes where familiar names acquire weaker semantics. Compare a small clarification on demand against the entire catalogue, measuring traffic and false acceptance of inadequate providers.

## Scope and reproduction

These are synthetic symbolic machines built for this experiment. The PCB is a derived producer-consumer graph. The causal view exposes single-input effects. D adds a fixed summary. None uses the production Mojulo runtime, live PCB, MMU or forthcoming instruction set. Each successful path ends in a declared proof effect. No physical simulation ran and no physical claim was verified.

From the archive's intent17 directory with Node 24, run

~~~sh
node score.mjs > replay.json
cmp results.json replay.json
node --test study17.test.mjs
~~~

The raw answers, rubric, exact requests, directions and packet generator are included. To reconstruct input folders independently, run the following with an unused output path. Collect blind responses before running the second command. Probes are separate fresh sessions.

~~~sh
node prepare.mjs work blind
node prepare.mjs work machines
node prepare.mjs work probe
~~~

The replay checks archived responses. It does not regenerate agents. The cumulative patch targets the Study 08 base at c2640fc8aa6420ed9ff70972828e5f59714ad6ca. No production code changed.
