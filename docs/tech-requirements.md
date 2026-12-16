# Tech requirements — what it takes to run mojulo

The full-disclosure page for "what does mojulo need, how big is it, and what do the engine
extensions actually require." Written for the marketing site and for anyone confused later.
Every figure below is either read from the source tree (cited) or measured on a stated date on a
stated machine; nothing is a round number from memory. When a number and the code disagree, the
code wins and this page is wrong — fix it here.

Companion facts: the `get_substrate` drawer in
[control/lib/mcp/tools/context.js](../control/lib/mcp/tools/context.js) (the canonical
self-description; keep site copy consistent with it), [install-capabilities.md](install-capabilities.md)
(kernel + packs), and the [README quickstart](../README.md#get-started).

---

## The shape in one paragraph

Mojulo runs **two local processes** on your machine: an MCP server your coding agent spawns over
stdio (`npx -y mojulo`), and a dashboard (`npx -y mojulo-ui`, its own npm package since 3.0.0) that
binds to `127.0.0.1` on port 3001 or the next free port. Both read and write the same state under
`~/.mojulo/`. There is no hosted service, no account, no external telemetry, and no LLM key for the studio:
your agent is the reasoning loop. Game engines, Blender, slicers, and image or voice models are
**never installed by mojulo** — you install them if you want them, and mojulo detects them.

---

## Baseline requirements

| Requirement | What exactly | Where it's enforced |
|---|---|---|
| **Node.js 22.14 or newer** | Hard floor, checked at startup; older Nodes exit with a message. | `engines` in [control/package.json](../control/package.json); the check in [scripts/mcp-stdio.mjs](../control/scripts/mcp-stdio.mjs) |
| **An MCP host** | Claude Code or Codex get the most out of it; Claude Desktop and other hosts wire by declared profile. Claude Code also takes it as a plugin ([plugins/mojulo](../plugins/mojulo/README.md)), and ChatGPT as a plugin ([plugins/mojulo-chatgpt](../plugins/mojulo-chatgpt/README.md)). | [scripts/mcp-init.mjs](../control/scripts/mcp-init.mjs) |
| **A desktop OS** | macOS is the development and verification platform. Windows and Linux are handled by the installer and the native binaries below, but the engine gates are not verified there (see [Platform notes](#platform-notes)). | — |
| **No GPU** | Headless WebGL bakes rasterize on the CPU via SwiftShader. A GPU only matters for optional workers you host yourself (Blender Cycles, ComfyUI). | [lib/graph/scene/chromium.js](../control/lib/graph/scene/chromium.js) |
| **Seeing a big game** | A level over a cloud box's page limit is played on the creator's own machine (its GPU): the workshop says so before it is built. | [workshop.md](workshop.md) |
| **No provider key** | Studio, games, publications, research, apps: keyless. A key enters only when something must *paint* (image models) or when you use `mint_solid`'s prompt door. | [README](../README.md#get-started) |
| **RAM / CPU** | **No measured minimum.** Nothing in the tree states one. Do not put a number on the site until one is measured. | — |

---

## Package size and disk footprint

Measured for 3.1.1 on **2026-10-18**: the published package from registry.npmjs.org, installed with npm
10.9.4 into an empty directory with an empty npm cache, on Linux x64 (a cloud container, Node 22.22.0).
The install took 11.1 s, and the installed server answered `initialize` in 2.0 to 2.3 s over three
fresh `MOJULO_HOME`s (the server alone, after the install). One run on one machine, with a fast
network, so it bounds nothing; it is not the macOS cold start below, which ran `npx` through a local
registry and timed both together. Sizes are decimal MB, `du` on disk.

**3.2 is bigger: re-measure at its release.** A pack of the 3.2 branch on 2026-11-28 (`npm pack --dry-run
--ignore-scripts` from `control/`, so without the precompiled JSX the release adds) lists 4,578 files: a **22.3 MB**
tarball, **68.7 MB** unpacked, about twice 3.1.1's. That is an estimate from source, not a published install; the
figures below stay 3.1.1's until the published 3.2.0 is measured the same way.

The 3.0.0 measurement, **2026-09-28**: the core tarball packed from its release branch, cold-started 10
times with an empty npm cache and a fresh `MOJULO_HOME` through a local registry stand-in on macOS
arm64 (M1 Max), answered `initialize` in a median 6.6 s (p90 7.0 s, slowest 7.7 s), against 7.2 s
(p90 7.9 s, slowest 8.5 s) for the 2.2 line in the same interleaved rounds. Nearly all of that is
npm's install; the server answers about 0.06 s after npm finishes. The machine was busy throughout
(load average 11 to 33), so trust the difference more than the absolute times. Sizes here are
decimal MB; `du -h` shows disk sizes about 5% lower, in MiB. The measurement before that,
**2026-09-27**, was of the unreleased 2.2 line
3.0.0 grew from, which still carried the chatbot factory: the core tarball packed from its release
branch, cold-started 14 times with an empty npm cache through a local registry stand-in on macOS arm64
(M1 Max), answered `initialize` in a median 7.3 s (p90 9.5 s, slowest 9.7 s); the published 2.1.0 took
a median 12.7 s (p90 15.7 s) the same way. Most of that drop is the dashboard leaving for its own
package (`mojulo-ui`) and the lazy, lean dependency set (see [install-capabilities.md](install-capabilities.md)).
3.0.0 also drops the chatbot factory's document parsers (`officeparser`, about 68 MB, and `pdf2json`,
about 8 MB, on that line). `npm run smoke:tarball` re-measures a release.
Earlier releases, as tarball / unpacked / dependencies / total: 2.0.7 (measured 2026-09-21) was
30 MB / 116 MB / ~470 MB / ~590 MB, and 2.0.6 was 27.3 MB / 110 MB / ~775 MB / ~885 MB; the 2.0.7 drop was
the embedding runtime (`@huggingface/transformers`, `onnxruntime-node`, `onnxruntime-web`, plus the
~130 MB model) leaving the package's dependencies to become the opt-in **recall** install group
(`mojulo install recall`, installed under `~/.mojulo/recall/`; see
[install-capabilities.md](install-capabilities.md#growing-an-install)). A default install carries none
of it and `semantic_search` ranks lexically. Versions 2.0.3 through 2.0.5 shipped 639 MB unpacked
because 502 MB of Next.js `.nft.json` build-trace manifests rode along in the standalone bundle; they
have been excluded since 2.0.6.

| Layer | Size | Notes |
|---|---|---|
| npm tarball (what `npx` downloads) | **11.6 MB** | `mojulo-3.1.1`; no dashboard build. 3.0.0 measured 6.7 MB, the 2.2 line 6.0 MB. |
| Unpacked package | **36.0 MB** (npm's count; 42.7 MB on disk, `lib/` 40.5 MB of it) | The stdio server, the kernels, the bundled recipe book and the vendored three.js. 3.0.0 measured 21.3 MB, the 2.2 line 19 MB. |
| What npm installs, the package included | **251 MB** on disk, 130 packages | And 152 MB left in npm's cache (Linux x64). 3.0.0 measured 227 MB, 153 packages and 140 MB of cache on macOS arm64, about 79 MB of it on the wire; the 2.2 line, with the document parsers, 303 MB, 208 packages and 114 MB on the wire. Breakdown below. |
| Dashboard (`mojulo-ui`, fetched the first time it is opened) | **15.7 MB** tarball, **65.0 MB** unpacked | Its own npm package since 3.0.0; shares core's installed dependencies. 3.0.0 measured 12.7 MB and 57.0 MB; the 2.2 line, with the bot pages, 13.2 MB and 60.0 MB. |
| Recall group (`mojulo install recall`) | **~480 MB** runtime + **~130 MB** model | `@huggingface/transformers` with `onnxruntime-node` and `onnxruntime-web` under `~/.mojulo/recall/`, and `Xenova/multilingual-e5-small` (q8 ONNX) under `~/.mojulo/models/`. Gives `semantic_search` vector ranking; runs in-process. Opt-in. |
| Your data | **kilobytes per recipe** | One SQLite file under `~/.mojulo/data/`. The maintainer's own `~/.mojulo/data` measures 11 MB. |

**What the dependencies are.** The largest pieces, sized on disk from the 3.1.1 cold install above (Linux x64; native builds differ in size by platform), each with what it pulls in, all runtime deps of the kernel unless noted:

| Dependency | Size | Why it's there |
|---|---|---|
| `node-web-audio-api` | 42.3 MB | Audio synthesis (beats, SFX). Creative group, optional. |
| `sharp` + libvips | 28.7 MB | Image handling (skins, sprite sheets, the PNG bake, the forges). On Linux x64 that is libvips for the platform (18.7 MB) and sharp's WebAssembly build (9.4 MB) beside it. Creative group, optional. |
| `better-sqlite3` | 27.5 MB | The database. |
| `manifold-3d` | 23.6 MB | WASM CSG for `union: true` exports and the exact twin: 2.9 MB itself, with `esbuild-wasm` (14.1 MB) and `@gltf-transform` (6.6 MB), its own dependencies. Creative group, optional. |
| `puppeteer-core` | 27.5 MB | Drives a browser for scene bakes: 8.6 MB itself, with `chromium-bidi` (10.3 MB) and its `zod` (8.6 MB). The browser itself is **not** included (below). |
| `openscad-wasm-prebuilt` | 11.2 MB | OpenSCAD 2025.01.19 as WASM with the Manifold backend: the in-process mesher for `mint_solid kind:'scad'` and the exact twin behind `exact: true`. A fresh instance per render, about 210 MB RSS while one runs. Creative group, optional; a stored `scad` row cannot render without it. |
| `opentype.js` | 3.7 MB | Fonts for wordmarks. Creative group, optional. |

Since 3.0 two former rows are gone: `three` (38 MB; no Node code imports it, and the exported pages
load the vendored copy or the pinned CDN) and `@swc/core` (26 MB; the one shipped JSX file is
precompiled at pack time). The dashboard-only libraries are devDependencies compiled into the
dashboard bundle.

**Lean install.** `npm install --omit=optional` sheds the optional creative helpers (about 115 MB with
what they pull in, summed on disk for the packages the 3.0.0 lockfile marks optional-only, macOS arm64,
2026-09-28). The creative tools still list and run; the calls that need a missing helper fail
in-band naming it, and `sharp` (loaded on first use) fails only the raster tools, saying how to
reinstall with optional dependencies. The kernel and the CLI always run. `mojulo install creative` installs nothing; it
reports which helpers are missing. See [install-capabilities.md](install-capabilities.md).

### Downloads that happen later, on first use only

Mojulo has **no postinstall download**. These fetch lazily the first time a feature needs them,
are cached, and are skipped entirely if you already have the tool:

| What | When | Size | Skipped if |
|---|---|---|---|
| Chrome for Testing (pinned build in [chromium.js](../control/lib/graph/scene/chromium.js)) | First explicit render that needs a browser: a world `forge_motion` (or a `stitch_motion` of a World clip that has no MP4 yet), `export_game` hangar portraits, `create_game` with `auto_audit`, or the dashboard's PNG download. The tool result carries a `browser_download` notice. The download is unpacked by running the system `unzip` (Windows: `tar.exe`, then PowerShell's `Expand-Archive`). A mint's background warm and the gallery's thumbnails never download it; with no browser they skip | **~500 MB** | Chrome, Chromium, Edge, or Brave is installed at a standard path, or `MOJULO_CHROMIUM` points at one (mojulo then launches that browser headless, with its sandbox on; run as root, as in a Linux container, Chromium cannot keep its sandbox, and mojulo launches it with `--no-sandbox` and says so on stderr) |
| ffmpeg static build (pinned in [ffmpeg.js](../control/lib/motion/ffmpeg.js), from github.com/eugeneware/ffmpeg-static) | First MP4 encode or decode: `stitch_motion` (which also decodes a World clip's own MP4 to stitch it, in place of rendering its frames again), or `forge_motion` with `export: 'mp4'`. The download's SHA-256 is pinned per platform and checked before it is unpacked or run; a mismatch fails the encode | ~19–30 MB download | `ffmpeg` is on PATH or `MOJULO_FFMPEG` points at one |
| Embedding model | `mojulo install recall` (never on a default install) | ~130 MB | Already in `~/.mojulo/models/` |

> **Under the Claude plugin** (`MOJULO_DISTRIBUTION=claude-plugin`, which the plugin sets), none of
> these downloads happens on its own. A render uses an installed Chrome, Chromium, Edge or Brave or
> `MOJULO_CHROMIUM`, and without one the tool says how to install one; an MP4 encode uses an installed
> ffmpeg or `MOJULO_FFMPEG`; the model arrives only through the user-run `mojulo install recall`.
> [control/lib/mcp/plugin-profile.js](../control/lib/mcp/plugin-profile.js) lists what else the plugin
> build leaves out.

> **Where the browser and ffmpeg caches live.** `~/.mojulo/chromium` and `~/.mojulo/ffmpeg`, beside
> the baked-image caches and figure specs under `~/.mojulo/data/`. Set `MOJULO_CHROMIUM_DIR` /
> `MOJULO_FFMPEG_DIR` to move them. Before 3.0 they sat inside the installed package (the npx cache
> for an `npx` install); nothing reads or deletes those old copies now, so remove them by hand if you
> want the space back.

---

## Network posture

No external telemetry: nothing goes to the maintainer or an analytics service, and starting the
server makes no network call, except that with the opt-in recall group installed the server loads
the search model at startup and downloads it from huggingface.co (~130 MB) when it is missing from
`~/.mojulo/models`. Outbound traffic happens only on explicit actions, and the site should list
them rather than say "never":

- `npm` fetching the package and its dependencies at install and at `npx` resolution. One
  dependency's install script reaches further: on macOS, `sharp`'s checks for a system libvips by
  running `brew` when Homebrew is installed, and Homebrew may refresh its own formula cache under
  `~/Library/Caches/Homebrew` from formulae.brew.sh. mojulo's own code never runs `brew`.
- The one-time lazy downloads in the table above: Chrome for Testing from
  `storage.googleapis.com`, ffmpeg-static from `github.com`, the embedding model from
  `huggingface.co` (after `mojulo install recall`, which also runs npm).
- The dashboard package (`mojulo-ui`) from the npm registry the first time the dashboard is
  launched without it. Through mojulo's own `mojulo-ui` command (`npx -y -p mojulo mojulo-ui`)
  the download is announced first and `MOJULO_UI_NO_FETCH=1` refuses it; `npx -y mojulo-ui`
  downloads it through npx before any mojulo code runs.
- `check_for_updates`, when your agent calls it (one npm registry version lookup).
- An exported page built with `cdn: true` loads three.js from `cdn.jsdelivr.net` when opened; the
  default export is self-contained.
- A desktop export (`export_game { target: 'desktop' }`) only writes files. Your `npm install` in
  that folder fetches Electron from the npm registry and its binary from `github.com`, and
  `npm run package` fetches `@electron/packager` through npx. The app itself refuses every http(s)
  request; outside links open in your browser.
- `mint_solid` with `via: 'prompt'`: the prompt goes to the LLM provider the caller names, with
  the operator's key for it.

Under the Claude plugin the list is shorter: the server fetches no browser, ffmpeg or model on its
own (with the recall group installed and its model missing, neither a start nor a search downloads
it; the user-run `install recall` does), `cdn: true` is ignored so every exported page is
self-contained, and `mint_solid` has no `via: 'prompt'` door, so nothing goes to an LLM provider.
- Anything your agent's own provider does. That traffic is your agent's, not mojulo's.
- No Docker, Fly, GHCR, webhook or uploaded-document traffic at all: since 3.0.0 mojulo has no code
  path for them (the chatbot factory that had them is no longer part of mojulo).

**The local tool-call log.** Each tool call writes one row to the SQLite under `~/.mojulo/`: the
tool name, start time, duration, status, argument key names and byte size (never the values),
truncated error text, the MCP client's name and version, and the session id, plus one stderr line
(`[mcp] tool=… ms=…`) that the host may keep in its MCP log. Rows older than 30 days, and beyond
50,000, are pruned at startup. `get_tool_ledger` and the dashboard's `/observability` read it;
nothing sends it anywhere. `MOJULO_MCP_TELEMETRY=off` stops the row and the stderr line (the soft
tool timeout still applies).

Source of truth: fact 3 of the substrate facts in
[context.js](../control/lib/mcp/tools/context.js).

---

## A game in the browser, or as a desktop app

The browser build is the game itself: `export_game` writes a self-contained folder (`game.html`,
the levels with three.js inlined, the score, the recipes) that any static server plays, GitHub
Pages included. `target: 'desktop'` writes the same folder plus `package.json`, `main.js` and
`.gitignore`, which make it an Electron app:

| Step | Command in the folder | What it needs |
|---|---|---|
| Play | `npm install && npm start` | Node and npm. Electron is the folder's own devDependency (`ELECTRON_TARGET` in [desktop-shell.js](../control/lib/graph/game/desktop-shell.js)), about 300 MB unpacked on macOS arm64 (Electron 44.7.0, measured). mojulo never installs it. |
| Package | `npm run package` | `@electron/packager` through npx; writes an app for this machine under `dist/` (310 MB for a toy game on macOS arm64). |
| Gate | `node scripts/export-desktop.mjs --ref <game>` (from a checkout's `control/`) | `MOJULO_ELECTRON`, the folder's own install, or `electron` on the PATH. Loads the shell and the first level hidden; reports pages that failed, console errors and files the folder lacks. Advisory. |

The window serves the folder over its own `game://` scheme, so the levels' shared figure and
geometry banks load without a web server (a browser opening `game.html` from disk does not load
them). Saves stay in the app's own storage. The app is **unsigned**: signing and notarizing it
(Apple Developer ID, a Windows code-signing certificate) are yours, and until then macOS
Gatekeeper and Windows SmartScreen warn on first open. Verified: macOS arm64, Electron 44.7.

## Engine handoff: Godot, Unity, Unreal, Blender

The rule for every engine: **mojulo writes a project; you supply the engine.** No outside engine runs the game: the
browser build, on mojulo's own runtime ([runtime.md](runtime.md)), is the game (alone or as the desktop app), and a team's engine gets a handoff of it,
`export_model { ref, engine }`: a world's level, or each of a game's levels, as a project the engine opens, with every
surface a material the engine lights, the layered ground and the sea on shaders ported from the page, the sun, lamps,
sky and haze set to the page's (each engine's light units measured), the markers and seats as objects carrying their
records, the level's contract (win and fail) and a pointer to its web build and bible. A re-handoff replaces mojulo's
part and keeps the developer's own scene. Every export works with nothing installed: the result names the commands
that import and probe the project headless, and mojulo never launches the engine. The **visual gate**
(`mojulo script visual-gate --ref <level>`) renders a level's cameras on the World page and in each engine installed,
scores each shot (SSIM, CIEDE2000) and writes a contact sheet; an engine that is absent is skipped and says so. Gates
advise; they never refuse. A human looking at the result in the engine is the eyes gate, and no gate claims that passed.
CI runs Godot's legs on a pinned Godot; Unity's, Unreal's and Blender's run locally.

Auto-detection of engine binaries is written for **macOS paths only**. On Windows or Linux, set the
environment variable named in each row.

| Engine | What mojulo writes | You need | Version target | Gate env var |
|---|---|---|---|---|
| **Godot** | A Godot 4 project in `<ref>/godot-handoff/`: `mojulo/` (the GLB, `handoff.json`, the ported shaders, a post-import script and a probe) replaced on every handoff, and the developer's `project.godot` and `level.tscn` written once and kept. | Godot **4** to open it. Free, open source. | Verified against Godot 4.7.2 (CI's pinned Godot) | `MOJULO_GODOT` (default `/Applications/Godot.app/Contents/MacOS/Godot`) |
| **Unity** | A Unity 6 URP project in `<ref>/unity-handoff/`: `Assets/Mojulo/` (the GLB through glTFast, the ported shaders, a C# importer and probe run in batchmode) replaced whole, and the developer's `Assets/Scenes/Level.unity`, packages and settings kept. | **Unity 6** with URP and `com.unity.cloud.gltfast`. The editor must be **activated** (signed in). | `HANDOFF_UNITY_TARGET` in [handoff-unity.js](../control/lib/graph/scene/handoff-unity.js) | `MOJULO_UNITY` (auto-found under `/Applications/Unity/Hub/Editor/`) |
| **Unreal** | A UE5 project in `<ref>/unreal-handoff/`: `mojulo/` and `/Game/Mojulo/` (Interchange through mojulo's pipelines, a lit master material, the ported shaders, the page's tone and haze as a post-process) rebuilt by its Python importer, and the developer's `/Game/Level` kept. One thing by its ref (`what: 'asset'`, the default off a world) is the asset pack instead: its GLB, its recipe, an editor Python importer and `IMPORT-GUIDE.md`, a figure with its skeleton, clips, face morphs and IK Rig. | **Unreal Engine 5.8 or later**. Plugins: `Interchange glTF` (on by default since 5.3), `Python Editor Script Plugin` and `Toolset Registry` (the project file turns both on). Nothing compiles. For an agent in the editor, turn on Unreal MCP: the pack's `Plugins/Mojulo` gives it the level record and the importer as tools. On an Unreal before 5.8, take `ToolsetRegistry` out of the project file. A handoff with `land: 'field'` also turns on `Landscape Patch`, and its land step runs in the full editor (offscreen), not as a commandlet. Unreal's own way is four words on `export_model`: `land: 'field'` (its Landscape and PCG grass), `look: 'engine'` (its sun, sky and tone), `copies: 'list'` (plants and stones instanced) and `stones: 'scatter'` (the scree left to its PCG, with a field). The pack's scripts run in 5.8 and 5.9. Packaging the project for the web (5.9's experimental Wasm platform) is the developer's, and on a Mac it needs an Unreal built from source and emscripten. | `HANDOFF_UNREAL_TARGET` in [handoff-unreal.js](../control/lib/graph/scene/handoff-unreal.js); the asset pack's `UNREAL_EDITOR_TARGET` in [unreal-project.js](../control/lib/graph/scene/unreal-project.js) | `MOJULO_UNREAL` (auto-found under `/Users/Shared/Epic Games/`); `MOJULO_UNREAL_TIMEOUT_MS` watchdog, default 15 min; `MOJULO_SOURCE_IK_RIG` names a mannequin rig |
| **Blender** (handoff, art pass, worker) | The handoff in `<ref>/blender-handoff/`: `mojulo/` replaced whole, its importer building `level.blend` in mojulo's own collections and keeping the artist's. Beside it, the art-pass pack (GLB + `pack.json` + two Python scripts + `ARTPASS-GUIDE.md`, the one `forge_motion`'s film builds on), and the GI-bake and render workers that bind results back as vertex colours. No add-on, no socket. | **Blender 4.x or newer**; 5.2 LTS verified. | `BLENDER_TARGET` in [blender-project.js](../control/lib/graph/scene/blender-project.js) | `MOJULO_BLENDER` (default `/Applications/Blender.app/Contents/MacOS/Blender`) |

What the engines themselves cost in disk and licensing is theirs, not mojulo's: Unreal and Unity
are multi-gigabyte installs with their own accounts and license terms; Godot and Blender are free
and open source. The site should say that plainly instead of implying the engines come along.

**Honesty rule for copy** (from `get_substrate`): ladder it as "plays in the browser or as a
desktop app; a team's engine gets its levels and assets to wire." Never "the same game in every engine." Every
handoff names what stayed the web's (its `stays`: the rules and HUD among them).

### Everything else that exports without an engine

- **`.glb`** (glTF, unlit vertex colours, animation clips) for Blender, three.js, Quick Look.
- **OpenUSD** (`usda` / `usdz`). The verify gate uses `usdcat`, which ships with macOS, and Blender
  as the reader; both optional.
- **STL / 3MF** for printing: mm, z-up, slicer-ready. Say "print-ready STL at true scale" for the
  literal object kinds; figures, worlds and views print as maquettes fit to a target size. Do not
  say "guaranteed watertight": it is honest triangle soup with a closure audit, and slicer repair is
  standard practice.
- **`.scad`** — the odd one out: a **program**, not a mesh. A `scad` recipe returns its own source
  verbatim; a workbench recipe is transpiled term by term into OpenSCAD solids and booleans, and a
  term with no OpenSCAD equivalent arrives as a frozen `polyhedron()` named in the coverage ledger.
  Needs no dependency, since it is text; the OpenSCAD binary, when installed, re-renders it as an
  advisory gate (`scripts/scad-gate.mjs`). Sharp edges do not need this exit: `exact: true` on a
  field or a cut composes it with Manifold inside the recipe, and `mint_solid kind:'scad'` meshes
  an OpenSCAD program in-process. Say "an OpenSCAD program is a recipe" and "exact booleans in the
  recipe", never "mojulo replaces OpenSCAD"; and the round trip runs both ways, since
  `bind_mesh_render` takes an STL or 3MF made outside.

### The print gate: slicers

Optional, same posture as the engines. `scripts/slice-print.mjs` runs a local slicer headless over
the exported 3MF and stamps `mojulo-print-gate.json` beside it.

| Slicer | Status | Found at | Env |
|---|---|---|---|
| PrusaSlicer 2.6+ / SuperSlicer | Verified (2.9.6, macOS) | PATH or `/Applications/PrusaSlicer.app` | `MOJULO_SLICER` |
| Bambu Studio | Verified (02.08.02, macOS); needs its own JSON profiles passed by role | `/Applications/BambuStudio.app` | `MOJULO_SLICER`, `MOJULO_SLICER_PROFILE` |
| OrcaSlicer | Detected, **not** run; its stamp says so | `/Applications/OrcaSlicer.app` | `MOJULO_SLICER` |

Details: [local-slicer-worker.md](local-slicer-worker.md).

### The sharp-edge gate: OpenSCAD

Optional, same posture. `scripts/scad-gate.mjs` renders the exported `.scad` headless and stamps
`mojulo-scad-gate.json` beside it: did it render, and does the solid OpenSCAD computed match the
size (and volume, when one was declared) that mojulo said it would.

| Tool | Status | Found at | Env |
|---|---|---|---|
| OpenSCAD | Verified (snapshot **2026.09.10**, macOS) | PATH or `/Applications/OpenSCAD.app` | `MOJULO_OPENSCAD`, `MOJULO_OPENSCAD_TIMEOUT_MS` |

Install note: the stable `openscad` Homebrew cask has been **disabled since 2026-09-01** for failing
the macOS Gatekeeper check — use `brew install --cask openscad@snapshot`.

Two things this gate deliberately does. It never compares triangle counts (OpenSCAD tessellates
exact solids by `$fn` while mojulo marched a grid, so agreement would be coincidence), and it
expects a sub-cell size disagreement on a field part: mojulo declares its marched MESH and OpenSCAD
renders the IDEAL solid, so a 40 mm disc declares 79.9 mm and renders 80.

Details: [local-openscad-worker.md](local-openscad-worker.md).

---

## Optional local workers (operator-hosted, never dependencies)

Each is a separate install you run yourself. Mojulo never starts, probes, or depends on them; your
agent is the bridge. Absence degrades one loop and breaks nothing.

| Worker | What it adds | Size | Requirements | Doc |
|---|---|---|---|---|
| Blender (bake / render) | Path-traced global illumination baked into vertex colours; premium stills; the USD/GLB verify gate | Blender's own install | Blender 4.x+; GPU helps Cycles but is not required | [local-blender-worker.md](local-blender-worker.md) |
| ComfyUI + Qwen-Image-Edit | Paints the directed-image scaffolds when your agent has no image capability | **~31 GB** (fp8); `--gguf` adds a ~17 GB quant for lower RAM; `--sdxl` ~15 GB; `--anime` ~6.8 GB | Python venv, loopback port 8188 (ComfyUI has no auth: keep it on 127.0.0.1). Documented performance is on an M1-class machine with 64 GB. Apple Silicon needs the GGUF quant. | [local-image-worker.md](local-image-worker.md) |
| Kokoro TTS | Spoken narration when your agent cannot speak | ~92 MB weights plus a few MB of npm deps | Node; runs on onnxruntime | [local-voice-worker.md](local-voice-worker.md) |
| Mesh sculptors (TripoSR, Hunyuan3D, or cloud APIs) | High-frequency surface detail over mojulo's greybox | TripoSR: ~1.4 GB on the maintainer's machine; Hunyuan3D needs a GPU | Python 3.11 + torch; cloud keys live in your worker script, never in mojulo | [local-mesh-worker.md](local-mesh-worker.md) |

---

## The chatbot factory

The chatbot factory is no longer part of mojulo as of 3.0 and is moving to its own project. Earlier
2.x versions that include it are unmaintained and have known security issues
([SECURITY.md](../SECURITY.md#known-issues-in-2x)).

---

## Handing an export out of a box

When mojulo runs inside the agent's own machine (Claude Code on the web, a Codex cloud task, Grok
chat's sandbox, Meta Muse's VM) the outcome folder is on a disk the operator never sees and the dashboard URL is
loopback. Every written export (`export_model`, `export_game`, `cook`) returns a `handoff` naming the
host's door and `fits` against its byte limit; `export_model({ format: 'bundle' })` is the one-zip
handoff. The door table is data, one profile per host under
[control/lib/mcp/hosts/](../control/lib/mcp/hosts/), and each carries a `verified` level that is the
source of truth for what follows:

- **field** — seen in a run. `claude-code` is at this level since 2026-09-22: a local Claude Code
  session with the Artifact tool (the same door the web box has) published the exported world page
  and the bundle's courier page, and the operator confirmed the world renders and the courier's
  Save delivers the zip. The same session observed three limits now recorded on the profile: the
  artifact host refuses `.glb` and any archive as a supporting file (`supportingFileExtensions`),
  a page cannot start a download itself (`pageInitiatedDownloads`), and the host renders a
  result's `structuredContent` in place of its text block. The `downloads` allowlist
  (`downloadExtensions`) is from the platform's own runtime type definitions. The 2026-09-21 runs
  (a Claude cloud sandbox handing back a glTF, Grok chat's sandbox exporting a city) established
  that the boxes exist and install cleanly, not their door limits. `muse` is at this level from
  Muse's own runs (since 2026-09-23, minting and exporting through `npx mojulo call`) and what Muse
  measured on its VM on 2026-09-28: `~/workspace/your_files/` lands in the operator's Library, the
  page tool is Artifacts (saved pages open in the Library's Artifacts tab, publishing makes a public
  link), one VM persists behind every client, and Chromium is at `/opt/meta-chromium/chrome` with no
  sandbox as root. Muse has no documented byte cap for the Library or a page, so both limits are
  null. A 30 MiB probe Muse wrote to `your_files/` reached the operator's Mac through the Library
  byte-complete the same day: a floor, not a ceiling. The same day's probes showed the Library lists
  `.html` only: none of glb, stl, 3mf, usda, usdz, scad, zip, wav, mid or json surfaced, nor a `.bin`
  renamed `.zip` (an extension filter). The bundle's courier page, downloaded from the Library and
  opened, saved its zip (operator-confirmed); that page is now the export's folder page, recorded on
  the profile as `downloadExtensions: ["html"]`. Opened inside the Library's own viewer, the page's
  Saves do nothing; downloaded and opened on the Mac, Save-all delivered a zip byte-identical to the
  export (2026-09-28), so the page carries a static "download this page first" notice. The same day
  Muse installed the branch tarball on its VM in a separate `MOJULO_HOME` and ran it with
  `MOJULO_HOST=muse`: `orient` listed the profile, `get_adapter` returned the muse card, and the html,
  `cdn: true` and bundle exports returned exactly the save-to-Artifacts and copy-the-folder-page notes
  above; the default `world.html` rendered from `file://` in the VM's Chromium. Whether a saved Artifacts page may offer a download
  is untested.
- **docs** — read from the host's own documentation (2026-09-22): Claude Code on the web (one
  self-contained page ≤ 16 MiB through the Artifact tool, a download allowlist that carries `zip`
  and not `glb`), a Codex cloud task (the PR is the only door), Claude Desktop and Grok Build on
  the operator's machine.
- **inferred** — a reasonable reading with no document behind it: Grok chat's sandbox (file cards,
  25 MB), Hermes.

Flip a profile's `verified` when a run establishes a door, and record the run here. The site must
not claim a door at a level its profile does not carry.

## Platform notes

- **macOS** is where everything above was built and verified, on Apple Silicon. All engine and
  worker auto-detect paths are macOS application-bundle paths.
- **Windows**: the installer handles `.cmd` shims and writes an absolute `npx` path for hosts that
  cannot see it; Chrome and Edge are detected under Program Files. `better-sqlite3`, `sharp`, and
  `onnxruntime-node` ship prebuilt binaries for Windows x64. Engine gates need the env vars set by
  hand and are **not verified** on Windows. Verified on a native Windows machine on 2026-09-11:
  `npx mojulo init` completed under Claude Code and a first render landed. Codex on Windows, the
  engine gates and the export legs are still unverified there.
- **Linux**: the test suite runs on Ubuntu in CI, and a cold install of the 2.0.1 tarball was
  checked on 2026-09-10 in `node:22` containers on x64 and arm64 (install exits clean, the
  `better-sqlite3` prebuilt loads, `mojulo tools` lists). On 2026-09-21 the published 2.0.6
  tarball was driven end to end from an ephemeral Linux x64 sandbox on Node 24.15 by a chat agent
  with no MCP binding and no browser: cold install from registry.npmjs.org with `--omit=optional`
  (then `sharp` added by hand — the 2.0.6 CLI would not start without it; 2.0.7 carries the fix),
  `compose_world` for a city, `export_model` to GLB. The same day a Claude cloud sandbox with an
  egress allowlist installed 2.0.6 only after skipping `onnxruntime-node`'s postinstall (it fetches
  from nuget) and drove `mint_solid` to a true-scale phone exported as glTF; 2.0.7 removes that
  runtime from the default install and lets `init` run without a terminal. Re-minting that
  recipe on macOS gives byte-identical geometry, index, colour and UV buffers; the one embedded
  texture PNG is pixel-identical but its deflate stream differs (see the determinism caveat
  under [Where it goes](../README.md#take-it-with-you)). On 2026-10-17, from a source checkout on Linux x64
  (a cloud container, Node 22.22.0, run as root), Claude Code drove mojulo as its stdio MCP server
  through whole sessions: a floor plan read from a picture into `mint_building`, rooms through
  `design_interior`, World renders through `forge_motion` and a `stitch_motion` of them (the
  sessions behind the README demo, [docs/images/src/decor-demo](images/src/decor-demo/)). The first
  World render downloaded Chrome for Testing, which ran headless without its sandbox (root) and baked
  through SwiftShader. On 2026-10-18 the published 3.1.1 installed clean there from an empty npm cache
  and answered `initialize` (the measurement under [Package size](#package-size-and-disk-footprint)).
  Still unverified on Linux: the dashboard, the embedder and the engine gates.
  Chrome and Chromium are detected at the usual `/usr/bin` and snap paths; the app-runtime
  daemon has a systemd user-unit recipe in [app-runtime.md](archive/app-runtime.md). Same env-var story
  for engines; not verified.
- **Native modules**: `better-sqlite3` uses a prebuilt binary when one exists for your OS, CPU, and
  Node version and otherwise compiles with `node-gyp`, which needs a C++ toolchain. If an install
  fails on an unusual platform, that is the first place to look.
- **Node version pinning**: the floor is 22.14 because better-sqlite3's prebuilt binaries
  declare Node-API 10, which Node 22 has from 22.14: on 22.12 and 22.13 the first database
  open crashes the process (exit 139) with no message. There is no upper pin. Node 24 is recorded as verified for the CLI and the kernel
  (24.15 on Linux x64, the 2026-09-21 sandbox run above; the dev suite runs on 24.8 on macOS), and
  Node 22.22 for the whole stdio server under a host on Linux x64 (the 2026-10-17 runs above).

---

## Uninstall footprint

Unwire mojulo from the MCP host config, remove the npm package, delete `~/.mojulo/` (or
`$MOJULO_HOME`), and remove any bot containers, images, or Fly apps you created with a 2.x install. Also delete the
browser and ffmpeg caches if they were fetched (see the note under
[Downloads that happen later](#downloads-that-happen-later-on-first-use-only)). Engines and workers
you installed yourself are yours to remove.

---

## What the site must not claim

- A RAM or CPU minimum. None has been measured.
- "Works on Windows and Linux" without the qualifier that engine gates are verified on macOS only.
- That Unity, Unreal, Godot or Blender are included, downloaded, or configured by mojulo.
- That a game plays in an engine, or "the same game in every engine." The browser build is the game; an engine gets its
  levels and assets, for a developer to wire.
- That an engine's level looks the same as the page. The visual gate measures how close each shot is; how it looks is
  the eyes gate's.
- A signed, notarized or store-ready desktop app. The desktop export is unsigned; signing is the
  operator's.
- "Watertight" or "manifold" STL. Say "print-ready at true scale" for literal objects.
- "Zero network" or "no telemetry" alone. Say "no external telemetry", describe the local
  tool-call log, and list the explicit outbound actions above.
- Any enumerable count (tools, kinds, locales, packs). Point at the list that defines it.
- The old size figures ("a few hundred MB", "~340 MB kernel"). Use the measured table above and
  re-measure at each release.

---

## Discrepancies found while writing this (2026-09-09)

Recorded so nobody rediscovers them. None are fixed by this page.

1. **A fresh `npm install mojulo@1.5.0` failed twice today** with registry 404s on
   `@aws-sdk/credential-provider-login@3.972.78` and `@aws-sdk/core@3.978.0` tarballs, reached
   through the caret range on `@aws-sdk/client-bedrock-runtime`. The AWS SDK publishes many
   packages per release and its metadata can lead its tarballs by hours, so this is most likely
   transient. The durable point: an npm package ships no lockfile, so every fresh install floats to
   whatever the AWS SDK published that day. Pinning exact, or moving that dependency behind the
   chatbot pack, would remove the exposure. **Resolved in 2.0.1:** the Bedrock provider and
   `@aws-sdk/client-bedrock-runtime` were removed from the package; there is no AWS SDK in the
   tree.
2. **The install-capabilities size figures are understated.** Measured install is ~850 MB before
   models, not "a few hundred MB"; the "~340 MB kernel" predates `onnxruntime-node` shipping three
   platforms' binaries in one package. Both the README and `install-capabilities.md` now point at
   the measured table above.
3. **Browser and ffmpeg caches land outside `$MOJULO_HOME`** (see the note above), which
   contradicts substrate fact 9's "delete `$MOJULO_HOME`, that is the whole footprint."
   **Resolved in 3.0.0:** both caches, the baked stills and the figure specs moved under
   `$MOJULO_HOME`; only copies fetched by an older version stay behind in its package directory.
4. **Substrate fact 7** lists exports as "zip, HTML, glb, stl, WAV, MIDI, a Godot project" and
   omits 3MF, USD, and the Unity, Unreal, and Blender packs. **Resolved:** it now names 3MF, USD and an engine's
   project.
5. **The embedding model** was described as ~113 MB in the README; it is ~130 MB on disk including
   the tokenizer. The README now says ~130 MB.

## Discrepancies found while measuring 3.1.1 (2026-10-18)

1. **The package nearly doubled from 3.0.0 to 3.1.1**: the tarball from 6.7 to 11.6 MB, unpacked from
   21.3 to 36.0 MB. Most of it is `lib/` (40.5 MB on disk). Not yet traced to its parts; trace it before
   the next release says the package is small.
2. **`manifold-3d` brings 20.7 MB of its own dependencies**: `esbuild-wasm` (14.1 MB) and
   `@gltf-transform` (6.6 MB), against 2.9 MB for itself. They are optional with it
   (`--omit=optional` sheds them), but a default install carries them.
3. **`sharp` installs its WebAssembly build (9.4 MB) beside the native one** on Linux x64.
