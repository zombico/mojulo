# Pixel to Play 03A · Kurotani

What can you still do after leaving the composition? Two independently authored villages share one reference, a host, navigation controls, a ladder, an observation budget and six viewpoints. This is an environment study. There are no enemies or player body yet.

## Build

From this directory in a Mojulo checkout run `python3 build.py`. Open Kurotani.html locally in a desktop WebGL2 browser. The build uses the repo's Three.js modules, Shrine's dependency machine and adaptiveGas from world/render/merit.mjs. The distributed HTML embeds its own modules and the three art plates. The artwork is optional to rebuild the live village. To enable both comparison buttons, supply target.png, a/feedback.png and b/feedback.png. These are used in a separate image element and never sampled by the 3D scene.

## Try it

Drag to look around. Move with WASD, Shift runs. Walk left from arrival along the side of the inn. Press C at the wooden ladder and C again to descend. F switches to flight with Q/E altitude. H hides the controls. Keys 1 through 6 jump to arrival, reverse, behind the inn, inside, roof and upper shrine. Rooftop preset opens in flight. Selecting a village rebuilds its scene. First pass / Final build switches implementation. Target and Redesign toggle between concept images and the live view. GPU stats shows submitted geometry and the optional contact shading budget.

## What actually ran

The two author contexts used GPT-6.3 Astra Medium with the same target image and alpha.52 software, an optional extra concept image each (both declined) and one ImageGen revision per village. Both were given a 26,000 byte first pass and 32,000 byte final source limit. This constrains deliverables, without equalizing tokens, time or GPU work. Camera test positions were disclosed in advance. Only the common host and review were shared.

Cedar and Slate each supply a new construction program to the same rule evaluator that Shrine uses for its harbour. Dependencies determine dimensions such as road width, stairs and bridge placement. Both author additional details and collision rules in code. This does not install a new built-in Shrine template. There is no automatic inference of a unique ground plan from one image.

The forward step used each first-pass WebGL frame and the shared art target as ImageGen inputs. The creators inspected the new proposal and their own camera failures before revising the source. The proposal is a visual hypothesis. Details outside the frame are authored.

The WebGL2 adapter calls the alpha.52 adaptiveGas function on camera changes. It budgets optional depth-based contact shading over 16-by-16 screen tiles in centered bands. On first look or a major camera change the grant is 512 tiles, smaller movements cap at 1024, then stationary views fill the cache. A depth check guards reuse. The resident WebGPU backend and its physical 12.5 cm patches are not being run. This cache does not eliminate primary scene draws. Shading off also bypasses halo and vignette. No hardware throughput result is claimed.

## Checks

Evaluate the function in routes.js in the browser against window.study. It flood-fills a 20 cm grid using the scene's walk constraints and a 39 cm maximum step. Zero gap means a route to the sampled horizontal coordinates. The roof uses the ladder separately. This checks the authored navigation model, not every triangle or a full physical character controller.

## Results

Both variants reached the inn interior, rear lane and shrine from the street in the grid check. The two shrine paths were about 42.8 m and 40.8 m. In the separate host test, moving left from spawn brought the viewer to a ladder, C raised the camera to 8.87 m and C returned it to the ground. Climbing is constrained to an authored ladder and lookout. Ground collision uses explicit proxies.

At the arrival view, the first passes submitted 2,804,644 and 286,416 triangles. Cedar replaced a second reflected scene render with approximate light streaks and reduced geometry. The revised host and scenes submitted 509,184 and 883,576 triangles including the shared ladder. Slate added a rear garden, interior and roof detailing and revised the light response. A missing closing brace in Slate's revised fragment shader was repaired during integration. The counts describe submitted work, not frame rate. Neither prototype matches all of the target's fine surface detail, and the off-camera layouts are proposals.

The source of both construction programs is in a/ and b/. The renderer adapter is gpu.mjs, the climb is ladder.mjs, and the camera, controller and viewer are in shell.tpl.
