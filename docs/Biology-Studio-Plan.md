# Biology Studio for Mojulo 4.0

17 December 2026 · Product plan and Phase 5 integration

## Release outcome

A teacher describes a class, a question and available time in chat. Mojulo proposes a connected investigation with a preview of what is measured, what is illustrated and where the model stops. The teacher edits it visually and takes away a standalone student activity, a teacher guide, an editable recipe and a printable alternative. The student can predict, explore, record evidence across scales and save an explanation without an account or internet connection.

The release test is a new lesson written by someone outside the engine team. They should be able to change the question, replace a stop, republish and recover the same model readings from the recipe without touching code. Review the biology with a subject educator before calling an activity classroom validated.

## Flagship investigation

**Where does the oxygen in a breath go, and what limits its delivery?**

Begin with the branching airway and a cutaway of an air sac. Identify the air space, barrier and blood. Compare two settings in a simplified diffusion model. Follow oxygen transport through a vessel, change subject to a tissue cell, then identify the mitochondrion and explain where oxygen is used. Mark the switch between models each time. No continuous molecule tracking is implied.

The learner hands in a comparison of two readings, an explanation connecting at least two scales and one limit of the model. A useful challenge is whether more exchange surface always guarantees more oxygen reaches tissue. Distinguish what the diffusion model can show from the additional roles of circulation and tissue demand.

## Build sequence

| Milestone | Shared deliverable | Evidence required to advance |
|---|---|---|
| 1. Compose and export | A library of studies, explicit teaching links, duration allocation, editable routes, portable student pages and one notebook | Three supplied questions plus a fourth browser-authored combination export offline. The current slice covers this workflow with ten studies. |
| 2. Model exchange | One reusable boundary between two compartments. A signed total rate responds to area, barrier thickness and oxygen partial pressure difference at fixed solubility and diffusivity. Flux per unit area is reported separately. A separate RBrush airway and capillary cutaway shows its physical context. | Zero gradient gives zero flux. Reversing the gradient reverses the sign. Doubling area or thickness gives the expected ratio. Label units, held conditions and reservoir assumptions. Do not equate flux with blood oxygen saturation. |
| 3. Connect transport and metabolism | Distinguish dissolved and carried oxygen, tissue uptake and a qualitative energy diagram. Share a quantity across models only with compatible units, scale, time and stated assumptions. | One oxygen accounting test closes over a fixed time step. A student can identify which cell uses oxygen. No invented ATP yield or clinical prediction. |
| 4. Reuse on a second topic | Bring DNA, cell membranes, plant exchange and organ cross-sections onto the shared inspection, comparison and evidence controls. Add named anatomical landmarks, traceable model metadata and optional visual references. | Build a leaf gas-exchange investigation with the same boundary model and a DNA comparison using the same notebook. Check that a geometric analogy cannot be reported as molecular evidence. |
| 5. Publish through Mojulo | Expose preview and build through the existing exhibit, experiment and lesson systems in CLI and MCP. Generate teacher timing, answer guidance, references, learner handout and accessible static fallbacks. | Replay a recipe in a clean workspace. Check teacher material stays out of student HTML. Review sampled lessons offline on desktop and tablet, with keyboard navigation, reduced motion and graphics unavailable. |

All five milestones have working implementations. Independent classroom review and physical tablet testing remain open. The airway, microvascular network and cutaway are illustrative. The transfer rate is calculated in the flat barrier study. The budget uses the same opening rate and settings. It updates blood pressure for oxygen as the two stores change. The later scenes show the selected result alongside qualitative animations.

## Authoring rules

