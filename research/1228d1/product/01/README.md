# Product Designer 01 · The Same Object

Can five specialists keep working on one product as a part changes? Each concept has one record with a design intention and named parts. Revision B replaces one module and preserves its identifier. Each calculation names its inputs. If every input is unchanged the prior value carries forward. A missing measurement stays open.

## Try it

From the repository root, run these commands with Node.

```sh
node research/1228d1/product/01/check.mjs
node research/1228d1/product/01/build.mjs The-Same-Object.html
```

Open the resulting file offline. Choose a product, orbit it, pull the assembly apart and select a review. A and B show the recorded decisions. Adjust a dimension to run a local calculation. Export record includes the trial data, the selected product and the live calculation inputs. Append `#plate` to the file URL for a three-product overview.

Start with the B camera and reduce its width from 50 to 46 mm. Clearance for straight withdrawal becomes +2 mm. The camera still draws 18 W against a proposed 15 W allocation. Changing the focal length alone changes two projection estimates.

## What changed

| Concept | Width of replacement | Space per side inside | Total margin for straight withdrawal, A → B | Other consequences |
| --- | ---: | ---: | ---: | --- |
| D4 Pro | 50 mm | 1 mm | +6 → −2 mm | Power reserve +3 → −3 W. Ideal horizontal view 114.53° → 102.43°. |
| Folder-12 | 360 mm | 5 mm | +16 → −4 mm | Stack top drops 25.1 mm. Peak mesh extension rises from 22.7% to 26.4%, exceeding the selected 24% limit. |
| Groundskeeper 13 | 810 mm | 5 mm | +20 → −10 mm | Required front space rises from 126 to 134 mm. Tine reach exceeds pivot height by 8 mm. Blade gap holds at 3 mm. |

The replacements were deliberately sized between each opening and its internal width. Widths are nominal. A positive margin leaves the complete service path, tolerances, tool and connector access unresolved.

## Evidence and limits

- D4 combines the envelope in D4-Integration, Grove II ideal optics and arm locations, and the B2 kit. The viewer uses the archived B2 enclosure meshes rounded to 0.01 mm and board layout with a concept exterior and camera. The sampled lid path applies to the archived core only. The camera bay and power allowance are proposed. Flight endurance, total mass and J11 current margin remain open.
- Folder-12 uses 20 archived packet samples. Each 5-packet group gives added depth and peak mesh extension at one gap. Changing the gap selects an archived group. The 24% screening threshold is illustrative. Textile safety and actual behaviour after fitting a new cassette remain unknown.
- Groundskeeper 13 uses the original changeover envelope and checks it against the current head. Carrier width, gate, loads and finish are fixtures. The study does not test traction or leaf movement.
- All three replacements are hypothetical. Drawings have independent scales. They illustrate design intent. The numerical checks read the same records as the pictures. No physical measurements were inferred from the images.

## Experiment

Five independent sessions of the same model received separate industrial design, mechanical, electrical, service and simulation commissions. Each saw three questions per product, the common records and its own instructions. After the first submissions were frozen, the same reviewers saw the revised records and their original answers without feedback. The scope was nine fields per session per round. Reasoning cost was unmetered.

Across 45 checks, 19 required revision, 16 carried forward and 10 lacked evidence. All 45 original values, 45 revised values and 45 classifications agreed with the rules within 0.001 in the stated units or matched null exactly. The scope was assigned. This tests selective revision on known questions. It leaves open which questions reviewers would invent independently, how much reasoning they save and whether their aesthetic proposals are effective.

[Protocol](protocol.json), [questions](questions.json), [original brief](guide.md), [revision brief](revision.md), [initial answers](baseline), [updated answers](revision) and [rules](model.mjs) are retained. The three manifests detect changes to the recorded inputs and submissions. The Science Studio adapter in [study.mjs](study.mjs) replays the three pairs. The checks compare custom edits with full recomputation and independently revisit board dimensions, compression records and the original changeover code.
