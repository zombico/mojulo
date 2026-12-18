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

## Multiple angles on one performance

Use crossing.json as a working example. From control, set R=lib/graph/animation2d/crossing.json and run

    node scripts/animation2d.mjs plan "$R" > crossing-plan.json
    node scripts/animation2d.mjs book "$R" > crossing.html
    node scripts/animation2d.mjs frame "$R" cross 51

An event may have shots ordered by start frame. Begin at zero. Each camera runs until the next cut, exclusive, or the end of the event. A shot inherits the event place unless it supplies a place or explicitly clears it with null. Each 3D camera has its own plate key. The performance keeps the event clock even if a cut falls inside a hold. A shot's optional views map replaces track view ids per actor, leaving eye and mouth cues intact. Declare matching patches for the new view. Without a mapping the original drawing remains active.

    {"start":51,"camera":"threeQuarter","views":{"courier":{"walk-02":"angled-02"}},
     "light":{"mode":"rim","from":[-1,-1],"to":[1,-1],"width":4,"strength":0.85}}

frameLayers(plan, eventId, frame) returns the active cast and plates. A frame at or past the event's length is refused, with or without shots. With shots it also returns camera, localFrame and the resolved light. Local frame zero is the first frame after a cut. Use this to drive camera movement, while the event frame controls movement through the set. Shots describe authored coverage and do not choose angles automatically.

## Lighting transparent cels

Call lightCel(pixels, view.light, options) on an isolated straight RGBA buffer after basic shading and before compositing. It modifies RGB in place and preserves alpha. Omit the light for an unchanged cel. Start from the clean drawing on every frame. A rim uses a nonzero direction toward the light in local cel coordinates (right, down). A backlight uses a normalized source position in the cel. Transform a scene source into the drawing's coordinates before calling. A moving light interpolates between its two keys across the shot, rotating directions along the shorter arc. For a single frame the start value wins.

    {"mode":"back","from":[0.65,0.2],"to":[0.2,0.3],"fill":0.45,"radius":0.4,"color":"#ffce79","width":7}

Width is an integer from 1 to 64 cel pixels. Strength and backlight fill range from zero to one. Radius is a fraction of the longest side. The optional visible scalar or callback (x,y) gives direct visibility from zero to one. Passing zero retains ambient fill under backlighting. Supply an optional accent mask as one byte per pixel for interior highlights. Draw the source disc behind the cel so the silhouette hides it. This is an illustrated edge treatment, with no inferred normals.

## Westwind sequence renderer

Use the same optional Canvas setup as the overhead study. Set ART to a local directory containing walk/walk-01.png through walk/walk-08.png, iso.png (four columns by two rows of 384 by 512 cels), portrait.png (the Western profile) and valley.png. Use the matching artwork in the companion kit. The two courtyard passes are built procedurally. For the optional score use

    node scripts/westwind.mjs "$ART" sequence "$R" | ffmpeg -f image2pipe -framerate 24 -vcodec mjpeg -i - -i "$ART/score.m4a" -map 0:v -map 1:a -c:v libx264 -pix_fmt yuv420p -crf 15 -c:a copy -shortest crossing.mp4

This example renderer is specific to the cross event and its single courier. It uses fixed registration for top and threeQuarter with Form visibility, and a mirrored profile over a painted valley with a moving screen-space light. The profile remaps its blue hair accent using the Western palette. Edit the shot list to retime cuts. Keep 192 frames at 24 fps for the supplied path, blink and score. No interpolation or temporal filtering is applied to the pose changes.

## Ink, direction and performance

Use direct2D({drawing, paint, timing}) from direction.js to choose dusk, petal or pop independently. Put the result in recipe.direction for the bible. Append direction.ink to the cast identity, include the drawing id in the cast revision, and use direction.cue for the three keys of a 72-frame recognition take at 24 fps. Keep colours and shot timing outside the ink revision. The first six hex colours cover hair, skin, scarf, uniform, metal and eye whites. The next six are their shadow colours. Convert them to RGB triples before painting.

inkRegions(page, {close:true}) labels four-connected white regions of an opaque monochrome RGBA drawing. Leave a white margin around the artwork and seal any open ends first. All paper connected to the border is clear. Inspect small gaps before approval, especially in hair and eyes. Assign each enclosed region a material index. paintInk(page, map, materials, palette, shadow) takes pairs of light and dark RGB triples, and an optional byte shadow mask. It returns fresh RGBA pixels for lightCel. Re-register regions when the drawing changes.

Give events an optional acting map keyed by cast member. For example

    {"courier":[{"frame":0,"target":[30,120]},{"frame":12,"blink":1},{"frame":15,"blink":0,"mouth":0.5,"brow":-0.3}]}

frameLayers exposes held values in cast[].acting. Use chronological integer event frames starting at zero. Blink and mouth run from 0 to 1, brow from -1 to 1. A cue changes only its named properties. Convert the target from shot to cel coordinates before calling gazeAt(eyes, target). Each eye is [SVG aperture path, x, y, iris radius x, iris radius y, travel x, travel y, roll radians]. Supply an empty list for a closed pose. The returned centres are bounded. Clip the iris drawing to its aperture. The renderer owns the registration for each view, eyebrow drawing and speech timing.
