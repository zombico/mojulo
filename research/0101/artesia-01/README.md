# 0101 × AR01 · The Blue Lantern

**What remains the same when the author changes how Ramba is freed?** The captain can lose the lantern earlier. Ramba still has to speak to Artesia before the guard returns. Carys can notice that the blue light is gone without knowing what happened to the fairy.

The [original Lagoona demo](https://github.com/zombico/fable-of-artesia-mojulo-demo/tree/4841c11c670a9ed33045e381451ae9e1744f3589) credits Mojulo 3.2.0 plus 1203-artesia-v3 at 45361dec8. Its recipes and exported events are the witnesses here. The published demo is untouched.

## A method for the next author

In Hijack City a bus arriving after a delivery can sell the new stock. Moving the delivery changes which passengers can buy. That study preserved 126 interleavings and exposed the limits of a model without travel or waiting. In Ceres a single rescue changes several parts of play. The common question is which dependencies an author must retain to make a different decision safely.

1. **Read the fiction, then walk the playable boundary.** Record what a player can do now, what the author promises for later and what is visible only in the distance. Keep names, voice, silhouette and local stakes. Give a fresh author the situation and the outcome to preserve. Leave the solution open.
2. **Find the smallest interaction with consequences elsewhere.** Keep the named participants, legal input, timing, cost, irreversible event and next choice. As in the board and strategy trials, include a tempting action that should fail. Preserve a reproducible opening.
3. **Make every medium answer its own question.** The story records a rescue. The quest reads completion. A guard press asks permission. The melee system resolves contact. A villager has limited knowledge. A manual may explain the timing after discovery. A picture should let the player see the light move. Keep authorship of testimony and art with the author.
4. **Build a second account from the rules.** Compare the original export, a new composition wherever possible and a small independent transition model. Replay the same inputs with one changed cause. As in flight, keep gained and lost cases. As in the street, test both the moment of contact and what happens after it. Compare states between endpoints.
5. **Check what crosses the boundary.** Enter directly, reopen a save, change the order, interrupt a conversation, repeat an input. Ask what breaks if a condition is missing. Use the real camera and a human handoff before claiming the experience survives. A controlled trace can establish the causal rule earlier.
6. **Return the general repair to its owner.** Keep alternate plots and new art in the study. Promote a change when it repairs a shared obligation and has a regression check. Let the next author revise the cause without hand-editing its consequences.

## What the game contains

Artesia, chief of the royal guard, returns from exile. A double has taken the place of her imprisoned brother Casval. Olric controls the dragons through the Royal Amber. The silent heroine frees them to recover the shards. The first rescue gives a personal meaning to a combat verb. Ramba knows his commander and gives her guard back.

| Place | What to preserve in a new presentation | Evidence in this pass |
| --- | --- | --- |
| Coast road | Teach movement, the three-cut sword string, roll, stamina and lock-on on the way to the camp | Compiled entry and guard restriction |
| Harbour village | Carys speaks about what she can observe from shore | Three dialogue conditions from the export, checked on reopened story and bag state |
| Shore road and drowned ruins | Captain, two specific escorts, lantern, conversation, companion, journal and ward | Exported events, rebuilt cues, revised trigger and independent rules |
| Storm reef | Keep the journey continuous and the freed companion meaningful on the way to the cave | Compiled guard restriction and story carry |
| Cave under the reef | Mouth, goblins in the hall, a draught in a niche, a three-phase drake and the storm shard | Controlled hit, pickup, use, defeat, death and award events plus a separate melee test |

The larger design continues from Lagoona through Athlan, Letzo and Khabar to the Imperial City. The exported journey ends at the first dragon. The later regions and a visit to Carys after the ending are outside the playable route. Her last line is a probe of an existing condition.

## The comparison

Try Captain first, then select **Captain alone**. The same input now starts the conversation. Finish it, try both guard timings, then switch the rule back. The original cannot accept that early ending. A broken lantern, a free companion and permission to guard occur at different points in this sequence.

Each row covers every five-letter word in the stated alphabet, including repeats and attempts out of order. The lair stops at death or victory. These are event schedules, never estimates of player behaviour.

| Rule | Inputs | Transitions | Outcomes |
| --- | ---: | ---: | --- |
| Original rescue | 3,125 | 15,625 | 2,375 bound · 642 speaking · 108 joined |
| Captain alone | 3,125 | 15,625 | 1,024 bound · 1,280 speaking · 821 joined |
| Cave | 7,776 | 27,906 | 3,124 open · 1 death · 4,651 shards |

All 59,156 observed transitions agreed. The revision retained all 108 joins and added 713. In the ruins, C, A and B supply defeats of the captain and his two escorts. X is another goblin. E ends an active conversation. In the cave, H and B supply a normal or boss hit, P visits the niche, D uses a draught, G supplies a grunt defeat and K supplies the boss defeat. Five boss blows exhaust 20 HP. A draught restores up to eight points and can be wasted at full health.

The original rescue uses the exported event bus data and a separate lowering of the relevant cues. The revision changes the start trigger to the captain cue in a copy. Both use the same bus implementation. The cave uses the exported reactions. The compact model in study.mjs is hand-written for the same concept interpreter as the Hijack City study. Its actions update simultaneously. It reads constants from the game and has no access to the reference results. The surrounding harness maps observed store writes and reopens them using the game store kernel. No page navigation or human save timing is simulated.

**Two boundaries matter.** Twenty-two synthetic defeat events can open the road exit even when only three distinct enemies fell. The rescue counts each of its own three once. Separately, a raw trusted scene-end event can set the flag on a fresh bus. The player model accepts E only after a scene starts. Neither probe establishes a player exploit.

**What the small model misses.** There is a later condition in the authored story. Injecting `ramba-falls` after the rescue emits the light’s departure cue. The journal still records the rescue and the guard remains available. Supplying the two carried flags in either order gives the same final dismissal cue when flags are ready. This is an out-of-scope probe of the exported ruins, with no claim about a playable later chapter. The compact model and illustrated scene deliberately stop before this event. A continuation must distinguish what occurred, who is present and what Artesia can still do. Binding all three to a single visible fairy would erase an important part of the story.

**A real repair.** The earlier lair gave a direct entrant guard without the rescue. The shared lair builder now calls withHeldGear, just as the approach does. All five freshly composed levels carry the story flag and the ward colour. The first four manifests stayed identical. The lair retains its shard reward. This change does not add a visible companion to the cave.

A separate native melee test checks the generated guard condition and supplies the corresponding input to a 100 HP test body using the lair guard. One frontal hit costs 10 HP at both timings before the rescue. After the rescue, three frames of guard give a parry and 30 give a block at 60 Hz. These are measured examples. The illustrated study displays those records. It does not simulate the whole fight or establish the precise parry window.

## Image generation as part of the same process

Use the cover as the identity reference. Compose a 1536 × 1024 view of the drowned ruins from the island brief. Put Artesia on the left facing the sea, a sunlit harbour beyond the broken pillars, a stone arch at right and an empty plinth underneath. Invite invention in masonry, vegetation and painted light. Reserve clear air above the plinth and at the hero’s shoulder. Exclude the lantern, fairy, magical glow, words and interface from generation.

The Mojulo image outcome manifest and scaffold record intent. The resulting illustration is an interpretation. The requested plinth centre at its top was (1096, 660). Inspection placed the live lantern near (1146, 650). That manual registration matters even for a form marked strict. Recheck it for a new image. The plate stays fixed while SVG and live text express captive, speaking and joined states. The same rule change now affects the journal, image, guard and dialogue with no new image call. A new pose, camera or location would need another view.

For a printed game book, freeze the state, rule revision and image registration together. For an interactive edition, keep the action, overlay and dialogue live. For a 3D edition, verify the same facts from the player camera while moving. The next useful test is to land a real strike before and after a rescue, leave the ruins, reload the reef and enter the cave through the normal route.

## Reproduction

In the unpacked AR01 directory, use Node 24 and run `node verify.mjs`. No dependencies or network are needed. Compare its output with checks.txt. The script rewrites ruins.json, early.json and cave.json. Each is also a play input for run_experiment_sweep in a compatible build. The art directory contains the direction, scaffold and generated painting. Run `node rebuild.mjs` inside the unpacked AR01 directory to rebuild the illustrated HTML.

For fresh extraction from a full Mojulo checkout with its control dependencies installed, start at the repository root. Put the demo checkout at the pinned revision under a temporary directory. The example uses a full checkout for convenience. Only recipe and the three relevant levels HTML files are read.

```sh
work=$(mktemp -d)
git clone https://github.com/zombico/fable-of-artesia-mojulo-demo.git "$work/demo"
git -C "$work/demo" checkout 4841c11c670a9ed33045e381451ae9e1744f3589
src="$PWD/research/0101/artesia-01"
for step in rail extract contact art
do
  node "$src/$step.mjs" "$work" || exit 1
done
cp "$src/study.mjs" "$src/verify.mjs" "$work/AR01/"
(cd "$work/AR01" && node verify.mjs)
```

Place the registered artwork at $work/plate.png, then run `node "$src/emit.mjs" "$work"`. Use `python3 "$src/browser.py" "$work/Artesia-01.html"` with Playwright and Chromium for the browser checks. CHROMIUM can name a browser executable. Generating a new painting is an independent authoring step. Replay needs no model.