- Every study declares its scale, renderer, activity, limitations and evidence type. Every transition explains the relationship. A change of specimen is distinct from a change of magnification.
- Distinguish a measured geometry, a simulated quantity, a descriptive animation and a student's inference. Record the model setting and units with a number. Future cross-model handoffs must declare a conversion or remain explicitly conceptual.
- Use RBrush for local tissue detail, geometry for shape, and a named model for quantitative behavior. Optional imagery can set composition or lighting. Keep measurements and anatomical labels tied to reviewed geometry.
- Require educators to review the question, supported comparison and source material. A valid route checks connectivity and timing. It cannot establish that a free-text question is answerable.
- Credit the supplied studies to Astra. Mojulo’s creator initiated the research and approved its overall direction. Leave authorship of new classroom compositions with their authors.

## First release candidate to try

Open Biology-Studio.html locally in a current browser with WebGL 2 and gzip decompression. Choose a preset or use **Design lesson**. Remove the last study to explore alternate connections, or start over. Enter a question and 10–120 minutes. Save the JSON recipe for rebuilding or save the student HTML directly. The export contains only the selected scenes. The student should save the notebook before closing. Observations persist between stops during the session. Exchange and transport settings persist between stops. Changing exchange inputs resets the transport trial. Other controls reset when reopening a stop.

| Route | Time | Teacher check |
|---|---:|---|
| Journey of a Breath | 40 min | Students change exchange area, barrier thickness and oxygen partial pressure, then distinguish diffusion, carriage and use. See Breath-Teacher.md for the controlled comparison. |
| Oxygen | 30 min | Students distinguish carriage by a mature human red cell from oxygen use in a tissue cell. Disc and sphere measurements concern shape. Oxygen transfer is not calculated. |
| Leaf exchange | 22 min | Hold the internal CO₂ ratio fixed and double the open fraction. Compare inward, zero and reversed transfer. |
| Plant life | 24 min | Students identify both mitochondria and chloroplasts in the modeled leaf cell. The reaction cycle is a simplified animation. |
| Handedness | 18 min | Students distinguish rotating an object from reflecting it. At two turns and radius 0.75, the aligned-axis RMS gap is about 1.061 before reflection and zero after reflection with zero rotation. |
| Authoring check | 32 min | Begin with a leaf cell, visit nuclear DNA, then use the mirror study. Ask which features of a molecular structure the geometric analogy leaves out. |

Allow two minutes each for prediction and conclusion. The remaining time is divided among the studies. The browser builder uses prepared scenes. Editing geometry requires a source recipe and a rebuild.

## Engine handoff

From the control directory with the repository dependencies installed, run the following commands.

```sh
node --test scripts/webgpu-geocube/biology/check.mjs
node scripts/webgpu-geocube/biology/build.mjs output
node scripts/webgpu-geocube/biology/build.mjs another-output output/Oxygen.json
```

The planner lives in lib/graph/exhibit/rails/biology.js. The classroom atlas bundles custom WebGL 2 illustrations using the registered study IDs, sequence and seed. The original native exports are available through scripts/webgpu-geocube/biology/worlds.mjs. The atlas is specific to the classroom build. It does not replace the native renderer or support arbitrary native scene parameters. The active frame loads one compressed scene at a time. See Biology-Studio-CLI.md for discovery through get_exhibit and publishing through run_experiment_sweep and the lesson_plan writer. Model outputs are illustrative and uncalibrated.

## Background reading

- [Oxygen transport and the diffusion equation](https://www.ncbi.nlm.nih.gov/books/NBK54103/)
- [NHLBI on breathing and gas exchange](https://www.nhlbi.nih.gov/health/lungs/respiratory-system)
- [Red cell structure and oxygen transport](https://pmc.ncbi.nlm.nih.gov/articles/PMC10464085/)
- [Mature mammalian red blood cells](https://pmc.ncbi.nlm.nih.gov/articles/PMC7158316/)
- [Mitochondria and the use of oxygen](https://www.ncbi.nlm.nih.gov/sites/books/NBK26894/)
- [Energy in photosynthetic cells](https://pubmed.ncbi.nlm.nih.gov/27087668/)
- [NHGRI introduction to DNA](https://www.genome.gov/genetics-glossary/Deoxyribonucleic-Acid-DNA)
