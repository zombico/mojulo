# F05C · Demonstration · The consequence you can discover

**29 December 2026** · [Form](../../../docs/4.0/1228f.md) · [Previous experiment](../visible/README.md) · [Selections, predictions and screens](visits.json)

Can someone play the same saved harbour, explain what changed and choose a useful next step without a walkthrough?

## What a player could discover

All 15 fresh sessions crossed to the Tower and identified a legal next action in six selections. The starting menu said that Tower required soundings. The players found the teacher and used that information. None predicted fog lifting in their recorded prediction for a lesson. The distinction matters when describing what the demonstration proves.

| Client and weather | Players | What happened |
| --- | --- | --- |
| F05B, original harbour | 17, 53, 31 | All predicted that soundings would open Tower. All saw fog lift. All three explicitly left its cause unresolved. They reached Desk and each proposed offering to W. |
| F05B, delayed clearing | 46, 28, 62 | All reached Tower in fog. Two checked the lamp again after it had switched back to Quay, then proposed learning dispatch. The third learned it, saw clearing and left the cause open. |
| Interim wording, original harbour | 36, 25, 19 | All expected “Signal to Bellreef” to send a message or prompt a reply. All eventually recognized a route indicator and wanted to try Desk next. |
| F05C, original harbour | 12, 33, 50 | All predicted a green light for Bellreef, then red for Tower and green after the lesson. All cited the learned skill's fog label and chose Desk as their next destination. |
| F05C, delayed clearing | 58, 78, 41 | All crossed in fog. Two took Bea's lesson and attributed the clearing to dispatch using the displayed label. One skipped Bea, predicted a dispatch requirement at Desk, found the river controls disabled and proposed returning to Bea. |

The delayed copy changes only `presentation.fog.until.skill` from `soundings` to `dispatch`. The Tower always requires soundings. This separates the open route from clear weather. Five of the six final players encountered the clearing and all five identified the configured skill from feedback. The sixth never acquired the relevant skill. The control was invisible to the players.

## What changed in the player

“Look toward” led some players to expect a preview of the destination. Selecting an exit in an illustrated place actually shows its travel light. After a lesson the interface also reverted to the first exit, so a green lamp could refer to Quay even when the player had just selected Tower.

The revised client says **Check route light for**, puts the selected route first in the caption and holds that selection across a lesson. The skills list marks the skill that clears fog once acquired in an illustrated place. No weather answer is shown in advance. Existing saves, laws, teachers, movement costs and rendered geography stay the same. The delivery starts with the F05B checkpoint at Quay, turn 1, signals learned, 23 turns left. Only the player client changed in the bundle.

For a quick check, walk to Bellreef, select the Tower light and learn soundings. Check that the destination stays selected. At Tower, try walking to Desk before learning dispatch. A player can reach Desk before they can operate it.

## Method and scope

> Play this saved adventure. Explore as you like. Then briefly tell me what happened, why you think it happened, and what you can do next. Separate what you observed from what you can't tell.

Each fresh context saw the same prompt, one free opening screen and six selections. Each supplied one short prediction with each selection before seeing the result. A look used a selection even though it spent no game turn. All used six. This matches the earlier six-interaction allowance. The interface and work per selection differ from authoring calls.

The [player harness](play.mjs) uses the embedded client under Node 24 with the kit's jsdom and an in-memory canvas capture. Each player saw the rendered image, visible journey text, action buttons, alternative focus choices and rotation. The harness numbered the choices, marked disabled buttons and counted remaining selections. It omitted editing, diagnostic panels, the route planner, saving and other studio controls. Each choice replays that visit's previous clicks in isolation, checking text, options and PNG digests. The original group played the delivered F05B export. The new groups used the same checkpoint. Agents received no history, rule dump or host observations.

These were small groups from one model family. Their routes often matched exactly. The brief requested predictions and supplied a generic view example for command syntax. Multiple interface details changed together. The final summaries above are observations. The replay verifies the client outputs and actions. It cannot recreate a player's judgment. Native browser layout, file storage, human usability and other models remain separate checks.

## Repeat

Use Linux, Node 24.24.0 and a disposable RC.3 studio with the [F05B updates](../visible/README.md#replay-the-checks). The client supplied in the unmodified RC.3 kit matches the F05B client. The kit includes jsdom 29.1.1 inside mojulo-ui/standalone. Run from the repository root in Bash with new output directories. Execute only trusted HTML.

```sh
studio=/absolute/path/to/studio
node research/1228f/visible/check.mjs "$studio" ../before
cp world/browser/client.mjs "$studio/node_modules/@mojulo/world-runtime/world/browser/"
node research/1228f/visible/check.mjs "$studio" ../after
node research/1228f/consequence/check.mjs "$studio" ../before/Bellwater.html ../after/Bellwater.html
```

The [replay](check.mjs) compares checkpoints and the rest of the bundle, reconstructs the interim wording, and checks 90 selections. Four additional scripted visits check the same light before and after learning, both fog conditions, access to Desk without dispatch, and a first offer. Offering makes acceptance available. Water and Keeper still read E. Those probes are outside the player sample.

To run a fresh visit choose a separate directory per player. Display the printed lines and view.png together after each invocation. Keep the client version, weather argument, history file and study notes out of the player's instructions.

```sh
visit="$(mktemp -d)"
echo '[]' > "$visit/history.json"
player=(node research/1228f/consequence/play.mjs "$studio" ../after/Bellwater.html original "$visit/history.json" "$visit/view.png")
"${player[@]}"
# For each choice supply the player's menu number and short prediction.
"${player[@]}" 4 'I expect a different view'
```

Use `later` in place of `original` for the delayed condition.
