# Journey of a Breath

A 40-minute investigation for secondary biology. Studies authored by Astra. Mojulo’s creator initiated the research and approved its overall direction.

Open Journey-of-a-Breath.html in a current browser with WebGL 2. Share just that file with students. No account or internet connection is required. Biology-Studio.html is the editable collection. The recipe Journey-of-a-Breath.json rebuilds this route from the source tree.

## Teaching sequence

| Minutes | Activity |
|---|---|
| 0–2 | Predict how the total rate will change if twice as much wall is available for exchange. |
| 2–8 | Rotate the air sacs. Open Cutaway. Trace air inside the sac and blood in the capillaries outside. The central opening is a cut made for viewing. |
| 8–14 | Run the five settings below in order. Use Record measurements before changing the next setting. Keep the two pressure reservoirs fixed during each observation. |
| 14–20 | Reset the exchange settings. Compare the oxygen budget at step 40 for reference and doubled area. Then stop flow. Record each result. |
| 20–26 | Follow the bloodstream. Inspect the disc edge-on and compare its area with the sphere. Ask why the red cell surface and air sac exchange area are different quantities. |
| 26–32 | Change subjects to a tissue cell. Find the mitochondria. A mature human red cell carries oxygen and lacks mitochondria. |
| 32–38 | Watch the energy diagram. Identify the mitochondrion as the site of oxygen use in aerobic respiration. The chloroplast illustrates photosynthesis in plants. |
| 38–40 | Ask for a claim, two supporting readings and one limitation. Download the notebook before closing. |

## Teacher check

Keep blood oxygen partial pressure at 6 kPa. The air setting changes only the partial pressure of oxygen. Dimensions are multiples of a reference patch. Rates are multiples of the starting total rate, and fluxes are multiples of the starting flux per unit area.

| Air O₂, kPa | Area | Thickness | Total rate | Flux per area |
|---:|---:|---:|---:|---:|
| 12 | 1 | 1 | +1 | +1 |
| 12 | 2 | 1 | +2 | +1 |
| 12 | 2 | 2 | +1 | +0.5 |
| 6 | 2 | 2 | 0 | 0 |
| 0 | 2 | 2 | −1 | −0.5 |

For a paper exercise, cover the last two columns and calculate them. Divide the air minus blood pressure difference by 6 kPa, then divide by relative thickness to get relative flux. Multiply by relative area to get relative total rate. Positive means into blood. Equal pressures give zero net transfer while individual molecules still move. The reversed gradient is a thought experiment.

This steady model assumes a flat, uniform barrier with fixed diffusivity and solubility. It does not update blood oxygen content, predict saturation or calculate tissue delivery. The subsequent animations are separate explanatory models. Do not interpret the number of moving markers as a molecule count.

## Oxygen budget

Open the third stop after resetting the second. Record a trial at step 40. Go back, double area and return to the budget. Changing exchange conditions starts a fresh trial. Leave the air setting at 12 kPa and thickness at 1×. Use flow 0.50 and demand 0.60 unless specified.

| Trial | Net from air | Delivered | Used | Unmet |
|---|---:|---:|---:|---:|
| Reference | 8.01 | 6.67 | 6.00 | 0.00 |
| Double area | 9.25 | 6.98 | 6.00 | 0.00 |
| Double area, zero flow | 2.88 | 0.00 | 0.60 | 5.40 |

The first comparison increases cumulative entry while tissue use stays fixed because demand is met. At zero flow, tissue can still use the 0.60 units already present. Scrub from step 0 to step 4. The reserve is then exhausted. The zero setting isolates delivery to tissue. It does not model whole-body circulatory arrest.

### What the numbers mean

The budget relaxes the fixed blood-side pressure of the preceding experiment. Blood starts at an oxygen partial pressure of 6 kPa, with 0.48 dissolved units and 4 bound units. Tissue starts with 0.60 units. Initial stores total 5.08 units. All coefficients are illustrative. One reference rate is one arbitrary oxygen unit per model time. Forty quarter-time steps cover ten model time units.

For oxygen partial pressure p in kPa, blood content is 0.08p + 8p²/(36 + p²). Tissue content is 0.2p. Each step exchanges oxygen with air up to pressure equilibrium. Flow limits how much of the blood pool can release oxygen above the tissue pressure, with no reverse tissue delivery. Demand consumes only oxygen available in tissue. Unmet need accumulates separately.

Initial stores + signed net entry = current blood + current tissue + cumulative use. Delivery moves oxygen between stores and is counted only once. Under Read the model, download the CSV for full precision. The error column is the residual in this equation. The rate column is the instantaneous signed input rate at each step, including the final state.

No individual particles are tracked. The downstream vessel, cell and energy scenes carry a summary of the last budget state. Their animation speed, oxygen binding and ATP yield are not quantitatively linked.

## Reading

- [Oxygen content, partial pressure and hemoglobin](https://www.ncbi.nlm.nih.gov/books/NBK499818/)

- [Oxygen transport and Fick’s law](https://www.ncbi.nlm.nih.gov/books/NBK54103/)
- [Mammalian red blood cells](https://pmc.ncbi.nlm.nih.gov/articles/PMC7158316/)
- [Mitochondrial oxygen use](https://www.ncbi.nlm.nih.gov/sites/books/NBK26894/)
