# 2D production planning

From control, copy lib/graph/animation2d/westwind.json to order.json. Run

    node scripts/animation2d.mjs plan order.json > plan.json
    node scripts/animation2d.mjs book order.json > bible.html

The same JSON is the portable source for both views. Call plan2D(recipe) from another studio to get its waiting list. This first rail runs independently of the sketch database and forge_motion. It does not generate images, render passes or certify playback.

## Requisition

Use version 1. Keep the caller in order.from, purpose in order.for and intended output in order.deliver. Set title, integer fps and events. Give each event unique id, notes and positive frames. The two Westwind events are alternative takes. A notes-only event waits for layout. Astra supplies tracks keyed by cast alias. Each cue is [startFrame, view, eyes, mouth]. Omitted expression fields reset to base and rest. Start at zero, increase strictly and hold to the next cue or event end, exclusive. Each view is a complete pose. A walk can use one view per distinct contact, transfer or passing drawing. Keep camera, lines and acting notes with the event. The planner reads exposures, not natural language.

## Bible

Use simple ids with letters, digits, underscores and hyphens. Keep identity, parts, motion notes, finish and approved view briefs together. Describe supported replacements on that view. When a design, registration or finish changes, bump affected revisions. Preserve the revision for a timing change. Inventory keys include the actor alias, so keep it stable across orders. A place uses mode paint for a reusable plate or 3d with a set ref and a camera id on the event. Give changed camera setups distinct ids. Bump the place revision when the set or lighting changes. Use backgroundOnly true for an intentional empty set.

## Commission and revise

Start with an empty inventory or retain approved entries. Read assets by action. Render jobs request external passes. For generate jobs follow commissions, deferring sheets with waitingFor until the pose is approved. Supply the reference file, brief and ordered items to the artist. Extract and register individual drawings. Set bible.inventory[key] to an object with ref, source and status review. Change to approved only after inspection. Rerun after every edit. Coverage reflects declarations, with no file access in the planner. A blocked event names its missing keys. The HTML is a readout, so edit the JSON.

Westwind records the previous study as an approved fixture. Artwork stays external. Delete the five inventory keys below courier/v1/turned/ to reproduce one facial sheet. At frame 134 Relief combines shut eyes and an open mouth while Hesitation holds the base. The profile blink is a procedural note outside these replacement tracks.

## Hybrid compositor and Westwind courtyard

From control, the optional study uses @napi-rs/canvas (tested with 0.1.100) and an external directory containing transparent walk-01.png through walk-08.png, each 443 pixels square with the head near (221,177) and travel up the page. Keep art and output outside source control. Install the optional canvas module in a separate directory and set NODE_PATH to that directory's node_modules.

    node scripts/westwind.mjs /path/to/cels proof
    node scripts/westwind.mjs /path/to/cels movie | ffmpeg -f image2pipe -framerate 24 -vcodec mjpeg -i - -c:v libx264 -pix_fmt yuv420p -crf 15 crossing.mp4

Proof writes Court.jpg. Movie emits 192 silent frames. The shot holds each drawing for three frames. Its rolled overhead projection keeps the architecture fixed while an optical push slowly tightens the crop. A foreground branch briefly conceals the crossing.

Use frameLayers(plan, eventId, frame) for the active drawings. composite(ctx, layers, shot) draws in ascending depth, with stable ties, optional opacity and half-open start/end. Each layer supplies draw(ctx, shot). overhead projects world metres to pixels and plane reverses the projection at a specified height.

formStage builds a light-space triangle index with era/sun and gets the two direct visibility responses from Form sunLitFaces. shadePass applies one response per nontransparent sample in linear light. The study uses an upward normal and a height approximation over the painted character. A joint silhouette projects her shadow. The posts and rails are 3D geometry, with painted ground and foliage layers. Depth ordering is authored. This is a fixed-view example with no general depth buffer, automatic foot locking or inferred character geometry.
