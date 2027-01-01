# 0101 × 22 · The Inheritance of a Working Edit

**Four requests reached play in full, two in part and four left play unchanged.** Both final games can be won on the original route or via the new side island. Phase 21 delivered zero playable changes on the same two starting saves.

The [protocol](plan.md) gave each of ten fresh visitors the previous save, the current request and six paid calls. They used 51 calls in total (26 CLI, 25 packed MCP). The cap was 150 seconds per invocation and 12,000 reply characters. No unused calls carried over. Model tokens were unmetered. [Measurements](results.json) include requests, calls, output hashes, flight traces summarized by input and route outcomes. The two courses have different lengths and one visitor per interface per turn. The study cannot rank transports.

## What changed in the Cube

For an existing detached platform course, both interfaces now point to the same design_game readout. It lists the current book settings, the saved player rule, measured reach, floor bounds and an editable patch. The guide distinguishes a request in the book from the rule in the current build. It shows the current values so another author can keep them while changing one setting.

The island builder now applies the Cube’s chosen power moves through the existing TRAVERSAL_MOVES table. It plans the original course before applying changes to the pilot, so tuning a jump does not rearrange the floor. A small set of numeric pilot settings can override the chosen moves. Additional static platforms use platformField for the walkable face and matching collider. The original jump check can now run along its original line while off-axis ground remains present in the simulation. That check does not certify the detour.

These are new connections and editing controls for this course family. We changed no runtime physics, added no prebuilt Beacon Run solution and gave the agents no special instructions. The linked move table and surface builder already existed. The test measures how well a fresh agent can use this new interface on known requests. Success here does not establish that a different genre offers the same controls.

## Five requests

| Turn | CLI | Packed MCP |
| --- | --- | --- |
| 1 · Landing-triggered collapse | Timed floor rejected | Both attempted forms rejected |
| 2 · Glide | Exported on call three | Exported on call three |
| 3 · Crosswind | Unsupported fields rejected | Unsupported field rejected |
| 4 · Optional route | Second jump and turquoise island | Second jump, slower glide and turquoise island |
| 5 · Higher normal jump | 1.203 m (+20.0%) | 1.209 m (+20.5%) |

The initial glide came from the same book path that failed to affect play in phase 21. Both agents selected it on call two. Both games travelled 2.31 m with jump held, 2.03 m with release during descent and 1.89 m originally. Peak height remained 1.003 m. The crosswind requests left the turn-two games byte-identical. No sideways movement appeared without a steering input.

On turn four the CLI visitor tried an air dash, then moved the island closer and switched to a second jump. The MCP visitor chose that second jump and slowed the fall limit from 2.5 to 1.55 m/s. The new routes actually worked in both exports. The replay jumped from the second platform to the side island and back to the fourth, then continued to the original light. Both routes require the player to steer. We award partial credit for the optional route because crosswind never arrived.

The final two agents each changed a single field in the saved level, jumpSpeed. Running speed remained 4 m/s. The MCP agent preserved its predecessor’s 1.55 m/s fall limit and the CLI agent retained 2.5 m/s. A separate browser replay on each raw export reached the goal by both routes. Omitting the airborne jump while keeping the rest of the recorded inputs sent both players into the gap. Releasing glide during the second jump still allowed the crossing. The detour rewards the extra jump. The test did not establish a need to hold glide throughout. A paced keyboard replay cleared each packaged offline game on its main route. The original control legend omits the second jump. To try the detour, move right from platform two with E, jump again near the apex and hold Space. Return to the fourth platform with Q.

## Interpretation

The user supplied every creative decision in the brief. The high-value information for a returning agent was what already works, the setting that controls it, and a way to tell whether changing that setting affected play. Phase 21 had a glide label with no corresponding movement. Here the next author could see a live fall limit and choose to retain or adjust it.

The remaining failures involve interaction between systems. The existing collapse trigger operates on destructible groups. The islands have static floor faces and colliders. Applying wind only during a glide would require a connection between a movement state, lateral force and a visible cue. Neither relation is available through this course editor. A useful next trial would change a landing’s support and its visible warning together, verify a fall on lingering and restore both on retry.
