# E09 · Installed candidate and adapters

Mojulo 4.0.0-rc.3 is a local evaluation kit. The [install guide](../../packages/recovery-candidate/README.md) covers the offline Linux x64 glibc install, registry option, local connection and private recovery. Keep the three Mojulo packages together. The checkout and marketplace manifests retain their existing versions.

## What a recipient can do

The installed dashboard, shell and local MCP process can open the same named world through a shared MOJULO_HOME. In the installed check, Studio creates the harbour. The CLI adds a garden without spending a turn. An agent teaches Iva the signal. Studio walks her to the Tower. All three interfaces reopen the same state. An outdated tick or author revision cannot authorize another change. A clock preview preserves the original save.

The installed runtime reports 20 templates, 23 action names and 15 world operations. The [adapter check](../../packages/recovery-candidate/adapters.test.mjs) compares discovery with the installed schemas and exercises a smaller set of operations. It starts the server from the command printed by `node connect.mjs studio` without registering or changing a user's clients.

| Local input | Adapter | Listed tools | How the world is reached |
| --- | --- | ---: | --- |
| Unknown MCP client | generic | 27 | pack_game |
| chatgpt | chatgpt | 27 | pack_game |
| codex-cli | codex | 27 | pack_game |
| grok-build | grok-build | 27 | pack_game |
| hermes | hermes | 27 | pack_game |
| claude-code | claude-code | 103 | prime_world |
| claude-code with plugin restrictions | claude-code | 91 | prime_world |
| Same restrictions with grouping forced | claude-code | 25 | pack_game |

Counts refer to entries returned by tools/list. A grouped entry dispatches multiple tools. The number of entries alone cannot establish what is callable. The check calls forward_context, retrieves the adapter, lists the world, replays a saved route and protects a reserve. It also checks a plugin exclusion, takes one explicitly requested step and refuses the stale request. The shell reopens the world with four steps left.

The shell check reads all seven adapter cards. Muse uses a shell. Grok Build uses the host ID `grok` and the adapter ID `grok-build`. Shell profiles `desktop` and `grok-chat` have no dedicated adapter and fall back to generic. Explicit adapter selection takes precedence. The evaluation kit supplies manual connection instructions to keep the local candidate separate from registry installations.

## Recovery and rendering

The [recovery checks](../../packages/recovery-candidate/recovery-tests.py) cover 21 cases including a world-only home, database-only legacy restores, corrupt and incomplete archives, preserving displaced progress and continuing Prime after removing the source home. Private backups contain sensitive local state. The public HTML round trip proves continuation independently of private recovery.

E08 missed a consumer outside the runtime package. The Studio server preloads the renderer dependency guard with NODE_OPTIONS while generating browser modules. Without that file world actions worked but the viewport returned HTTP 503. The runtime now retains 51 reviewed research inputs. The [installed check](../../packages/recovery-candidate/world.test.mjs) fetches both renderer entry points over HTTP. The [package check](../../packages/world-runtime/preservation.test.mjs) also runs the browser builder with the preload.

On Linux x64 with Node 24 both installation paths ran. In Chromium with hardware acceleration disabled, Ember Pass rendered, one lesson advanced the turn, the route shortened from five steps to four, and the downloaded HTML returned to a new CLI save with the same state. The installed agent also rechecked an E07 route against an E08 HTML save.

## Reproduce

Use a fresh source archive outside the checkout. The build stages its own copies and requires npm access for dependencies. The second command can be run independently against an existing unpacked kit before installation.

```sh
bash packages/recovery-candidate/build.sh ../candidate
bash packages/recovery-candidate/verify.sh ../candidate/kit
```

The verifier copies the kit to a temporary path, verifies its checksums, installs offline, then runs the dashboard, adapter and recovery checks in disposable homes. It checks the media again before removing the test install. The checksums establish file agreement. They cannot authenticate an unknown sender.

## Handoff to 1228f

These are local process tests using supplied client names and the installed distribution settings. No external AI client, plugin listing, macOS or Windows installation, hardware GPU or human usability review was verified. The dashboard build reported a middleware deprecation warning and a top-level await warning in the sketch figure renderer. The Chromium check covered Prime World. Exercise the sketch viewer separately before promising browser coverage there.

For the [release pass](../../docs/4.0/1228f.md), verify the package each actual plugin starts and repeat a creation and follow-up edit from that entry point. Keep the registry and marketplace versions separate until those releases are ready.
