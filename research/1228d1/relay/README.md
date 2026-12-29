# The light on the relay

Aphelion's relay signal switches on, yet the light under the signal retains its previous RGB values. The comparison changes the colour of that local light too, preserving the sum of components. This operation does not preserve perceived brightness.

The three relays and three lighting states produced 105,150 sampled pixels across the caps. Activating the signal by itself changed zero. Linking the lamp changed 105,131, including 81,273 by eight or more levels in at least one channel. These figures describe the selected receivers before the film pass. A deliberately symbolic signal can still be the appropriate visual choice.

[Station controls and renderer](station/README.md) · [Raw observation summary](observations.json) · [27 recorded comparisons](pairs.json)

Run `node relay.mjs` in this directory. The compact archive retains the mask class and absolute per-channel changes from the active state for each labelled pixel in scan order. It suffices to recalculate the original comparisons. It cannot reconstruct the images, recover the direction of a colour shift or measure a new surface.

For a fresh run, use a disposable checkout with Node 24, Python, NumPy, Playwright and Chromium. These commands regenerate the observations and replace the compact archive locally.

```sh
(cd station && python3 pack.py && python3 validate.py)
python3 probe.py
node compact.mjs
node relay.mjs
```

The final step compares the new readings with the existing pairs. Inspect any difference before changing the reference. See [The Door Between Two Lights](../door/README.md) for a moving blocker and an animated receiver.
