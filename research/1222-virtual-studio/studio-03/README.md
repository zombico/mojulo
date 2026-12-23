# Studio Bible 03 • After the founders

This source checkout omits generated files. Start with the [branch handoff](../README.md) to rebuild the study in a scratch directory. The instructions below describe the original study package.

Open Studio-Bible-03.html offline. Everything needed for all six games lives in that file. No network, external libraries or installation. Use the game buttons or keys 1–4. Escape returns to the collection. Progress lasts until the page reloads. The first tab hides the key. The second reveals the bibles. The third reports the readings.

## Study materials

See protocol.md before interpreting scores. The folders one and two contain the two generations. Within the archive the letters a, b and c are the true studio identities. In the playable version, successors X Y Z appear in the order c a b. The blind reader folders each use a separate permutation and private key. Inputs and founders were hashed before judging. Founders inherited only a common commission and technical format. Every author and reader worked in a fresh session of the same model family and had instructions restricting which files they could read, without an OS sandbox between participants.

## Rebuild

Use Node 24 and Python 3 with Pillow. Native librsvg and cairo are needed to regenerate the stills. From the root, run bash verify.sh. In each studio, start returns a JSON state, act applies one action by zero-based index and view supplies markup, text, available choices and an ending label. audit.cjs walks every action sequence without merging equal states. Distinct end labels need not mean distinct story texts. The SVG parser checks well-formedness and framing. The observer panels are the opening and two actions in, always choosing the first button. Text readers see two deterministic playthroughs rather than all routes.

The workflow uses computational SVG scenes rendered directly from game state. No browser binary was available for a live layout or keyboard test. The offline package test drives button handlers in a minimal DOM simulation. The included source files and labelled critiques reveal the pairings. Read after taking the blind test.

The player normalizes two singular phrases (“1 bend left”, “1 run still lit”) in its presentation. Original text remains unchanged for all blind readings and audits. To reconstruct the findings from the reader notes run python results.py and concatenate intro.html, observations.html and limits.html into findings.html before packaging.
