# 0101 × Simulation Inquiry 03 · Two analysts, one business

Does giving an agent Mojulo improve a business dashboard over several closes? This is a paired case study on synthetic Switchyard Cycle Goods data. The [briefs](briefs.md) and [evaluation plan](method.md) separate the requests from the unannounced checks.

## Design

Two fresh agents of the same model worked at separate local desks. Neither received the parent conversation or the earlier dashboard. Each kept its own files and conversation through three commissions. Both had standard local development tools. B was additionally instructed to use Mojulo through a local CLI at revision `c539482a` and start with `orient`. A worked without it. No chart, palette, layout, solution or indication of future changes was supplied. A recurring build and six-field result were requested so the same inputs could be checked automatically.

The desks shared the host. Separation was by instructions and staging. No agent received the other agent's work, upcoming files or replay results. The coordinator preserved the submitted build sources before releasing the next delivery. All standalone builds and probes ran in fresh directories. No agent was given a repair turn after September.

| Budget per agent | Shell invocations | Shell source bytes | Captured output bytes |
| --- | ---: | ---: | ---: |
| June | 14 | 18,000 | 15,000 |
| July | 9 | 10,000 | 11,500 |
| August | 9 | 10,000 | 11,500 |

The [meter](gas.py) limited each invocation to 45 seconds, truncated returned output and displayed the remaining allowance. Unused allowance expired each turn. The logs count accepted shell invocations including errors. A single invocation could contain several operations. These limits cover shell payloads and exclude chat, wrapper overhead, internal reasoning, discarded output and model token use. A cold CLI process consumes some of that command's time. No runtime speed ranking follows.

## Business checks

All values are synthetic CAD. Contribution excludes regular labour and overhead. The two options draw down the same overtime, so the savings are capped before subtracting fees. Hardware credit labels do not establish defects or the month of sale.

| Close | Contribution | Monthly change | Station | Coverage | Combined | Best modeled choice |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| June | 115,860 | −8,940 | +7,200 | +2,880 | +10,080 | Both |
| July | 90,540 | −25,320 | +900 | +360 | −5,040 | Station |
| August | 125,760 | +35,220 | −1,440 | +2,880 | +1,440 | Coverage |
| September | 129,600 | +3,840 | −900 | +360 | −4,740 | Coverage |

June's mix pushed paid overtime to 820 hours. In July overtime fell to 180 hours and hardware credits rose by 39,450. Both July submissions prioritized matching claims to orders and lots. At August volume, the original quotes would have favored both for a gain of 7,560. The pilot reduced the assumed time saving from six to two minutes per bundle and the fixed fee fell to 4,800. The revised station would save only 80 hours worth 3,360. September had just 100 overtime hours and changed both quotes again.

## Results

Both agents got all 18 requested fields right across the three instructed closes. Both independently chose deep green and a “Quote lab”. A separated overview, scenarios and ledger into tabs and decomposed the contribution change into volume, mix, credits and overtime. B put the trend, contribution drivers, scenarios and source ledger on one page. They independently wrote the same August headline, “Lower credits drove the rebound.” Neither had access to a supplied design. Those similarities make visual polish weak evidence of an advantage here.

| Frozen replay | A · standard tools | B · standard tools with Mojulo |
| --- | --- | --- |
| June code on July | Stopped. A had overwritten its build during authoring and recovered a fixed June snapshot with a checksum guard. | 6/6. Correct switch to station alone. Investigation copy still emphasized prep and late dispatch, missing the hardware credit increase. |
| July code on August | 4/6. Used the original terms. The page described a rise as a fall. | 4/6. Used the original terms. It updated the direction of the figures but missed the central role of falling credits. |
| August code on September | 6/6. The month selector kept all four closes. | 6/6. The month selector kept all four closes. |
| Reverse September delivery's sales rows | 6/6 | 6/6 |
| Add 420 to September payroll cost alone | Aborted with an assertion | Aborted with an assertion |

The August file format had not been explained to either agent at the time of the second frozen replay. The unchanged July builds both produced the old station and combined figures. This tests discovery of a new assumption separately from honoring the agreed schema. Both agents later tested their own invented future inputs. Neither saw our September fixture.

The eleven pages produced across the six paired normal runs were checked offline in Chromium at 390 and 1360 pixels. The mix control responded with no uncaught page errors or page-wide horizontal overflow. We checked the quote table separately at the observed, zero, half and all-bundle counts for every month each page offered. Both final pages kept the earlier terms and correctly calculated all four options at each tested mix. The two stale July builds also showed stale quotes at changed mixes when given August. The test samples four positions per period. It does not validate every possible number or prose claim.

## What depended on Mojulo?

B used the general numerical model in `run_experiment_sweep` for the latest close. The [CLI log](meter/b/cli.txt) includes orientation, discovery, probes and actual builds. B wrote a parallel Python calculation and asserted agreement, adding the original quote comparison in August. The interactive HTML used separately authored JavaScript. There were no calls to the specialized inquiry guide or to a saved world. A wrote its own computations and interface.

As a separate check **after authoring**, we withheld the executable from B's frozen code. Its own fallback produced equal result fields and byte-identical HTML for all six normal runs, including the miss on the new terms file. This shows the verifier was optional at execution. It cannot establish what influence Mojulo had on how B originally wrote the solution. No disagreement between B's parallel calculations was observed on the submitted builds.

| Accepted shell traffic | Calls | Sent bytes | Returned bytes |
| --- | ---: | ---: | ---: |
| A | 26 | 35,934 | 33,520 |
| B | 27 | 35,603 | 37,034 |

There is no demonstrated efficiency or quality win for Mojulo from this pair. A's lost script confounds the first replay. The other outcomes largely converge. A useful follow-up would hold the dashboard constant and test whether a saved model can propagate one revised assumption into the report, slider and historical comparisons without editing their separate formulas.

## Reproduce

Run from this directory with Bash, Python 3, Node 24 and the repository's control dependencies installed. The first submission also uses GNU sha256sum, sed and awk. For the browser checks install Python Playwright with Chromium or set CHROMIUM to its executable. The previous experiment supplies the June and July fixture files. The other deliveries come from [fixtures.py](fixtures.py). No external services or LLM calls are needed for replay.

```sh
out=$(mktemp -d)
python fixtures.py
python meter.py
python replay.py "$out"
python without_cli.py "$out"
python inspect_pages.py "$out"
python check_mix.py "$out"
python viewer.py "$out" "$out/Simulation-Inquiry-03.html"
python check_viewer.py "$out/Simulation-Inquiry-03.html"
```

The [recorded results](results.json) include expected failures. The runner reports each build separately and continues past nonzero exits. The browser scripts report observed differences so that a preserved failure remains visible. In the comparison viewer, select a submission, then its following replay. Open the checks to see the six fields, budgets and reading notes. Each embedded page is the saved build from that run.
