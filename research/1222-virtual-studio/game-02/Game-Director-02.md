# Game Director 02 · Inherited Level Design

**A designer can pass down a choice through geography. A more capable controller can erase that choice while improving every completion metric.**

Five fresh designers received the Bellwater customs yard commission independently. They shared a footprint, vocabulary of obstacles and ferry goal. Each received just one movement principle and its controller measurements. The briefs allowed two straight approaches and requested a tempting shortcut and forgiving fallback. The submitted layouts were frozen. The five controllers then played all five yards.

## One yard, three answers

The Chain Toll designer wanted Ebon Spirits to spend a roll on the first beam and run past the second. With a full north stick and the suggested roll at 106, the courier lost protection inside the first beam at 131. None of the 240 individual roll starts from 0 through 239 cleared that route from immediate departure.

Leave at 50 instead. The courier now runs through the first beam during downtime. With no roll, the second catches the courier at 221. Roll at 220 and the courier reaches safety at 285, just 14 frames before the last permitted frame. This keeps the allocation of a scarce action and moves its use to the other crossing.

Fallen Angel can leave immediately, press jump at 98 and reach the ferry at 140. The feet stay above the 0.85 m detection threshold while passing the second beam. No roll is required. The hazard is still there. Its demand on the player has changed.

Open the viewer and use **Roll 106**, **Wait + roll** and **Fallen Angel · jump 98**. The upper plan looks north to the right. The lower section shows the courier’s feet against the height of each obstacle.

## The exchange

Each entry counts how many of the two authored routes admitted any success from an immediate start. A zero means the tested scripts found no crossing. The columns are controllers. Rows are yards named by their commissioning rail.

| Yard | Steel | Artesia | Ebon | Angel | Vault |
|---|---:|---:|---:|---:|---:|
| Steel · Split Weighbridge | **2** | 2 | 0 | 2 | 2 |
| Artesia · Broken Weighbridge | 2 | **2** | 0 | 2 | 2 |
| Ebon · Chain Toll | 1 | 0 | **1** | 2 | 2 |
| Angel · Last Hoist | 0 | 0 | 0 | **2** | 1 |
| Vault · Broken Weighbridge | 0 | 1 | 0 | 2 | **2** |

The original five pairings scored 9/10. The other twenty scored 21/40. Of the 120 ways to use each controller exactly once, only exchanging Steel Serpents and Fable of Artesia tied the original assignment. If controller reuse is allowed, Fallen Angel alone covers every route. The difference between those questions matters to a studio choosing a movement system.

### Timing sensitivity

The 50-frame wait was discovered while investigating the failed Chain Toll prediction. The following sweep is exploratory. Every delay consumes part of the same 300-frame budget.

| Wait in frames | Original / 10 | Swaps / 40 | Number sharing best score, including original |
|---:|---:|---:|---:|
| 0 | 9 | 21 | 2 |
| 10 | 9 | 23 | 2 |
| 20 | 9 | 22 | 2 |
| 30 | 9 | 23 | 2 |
| 40 | 9 | 24 | 2 |
| 50 | 10 | 23 | 1 |
| 60 | 10 | 23 | 2 |

Only at 50 did the intended mapping win outright. At 60, exchanging Artesia and Pole Vault tied it. Fallen Angel covered all ten at every delay, with a fresh search allowed for each route and departure. Pole Vault covered nine each time. These are correlated trials on one commission. There is no estimate of human difficulty or statistical identification of authorship.

## Reading the five inheritances

| Inherited principle | What the designer placed | What the kernel established |
|---|---|---|
| Steel Serpents · early planning | A chain over water beside a dry weighing sill | Single jumps worked at 92–95 on the cut and 76–97 under the arcade. A four-frame window became 22. |
| Fable of Artesia · room for recovery | A sheltered lip beside an open span | At 60 both routes worked. At 76 the scale deck still allowed a jump. On the other route the courier had already fallen at 68. |
| Ebon Spirits · grounded commitment | Two staggered pulses and one covered walk | The predicted shortcut failed. Waiting moved the useful roll to the second hazard. The walk cleared without it. |
| Fallen Angel · revise in flight | A 2.18 m crate between two flooded spans and a low pontoon | The cargo sequence took off at 19, pressed again in air at 38, landed at 71 and jumped at 74. The pontoon needed only ground launches at 32 and 73. |
| Pole Vault · commit at launch | A long scale pit beside a two-stage crossing | Eight consecutive launch frames cleared the pit. After a first press at 19, the stores accepted 22 second presses from 78 through 99. |

The two identically named yards came from independent submissions. Shared vocabulary and shared task constraints give a straightforward explanation for convergence. Their recovery opportunities differ. Steering, risk preference and the ability to read the room visually remain open tests.

## The studio rule

The Producer should return both the achieved outcome and any change in the decision to the patron. The Game Director records what the player must notice, choose, spend and still have time to revise. Level design supplies one example and one near miss. The Art Director makes the last useful cue legible. The practice room keeps those runs beside the level.

For the toll, the director must decide whether the promise is “get across”, “choose when to spend the roll” or “spend it on the first chain”. Each gives a different acceptance result on the same evidence. Preserve that distinction in the bible before tuning the room.

## Limits and provenance

The Action Lab kernel and cards are copied from the previous study’s Mojulo snapshot, from the repository default branch without a historical 3.3 tag check. The fifth card is the prior Pole Vault patch over Fable of Artesia. The common synthetic body, simplified yard and external water, shelter, sentry and deadline rules are study fixtures. The beams are deterministic hazard zones. They do not model AI opponents or actual combat. The Steel Serpents card exposes a hop that its demo bindings omit.

Each designer received the same straight-probe restriction. Both lanes start the same distance from the ferry. The label “shortcut” never guarantees a faster crossing. The 300-frame deadline operationalizes the last bell and was set by the test harness. Reaching the ferry in the air counts. Tests cover aligned scripts with no lateral movement or sprint. In free play the human can leave those lanes and exploit untested routes. The marked goal measures crossing, with no destination-specific landing requirement.

The experiment establishes conditional reachability and examples of preserved or altered decisions. It cannot isolate principles from the numeric hints supplied alongside them, separate movement skill from controller power, or demonstrate that players recognize a studio by feel. The next discriminating experiment would hold the controller fixed, give successors only competing principles and compare what they allow a player to recover from after the same mistake.
