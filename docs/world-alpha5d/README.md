# Alpha 5D · The Colour That Skips a Stone

One fresh director received [a two-view commission](brief.md), a site map in metres and a hoverbot command. It saw neither 5C's preference nor its route. The operator fixed the five beats, the interface for appearance changes and a ceiling of 32 renders. The agent selected the viewpoints, colours, shot sequence and stopping point. It used all 32 images (1,891,667 JPEG bytes). The desk was instruction-isolated. This is one trial.

## What the director changed

The first pass made festival lights vermilion across town. From the bridge the pier could then look like a second messenger. The [revision](v2.json) keeps festivals on the bridge coral and makes those elsewhere gold. Shade retreats toward violet. The shared rules have no beat overrides. The sky and the light levels on the stone also belong to the common treatment.

* **Game view** uses five glances at 1.7 m with 65° vertical field of view, slightly clearer air and compact festival halos. The player can look away.
* **Camera view** observes the crossing from the south. Two 19° close-ups bracket the wide pause. The direction moves to screen right and the light hands off to the tree above the dark last station. The camera treatment thickens fog and expands the bridge festival glow.

See the [log](log.md), [recorded requests](requests.json), [final positions](final.json) and [verdict](verdict.md). Requests 21–25 became the five game views. Requests 26, 31, 28, 32 and 30 became the camera sequence. All ten were re-rendered byte-for-byte before the final mount repair.

## Where the boundary held

The shared 5B capture page builds S19 and reads Alpha 5's published evening. Each call reconstructs its presentation from the base values, the shared layer and one context. A style cannot edit the ledger, passage bars, menu, dark lamps or station assignments. The observer remains a free eye with no body physics. Nothing installs a new board component.

The director saw floating supports and reframed two portraits. After the review the operator also seated the lamp posts for the final 5D presentation, including the original-light comparisons. The desk and earlier studies retain the old geometry by default. The ten final poses and styles were unchanged. The camera opener still crops a cyan fixture.

The [extra positions](holdout.json) were fixed before the trial. They were withheld from the director. The [audit](audit.json) includes both contexts at all five beats from four positions. On every check, game → camera → game returned identical game JPEG bytes and the complete page ledger stayed unchanged. The messenger centre was in view on 11 of 12 active checks. The west gate position missed beat one. The six active authored shots all included the centre. The test projects a centre ray against town geometry, without scoring peripheral glow, attention or aesthetic quality. A human can still miss a geometrically visible lamp.

## Replay

Follow [5B prerequisites](../world-alpha5b/README.md) and point MOJULO_CHROMIUM at a WebGL2 Chromium binary. The run here used Chromium 133 with SwiftShader and THREE_BUILD pointing to the npm three 0.187.0 build directory. Run in a clean output directory.

```sh
node --test docs/world-alpha5b/select.test.mjs docs/world-alpha5c/observer.test.mjs docs/world-alpha5d/style.test.mjs
study="$PWD/docs/world-alpha5d"
mkdir -p /tmp/bellwater-two-views
cd /tmp/bellwater-two-views
node "$study/render.mjs"
node "$study/build.mjs"
```

The renderer makes 40 directed comparison frames and 60 verification renders. The offline Two-Views.html embeds 80 stills, the 3D scene and the director's notes. Playback advances through five shots. Explore in 3D enables a movable eye using WebGL2. The review and audit costs are separate. No model is required to play back the saved direction.

For a fresh desk provide only the brief and an executable named look that runs look.mjs with the JSON argument in that desk. It expects versioned style files there. The published viewer's editorial notes describe this particular run.
