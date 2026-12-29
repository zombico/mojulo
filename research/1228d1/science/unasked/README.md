# The Ruler Nobody Asked For

**1228d1 × Science Studio · Lantern Channel**

Three fresh instances of the same model independently wrote instruments from the same [field assignment](brief.md) and four photographs of a separate demonstration. Each received an isolated context, a private scratch directory and the same instructions to work alone. The brief specified the desired signed volume, how the scene works, the pixel sensor, speed limit, tolerance and scoring. It supplied no algorithm, schedule, angle measurement, labels for hidden cases or prior research. The question was which intermediate quantity to measure and how to measure it.

## What emerged

All three measured the clockwise angle between the floating fleck and the tank marker. This cancels camera rotation. Finding the tank centre removes translation and taking angles removes zoom. They ignored the moving light. They used the speed limit to rule out whole turns between sightings. They probed ambiguous intervals before committing to a signed answer.

Under the stipulated uniform flow, a full circuit carries the entire 120 L past any section. The reading is 120 times the difference in relative bearings in turns, plus 120 times the signed whole-turn correction. Once the correction is unique, the intermediate bearings have done their job. Only endpoint errors enter the final difference.

| Submission | Centre and uncertainty method | Accurate | Warranted refusals | Exposures used | Peak per watch | Worst absolute error |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [A](submissions/a.md) | Rim fit, colour centroids, propagated intervals | 16/16 | 8/8 | 179/384 | 11 | 0.05282 L or less |
| [B](submissions/b.md) | Chord and pixel constraints, polygon bounds per disk, local turn tests | 16/16 | 8/8 | 175/384 | 11 | 0.07629 L or less |
| [C](submissions/c.md) | Rim extremes, one-pixel allowance, candidate winding histories | 16/16 | 8/8 | 192/384 | 13 | 0.05281 L or less |

All three scored 24/24 under the [locked rules](protocol.json). Each had 16 calls per watch, with no carryover, and spent one per request including repeats. Gas measured exposures only. Reasoning tokens, authoring time and CPU costs were unmetered. The submissions chose exactly the same query order on 18 watches. They diverged on 13, 16 and 21–24. The last four cost A, B and C respectively 10, 9 and 13 exposures each.

## Why a correct answer could be silence

- **01–08.** Four variable flows, each observed with two different cameras. One reverses and ends at zero. It still requires observation.
- **09–12.** All first frames are identical and all last frames are identical. Intermediate observations distinguish 0, +120, −240 and +240 L. An endpoint-only method cannot recover all four.
- **13–16.** One missing fleck image per watch. Nearby bearings can still settle the count.
- **17–20.** Without a fleck, the illumination is independent of the flow. Without a fixed reference, the camera can counter-rotate. Each pair admits both −182.88 and +182.88 L. All submissions identified the missing endpoint cues. A single unconstrained half-second already allows up to 18 L in either direction.
- **21–24.** The fleck is concealed at 5.5, 6 and 6.5 s. From 5 to 7 s either +0.5 or −0.5 turn is legal. Both yield the same bearing at 7 s. The totals are 144 and 24 L. Each submission identified the unresolved integer across ticks 10–14.

For every one of the four ambiguous pairs, all 25 legal frames compare equal byte for byte. Even an adaptive observer asking for every image has the same evidence in both worlds. Giving a single number by luck incurs the same penalty as a wrong number. The scorer checks the presence of the explanation and evidence. The reasons and recorded missing features or alternative turn counts were also reviewed against the obstructions above.

## Replay and calibration

Run in this directory with Node.js. No third-party runtime packages are required.

```sh
sha256sum -c lock.txt
sha256sum -c entries.sha256
node check.mjs
node run.mjs
node calibration.mjs
node build.mjs /tmp/Lantern-Channel.html
node plate.mjs /tmp/plate.html
```

Open the first HTML offline. Select **Identical pair** and switch between watches 21 and 22 at the same time. Click A, B or C to see each instrument's recorded relative angle and tolerance. The timeline plays the selected exposures chronologically. The evidence panel lists the original query order. The model plot and optional bearing overlay are for reviewers only. **Try a watch** is a practice desk that starts with the first photo and caches photographs for free review. The second HTML draws the comparison plate at 1280 × 820.

The brief, world and rules were hashed before delegation. The hashes are consistency checks, without an external timestamp. Submissions were copied unchanged and hashed before scoring. Each watch runs in a fresh Node VM context. Use only the reviewed local instruments here. VM isolation is for repeatability, with no security guarantee for untrusted code. The tests rerun all three programs and compare the entire ledger with [record.json](record.json). They also check the budget meter, paired images, speed samples and a feasible schedule on the measurable controls. To regenerate the unscored preview bytes run `node prepare.mjs /tmp/lantern-preview` and convert each RGBA file as 256 × 256 RGBA8 to PNG for viewing.

A separate **post-trial** audit compares each recorded bearing with the simulated pose using circular error. All 480 recorded bearings were within their submitted allowances (157, 153 and 170 respectively). The mean angular half-widths were 1.727°, 0.474° and 1.439°. All 48 volume errors fell within the respective stated bounds. These results describe this synthetic camera and clean circular silhouettes. Some images and underlying paths repeat. The counts are descriptive and do not establish independent statistical trials, real-water accuracy, general discovery across fields or how a different model would perform. The field notes explicitly explained the two markers and permitted abstention.
