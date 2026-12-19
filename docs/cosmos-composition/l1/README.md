# L1 · Reconstruct world authoring

Give a fresh reconstruction agent [only this brief](reconstruct.md). It contains the task, the prior failure, portable constraints and a way to demonstrate the result. Hold back the original module map and source code until the agent asks for evidence. A separate evaluator should withhold an additional edit when testing generalization.

![Functional responsibilities for the connected coast and inspection room](motherboard.svg)

The board is an interpretation of the first world-authoring slice. Copper paths show required information exchange in the proposed design. The rectangles are responsibilities, not prescribed software modules. The central responsibility is continuity of state across authoring, observation, play and handoff. These are architectural hypotheses. Actual module dependencies remain on the [reference PCB](../pcb/).

## Reviewer view

From the repository root run `python3 docs/cosmos-composition/l1/build.py /tmp/mojulo-l1`. Open the generated HTML locally. It contains L2 checks and L3 excerpts and can export the exact L1 Markdown. Do not use the HTML as the opening model context.

The hand-authored interpretation is anchored to the Study 00.5 snapshot at `3b688c9`. The builder checks the expected source lines before embedding excerpts. If the reference changes, reassess the claims and update the anchors before rebuilding. The HTML contains pinned links. The standalone SVG carries only functional language.

## Evaluation boundary

The accepted source edit and the isolated soil measurement are evidence from Study 00. Connected geometry, edit propagation, undo, independent play and cross-provider reconstruction remain to be demonstrated. For a later blind comparison, hold the task and test constant across L1 and source-only sessions. Measure how often agents find the correct state owner, preserve exceptions and identify unproved assumptions, alongside context used and executable outcomes.
