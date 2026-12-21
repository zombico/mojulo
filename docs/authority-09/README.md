# Authority 09 · How many choices reveal a preference?

In this simulation, actively selecting comparisons reached sustained **80% mean accuracy at seven choices** and **90% at fifteen** on unfamiliar commissions. Random selection needed ten and twenty-nine. The numbers describe these policies on the frozen distribution. They are neither theoretical minima nor a way to tell when any particular person is understood.

## What the editor could observe

The simulation represents each treatment by six normalized values for subject size, open sky, focal contrast, surrounding detail, displacement from center and diagonal emphasis. A separate synthetic patron ranks alternatives using hidden main effects, interactions and individual variation. The editor fits a regularized logistic ranking model from the differences between the two treatments and requested answers. The active method favors comparisons with uncertain predictions and poorly measured directions. The third method learns separate weights under quiet and urgent conditions.

The editor never receives patron type, hidden scores, held-out inputs or accuracy feedback during acquisition. The simulator and estimator are separate Python modules in the same deterministic harness, designed together. They share the attribute vocabulary and a largely additive structure, making this a favorable test. No rendered image, human rating or LLM judgment is involved.

Each patron has 128 training pairs across crossing, tower, arrival and orchard. The 384 held-out decisions span canyon, interior, festival and shore. The shift is in the distribution of the same six attributes. An unfamiliar commission here does not require finding new perceptual features. For example, interiors offer large subjects and little sky. The public editor sees no commission names.

## Stable patrons

| Comparisons | Random | Active | Active middle 80% | Correct strongest signed attribute |
|---:|---:|---:|---:|---:|
| 1 | 61.3% | 60.3% | 50.0–71.6% | 17.1% |
| 5 | 73.3% | 77.1% | 68.0–85.9% | 62.1% |
| 7 | 76.8% | 82.0% | 75.0–88.3% | 75.4% |
| 10 | 80.7% | 86.5% | 81.0–91.7% | 85.4% |
| 15 | 84.7% | 90.4% | 85.4–94.5% | 92.9% |
| 40 | 91.9% | 94.9% | 92.4–97.4% | 96.7% |

The recovery measure asks whether the strongest coefficient and its sign match the patron's actual dominant main effect. It is distinct from predicting a choice. At ten comparisons active selection gained 5.82 percentage points over random selection. A paired bootstrap resampling 240 patrons 10,000 times gives a 95% percentile interval of 4.87 to 6.77 points for this synthetic population.

At seven comparisons, 140 of 240 patrons had individually reached and sustained 80%. The median was seven and the 10th–90th percentile range was four to eleven. Seven never met the sustained 90% criterion by the last eligible start at 36. Sustained means at or above threshold through budget 40 with at least five measured points. The held-out panel was reused for every budget and never queried during training.

| Family, 40 each | Active to 80% | Active to 90% |
|---|---:|---:|
| Monumentality | 6 | 14 |
| Intimacy | 8 | 17 |
| Readability | 6 | 14 |
| Tension | 6 | 13 |
| Restraint | 8 | 15 |
| Discovery | 6 | 15 |

## Limits and controls

Changing the representation mattered more than collecting more answers when a patron reversed their rankings under urgency. At 40 comparisons one shared profile scored 49.6%, while learning the two contexts separately scored 91.5%. The context flag was supplied. The editor did not discover it. Splitting stable tastes unnecessarily raised their 90% budget from 15 to 33.

With independent 15% label reversals, active accuracy reached 77.1% at 40. Random choices stayed near chance at 50.2%. Always-indifferent patrons were predicted correctly after one reply because the policy explicitly predicts neither after an all-tie history. This says nothing about occasional indifference. Temporal drift was not tested.

## Supplementary handoff

After scoring, [export.py](export.py) serialized six weights per stable patron at comparison 15. A separate dot-product function reproduced all 92,160 predictions without the query history. Rounding each weight to one decimal changed 408 decisions. This verifies interoperability within the shared representation. It does not establish that another model will spontaneously invent or perceive the same features.

## Replay

The [protocol](protocol.md), [simulator](patrons.py), [editor](editor.py) and [scorer](run.py) were frozen in commit 9799b03 before scoring. Run from this directory with Python 3.12 and NumPy 2.3.5.

```sh
sha256sum -c frozen.sha256
python run.py
python export.py
python dashboard.py Authority-09.html
git diff --exit-code -- '*.csv'
```

[Thresholds and weakest commissions](summary.csv) · [Full curves](curves.csv) · [Per-patron budgets and request indices](patrons.csv) · [Paired bootstrap](paired.csv)

No production or PCB code changed.
