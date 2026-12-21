# Alpha 6D · What did the observer notice?

A single independent observer saw only the new station painting. It found wedge-shaped arch blocks, dark recessed mullions, exposed ties, triangular bracing, differently coloured pools between lamps, uneven staggered **platform** stones and two valley crossings. It did **not** explicitly notice uneven courses on the wall. The details of the blind prompt and original reply are in brief.md and findings.json. This is one observation under a 16-finding budget.

## From words to a bounded investigation

1. The lexical rules and protocol were hashed before reading the findings. We used tags, title and observation, leaving the observer's proposed implementations and subjective confidence outside routing. The original substring pass ran 70 checks. Requiring a word start removed three spurious requests, including “red” inside “shared”. Both escalated 15. The JSON report includes both counts.
2. Seven deterministic lookers compare region-level measurements with 6C F. Red minus blue, high luminance, edge autocorrelation, high-frequency contrast, gradient orientation concentration, low-frequency tonal range and edge coverage are proxies. They do not identify physical causes. The thresholds in observe.py are engineering choices. No model prompt specified the seven categories.
3. Of 67 checks on 16 observations, 52 stayed below threshold. The other 15 covered 10 rectangles. Each such rectangle requested the five cached alternatives once. No further intelligence turn was needed for this comparison. Identical images produced no escalations. Opposite rectangles produced 16 escalations and three candidates. This deliberately simple control shows why escalation counts alone cannot validate semantic alignment. Broad rectangles mix subjects and the same pixels can appear in several findings.
4. A subsequent review compares candidate gains with raw regional RGB error. Six checks found an alternative closing at least 25% of the feature gap. All six worsened regional RGB error. Four of the remaining nine had less than 1% of the region affected by any single option at an eight-level channel tolerance. Five had no strong gain despite greater reach. No automatic change is authorized. There is no human rating, causal diagnosis or measured token saving here.

### Finding 7 · Openings

The cues dark, block, inset and behind invited light, rhythm, relief and depth checks. Fine contrast was 8.907 in the reference, 5.983 in F and 7.046 in C. That closes 36% of the contrast gap while increasing regional RGB error from 36.10 to 37.92. This is a concrete reason to preserve the disagreement.

After the blind pass we added a construction check for a masonry-tagged region intersecting the authorized façade, with both a rhythm invitation and an escalated relief check. Only the openings finding qualified. The check reads actual dimensions in the course builder before cutting openings. Across 135 samples in F the exposed block depth varied from 166 to 243 mm, yet blank height was fixed at 276 mm. That is information about the simulated construction. The dimensions of the painted wall cannot be recovered from these measurements.

G is an exploratory response authored after seeing the results. It varies course heights, shifts joints, splits selected stones and changes local tone. It retains the glazing, lights, camera and 6C F permissions. The opening-region error rose from 36.0954 to 36.2149 and whole-frame error rose from 26.48699 to 26.51887. Retain F. G passed the 2,230 sampled mesh probes on the two separate walks and the valley-facing capture stayed identical. This treatment changes multiple variables and the crop includes glass, vegetation and lighting.

## Reproduce

Start in the output directory of the 6C replay, with native A0–F0 captures, F4.png, reference.png and attention.json. Use the same dependencies plus SciPy. Run bash with the absolute path to this directory's replay.sh. It uses the frozen notes, generates the diagnostics and G, and writes the offline viewer. The UI exposes every finding, the candidate crops, a separate stonework test, six live positions in F and G, and a JSON download. review.json holds the recorded measurements. Only the original viewpoint has a target. Earlier capture code and rendering contracts are unchanged.
