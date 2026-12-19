# 02J · Detail in form and realism in light

Starting point c47e213 on 1219-challenger-webgpu. Open North-Reach-Axes.html in a WebGPU browser. The Tray camera starts held at tick 300. Each column sets style, form and light for one role. Reset returns to Challenger with fine form and full light. Ensemble restores the 02I styles at fine form and full light. Mix crosses coarse form and full light on the machinery and vista with fine form and simpler light on cast and room. Hide collapses the panel. World exposes the original walk controls. Walk test and physical presets explicitly start new trials.

North-Reach-Form-Light.html shows recorded WebGPU output without requiring WebGPU. Compare horizontally for form and vertically for light. The other three roles stay on Challenger, fine and full throughout each comparison.

## One world, three choices per role

02I owns role classification and the existing depiction resolver. The 02J recipe opts in with participantWorld.roleDepiction.axes set to true. The same field accepts a map of starting choices, shown below. Omitted axes default to fine and full. The optional initial style map still uses the 02I names.

```json
{
  "axes": {
    "cast":  {"form": "fine",   "light": "key"},
    "props": {"form": "coarse", "light": "full"},
    "room":  {"form": "fine",   "light": "diffuse"},
    "vista": {"form": "coarse", "light": "full"}
  }
}
```

The coprocessor supplies one world observation. The viewer chooses geometry before drawing, evaluates the selected light contributions, then applies the role treatment and shared capture. Geometry affects shadow casting, reflection and the normals presented to the light calculation. Independence means that changing form leaves the selected light model and style alone. It does not guarantee disjoint changed pixels. The same applies to changing light on a surface seen in a reflection.

## Form

The viewer derives a second set of vertices and indices at load time, retaining the original ranges for exact restoration. It writes only the changed mesh ranges into the draw buffers, updates their index counts and refreshes the sun and lamp shadow maps. Main, mirror and depth draws use the same underlying buffers. No body, collision proxy, gate clearance, fluid grid, material preset or foot contact is replaced.

| Role | Fine | Coarse | What changes |
| --- | ---: | ---: | --- |
| Cast | 6,672 | 1,700 | Worker mesh clusters at 7.5 cm. Each body goes from 3,312 to 826 triangles. The proxy mesh stays intact. |
| Props | 4,772 | 3,656 | Iron rings cluster in their radial plane. The gate, lamp and divider geometry stays intact. |
| Room | 14,428 | 8,300 | Omit disconnected trim smaller than 46 cm on every axis. Water drops from 2,914 to 192 triangles using original grid samples including all four corners. |
| Vista | 512 | 48 | Angular segments per turn on one periodic shoreline profile in the sky pass. |

Mesh totals count submitted candidates including both instances and their proxies before visibility tests. Vista measures the angular resolution of a procedural silhouette. North Reach had only sky in that role, so 02J adds the same distant shore at both levels. It has no parallax or collision. Coarse geometry is a visual approximation. Small details can disappear and water between sampled points can diverge visibly from the simulated surface. These are scene-specific reductions.

## Light

| Level | Lit meshes | Vista |
| --- | --- | --- |
| Key | Ambient fill, shadowed sun on the geometric normal and emission | Sky and a flat ridge |
| Diffuse | Existing diffuse response including ambient occlusion, local lights, bounce where available and emission | Add distance mist to the ridge |
| Full | Existing material response including highlights, textile response and eligible reflections | Add directional scattering |

These are discrete choices about which contributions to retain. They provide a way to study realism without a calibrated photometric scale. Style still has its own interpretation of light. The comparison keeps it fixed on continuous Challenger. The shader selects among computed contributions, so a simpler capture does not guarantee a faster frame. The original room lighting grid also remains shared. Read window.__stats.axes for form, capture and geometry counts, and window.__stats.depiction for style.

## Evidence

At tick 300, compare two form levels and two light levels per role, holding the camera, Challenger style and other roles fixed. Count pixels where at least one 8-bit RGB channel differs by more than eight, out of 235,520 pixels at 640 × 368. Each row tests four edges of the same two-by-two comparison.

| Role | Form at full | Form at key | Light at fine | Light at coarse |
| --- | ---: | ---: | ---: | ---: |
| Cast | 351 | 280 | 583 | 565 |
| Props | 476 | 240 | 27,339 | 27,277 |
| Room | 16,506 | 10,205 | 128,614 | 128,333 |
| Vista | 851 | 859 | 6,182 | 6,182 |

Every switch had a visible effect. The room comparison makes the distinction easiest to see. Fine form retains ripples even under key and fill. Full light still reflects railings on the coarse surface. Diffuse was also checked independently for each role at fine detail at 480 × 276. Each produced a different frame with unchanged geometry counts. Reset restored the 640 × 368 baseline PNG exactly.

The serialized asset payload is byte-identical to 02I. A mixed run changed controls at ticks 300, 301 and 302 and finished with all four roles coarse at tick 360. An explicit replay used Ensemble at full detail. Every published world observation in both runs matched the 02F reference hashes. These include water depths and fluxes, divider panels, participants, gate, contacts and marks. At tick 300 the report recorded 580.47 L downstream. This checks the scripted route on software WebGPU in offline Chromium. It does not establish cross-device pixel identity, private solver equality or performance on hardware.

## Reproduce from control

```sh
export MOJULO_HOME="$(mktemp -d)" MOJULO_SEMANTIC_INDEX_DISABLED=1
export SQLITE_PATH="$MOJULO_HOME/data/engine.db"
export MOJULO_OUTCOMES_DIR="$MOJULO_HOME/outcomes"
mkdir -p "$MOJULO_HOME/recipes" "$MOJULO_HOME/data"
node scripts/north-reach-axes.mjs "$MOJULO_HOME/recipes/axes02.json"
node scripts/recipes.mjs --in "$MOJULO_HOME/recipes"
node scripts/mcp-stdio.mjs call export_model --json '{"ref":"axes02","format":"webgpu","write":true}'
node scripts/check-independent.mjs "$MOJULO_OUTCOMES_DIR/axes02/world.webgpu.html"
```

The archive includes the Playwright harness, hash reference, comparison builder, original frames, role controls, recorded geometry counts and test output. The final UI-only change moved the status line below Hide. The 640 and 480 captures hide controls. The larger capture includes the final layout.
