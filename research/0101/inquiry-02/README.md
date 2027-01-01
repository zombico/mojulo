# 0101 × Simulation Inquiry 02 × The Shape of Understanding

Can an agent compose a useful dashboard by studying a conceptual world? Can the same composition survive a change in what matters?

> Make me a beautiful dashboard that helps me understand what happened to my business this month and what I should investigate next.

One fresh agent received this commission, the June delivery and access to the Mojulo CLI at `95b85200`. The delivery contained five synthetic year-to-date tables and a note with definitions, rates and two unapproved quotes. We supplied no layout, chart, model or template. July was withheld by procedure. This was a single trial in a shared workspace.

## What the agent did

| Question | Observation on the first attempt |
| --- | --- |
| Construct a world? | The agent wrote a four-step model of orders, bundles, handling hours, overtime and contribution. |
| Reconcile the records? | It matched the sales, dispatch, payroll, service and accounts totals. The model matched May and June contribution exactly. |
| Find a consequential relationship? | A bundle earns CAD 5 more after product and freight but requires 24 extra minutes. Once the roster is full, those minutes cost CAD 16.80 in overtime. |
| Compose a legible view? | The agent chose the bicycle illustration, typography, palette, trend, investigation cards and quote comparison. The June layout worked on phone and desktop. Visual quality remains a judgment. |
| Let a reader check it? | The reader could open monthly records, switch from trend to breakdown and inspect one-input resets. |
| Test action separately? | Buying both options added CAD 10,080 at June's mix. At May's share of bundles and June's volume the same purchase lost CAD 5,376. |
| Inherit the next close? | Partial. The calculation still reconciled. The view kept June's headline and six month labels. A changed other-credits input had no display entry and stopped the script. |

The original request reached `clarify`. The agent found the simulation guide independently and inspected the inquiry format and sample source. The [command log](visit/commands.txt) includes retries. The first study and presentation are preserved in [visit](visit). Mojulo ran the calculations. The agent wrote the HTML and CSS separately.

## What changed after replay

A request to create a business dashboard now opens a short inquiry guide. Details still require a separate request. The guide asks agents to bind labels and findings to each checked period. We checked routing with the original sentence. We have not repeated the fresh-agent trial on the new guide.

The revised example uses the agent's [model](world.json), binds the view to the selected close and runs the actual concept calculator offline for the mix slider. A second calculation from dispatch hours checks all three quotes. The accompanying print review was written after the replay. Both views are specific to these two closes. The page chooses between overtime and credits by comparing their increases. Its two explanations were authored with both months visible.

| CAD | June vs May | July vs June |
| --- | ---: | ---: |
| Change in contribution | −8,940 | −25,320 |
| Effect of overtime expense | −34,440 | +26,880 |
| Effect of credits issued | −2,400 | −38,400 |
| Prep station alone, net | +7,200 | +900 |
| Temporary coverage alone, net | +2,880 | +360 |
| Both together, net | +10,080 | −5,040 |

July had only 180 hours of overtime. Even eliminating all of it saves at most CAD 7,560 against combined fees of CAD 12,600. July's hardware credits rose by CAD 39,450 while the other categories partly offset that increase. The next investigation is to match claims to sale dates and batches. A claim category alone cannot establish a defect. The quote tests hold orders, prices and credits fixed. The one-input resets overlap and should never be summed as an accounting breakdown.

## Reproduce

From this directory use Node 24. The bundled CSV files are deliberately simple numeric exports. Run `python inputs.py` only to regenerate the synthetic deliveries.

```sh
node verify.mjs
node replay.mjs june June.html --original
node replay.mjs july HeldOut.html --original
node replay.mjs july Switchyard.html
```

The original replay uses the frozen presentation and recomputed inquiry results. Open HeldOut.html to reproduce the July failure. Switchyard.html opens on July with June available from the period menu. Set DM_SANS_DIR to a folder with DMSans_400Regular.ttf, DMSans_700Bold.ttf and OFL.txt to embed the original typeface. Otherwise the page uses system fonts.

With Python Playwright and Chromium installed, use the following command. Set CHROMIUM for a custom executable.

```sh
python check.py Switchyard.html
```

The check runs offline at 1360, 1000, 390 and 320 pixels and exercises month switching, breakdown, records, sensitivity, presets and slider arithmetic. The print companion requires ReportLab and an INTER_DIR containing Inter_400Regular.ttf and Inter_700Bold.ttf.

```sh
python report.py Switchyard-Review.pdf
```
