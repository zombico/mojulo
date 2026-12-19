# Sand Studio

Run commands from control with the project dependencies installed, including sharp. In the distribution the command is `mojulo script sand-build` (the `mojulo-sand` bin runs the same script). The example paths below assume the source kit is unpacked in an adjacent directory named examples.

## A fitted performance

1. Pass the hero object from Anika.json to create_character. Replace the persona object's spec.hero placeholder with the returned hero ref and call create_character again.
2. Pass the new persona ref to export_model with format html and sand set to `{"portrait":"fitted","take":"dawn"}`. For a staged crossing, use `{"portrait":"fitted","actor":"anika","body":true,"scene":{...}}` with the contents of scene.json in scene. A full body needs an outfit. A scene supplies its own performance.
3. Open the downloaded HTML in a WebGL 2 browser. Scrub the timeline and turn the camera. Check the eyes, lip closure, neckline and foot contacts. The captions and motion are silent. The built-in Lin, Jonah and Mira portraits remain available.
4. Change the take or tint with seed fixed. Compare restKey. The in-process cache retains up to eight head bakes. The page embeds the selected crop, compressed grain map and playback data. Disk size and draw cost are separate measurements. The rig samples joint motion without dynamic cloth or muscle correctives.

The six plate families are ama, erik, ren, leela, nora and rafi. Choose preview or portrait quality. For a local adult reference, follow the fit-sand-surface catalyst stages register and coordinates. Run `node scripts/sand-build.mjs register plate.json` and set sandSurface.plate to the returned ID. Files live in sand/plates under MOJULO_HOME or ~/.mojulo. A hero with a local ID requires that plate for recompilation. The baked page is self-contained.

## Structural studies and mounted parts

    node scripts/sand-build.mjs ../examples/skull/skull.json Ivory.html --ladder
    node scripts/sand-build.mjs ../examples/warden/warden.json Sun-Warden.html

Use front, side and back views of a rigid subject with consistent proportions. Each view specifies a relative file and optional crop [left, top, width, height]. Use alpha or key blue. Set flip on a profile facing right. The builder normalizes each silhouette to its own bounds. Provide size [width, height, depth] and spacing in millimetres. A single front uses rounded depth extrapolation. Additional views intersect the silhouettes. The resulting visible skin can carry painted cavities without hollow geometry.

The ladder defaults to a coarser front and then a finer structure. Override either with stages.mass or stages.structure on the part. A null view suppresses that view. The final pass always uses the main fields. The Ivory recipe demonstrates one, two and three inputs respectively. Stage builds are independent. Reusing the approved earlier view as conditioning for the next external image is an authoring decision.

Use right, up and front axes. Mount parents before children. Each pivot is at in the parent frame. The centre is offset in the joint frame, rotate uses degrees, apart controls exploded displacement, and s of -1 mirrors X. Share a part name across multiple mounts. The Warden uses twelve image parts and two packed blocks from the earlier Jigsaw study. Its original hierarchy is mapped to the biped roles described below.

Open the HTML to inspect Colour, Tags and Scene. The standalone WebGPU viewer uses shared metal values and a software fallback. Append #software to force the portable path or #readback for offscreen GPU presentation. The software path approximates the light. The .html.json reports give stored and drawn instance counts, material counts, cache hits and silhouette IoU on the masks used in fitting. Compare an unseen angle visually. A score near one cannot establish depth accuracy.

Rebuilding uses .sand-cache beside the output. Cached blocks are derived. Keep the source plan, views and approved .sand files. Each packed grain uses 16 bytes with position, RGB, radius, material, luminance and normal. Lighting and mount edits preserve the block. A changed crop or material invalidates its block.

Start agent guidance with get_catalyst using create-sand-hero or create-sand-asset and stage start. The image model is external. The structural workflow can also use supplied artwork. These players do not install the renderers in the game runtime.

## Batch the first construction

Start with the rig, physical dimensions and material of each unique part. Name the reusable pieces before requesting any images. Count a mirrored pair once. Omit packed or otherwise supplied pieces from the request. The sample in scripts/sand-fit/examples/warden-initial.json covers 22 mounts with 14 unique parts in a single 4 by 4 grid.

    node scripts/sand-build.mjs sheet scripts/sand-fit/examples/warden-initial.json > requests.json

The command prints JSON and requires no artwork. Give each prompt to an external image worker once, then place each returned PNG at the requested path relative to the plan. Check the named slots in row-major order. The planner does not call an external service. Initial request count measures prompts, not the number of attempts an image model might need.

    node scripts/sand-build.mjs scripts/sand-fit/examples/warden-initial.json Warden.html

Use sheets with up to 16 cards per entry. Each sheet has a distinct file, optional style and hex palette, columns, rows, pixels per square, gutter in pixels and key alpha or blue. The default gutter is 12 percent rounded up. Each card has a unique id and subject. A part without front uses its own name as the card id. Any view can instead specify {"slot":"card-id"} or an explicit {"file":"replacement.png"}. Keep the original slot order during repairs. Replacements can also come from a second smaller sheet. Reuse the original files. Rerunning the builder requires no fresh artwork.

The builder reads the PNG once, checks its dimensions and looks for an empty cut within ten percent of a nominal seam. It never paints over a touching pair. Empty, very sparse or edge-touching used cells stop the build. Narrow clearances warn. The report records nominal and actual crops, occupancy and margin. Check ordering, identity, residual marks, symmetry and profile depth visually. Add side or back views only where an orbit reveals a weak surface. A background that resembles the subject can confuse the blue key. Prefer alpha for blue artwork.

For an articulated humanoid use motion biped. Set origin to the root joint. Map moving mounts to pelvis, drape, torso, head, jaw, shoulder, upperArm, forearm, hand, thigh, knee, shin or foot with role. Mark foot mounts with sole measured from centre to ground in mm. Unassigned pieces inherit their parent. The original motion warden remains accepted. Generic still rigs do not require biped roles. These are rigid transforms with three demonstration actions, without automatic joint inference.
