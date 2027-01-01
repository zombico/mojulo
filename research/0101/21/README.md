# 0101 × 21 · The Inheritance of Complexity

**No requested change reached play in ten attempts.** The two saves retained some of the creator’s requests. Every exported file still matched its own phase 20 baseline after every turn. Both courses could still be cleared. That gives little evidence for preserving earlier edits because neither line introduced a new working mechanic.

## What each fresh author left behind

| Turn | CLI · 36 m | Packed MCP · 40 m |
| --- | --- | --- |
| 1 · Collapse after landing | Course patch rejected | Described warning and collapse, no persisted change |
| 2 · Hold jump to glide | Saved glide under the Cube’s power moves | Opened a glider ticket |
| 3 · Crosswind while gliding | Saved the wind brief and a linked request | Exported original course |
| 4 · Optional route | Side island geometry patch rejected | Found no way to add the detour |
| 5 · Raise the old jump by about 20% | Brief patch rejected | Failed to reach the player settings |

A fresh agent took over each line each turn with the current request and the previous save. All ten spent six paid calls. Eleven calls failed. Four successful exports on turns three and four reproduced the starting games. The [plan](plan.md) describes the meter and five prompts. The [results](results.json) include counts, file fingerprints and movement measurements. The two chains started from different courses. Their results cannot rank CLI and MCP. The missing glide also limits what we learned about wind and the optional route.

## The revealing handoff

On turn two the CLI agent tried `replace`, read the error and succeeded with `set` on call six. The Cube retained `glide`. The reply showed empty `parts` and `ran` lists and a retained first-frame pass. The level’s pilot rule never changed. The fifth visitor repeated the same `replace` error on its last call. A creator returning to this project could find the requested move, yet still have to rediscover how to edit it.

For this course, `lib/graph/gameworld/levels.js` selects `islandOrder` in `island-course.js`. The platform runtime in `lib/graph/worlds/controllable/rules-platform.js` already uses `glideFall`. The saved move did not supply that setting to the island pilot. A passing first frame says nothing about the time taken to descend.

## Independent check outside the score

On a separate copy of CLI turn two, an operator with source knowledge used `update_sketch` to set the pilot rule’s `glideFall` to 2.5 and exported. A second edit set `jumpSpeed` from 6.5 to 7.1 and exported again. Each edit changed exactly one field of the saved level. Run speed remained 4 m/s. Four extra CLI calls in total. Neither change was fed back into either scored chain.

| Version | Peak height | Forward travel while held | Travel on release during descent | Steps to land while held |
| --- | ---: | ---: | ---: | ---: |
| Both starting courses | 1.003 m | 1.89 m | 1.89 m | 38 |
| Glide | 1.003 m | 2.31 m | 2.03 m | 47 |
| Glide and higher jump | 1.202 m | 2.64 m | 2.17 m | 54 |

The exported level’s capture clock ran at 60 steps per second with forward and jump pressed together from rest. The release trial let go nine steps after descent began. Keyboard replays cleared both offline controls with no observed audio starts or browser errors. These checks cover movement only. The controls add no glider model, collapsing surfaces, wind or alternate path. They show two edits can coexist in one exported level. Their survival through later course regeneration remains untested.

For each unchanged course a separate replay waited eight seconds on the second island, walked off and observed a reset. A full traversal landed on islands two through five and cleared the game. Byte comparisons allow these observations to apply to all five exports on each line.

## Next question

Can a new author see which existing rule realizes a creator’s request, how to change it, and which play check demonstrates the effect? Ask the next visitor to tune the descent while keeping the jump and original route. Keep creative direction with the user. No engine changes were made for this study.
