# Virtual studio · Bellwater research handoff

Start with [CONSOLIDATION.md](CONSOLIDATION.md). This branch contains eleven source studies, their original briefs, role implementations, fixed author responses, analysis and viewer builders. It changes no production files. The last experiment asks whether a successor can invent a practice room from a creative principle.

## Reproduce the latest result

From the repository root, use Bash, Node 24, Python 3 (both python and python3 for some earlier scripts), and sha256sum.

```sh
cd research/1222-virtual-studio
bash run.sh quick
```

The runner prints a new scratch directory and leaves it in place. Open game-04/Game-Director-04.html there, select Second watch, then compare Standard 74 with Extended 74. Select Watch audit to replay probe order. Try departure 50 with roll 195 in Second watch. The viewer runs offline. The quick run also exercises the Art Director and Producer contracts and Studio Bible 05. It uses only standard libraries. No model or service credentials are needed.

| Command from this folder | What it rebuilds |
|---|---|
| bash run.sh game-01 | Studio Bible 06, four inherited rails and Pole Vault |
| bash run.sh game-02 | Five yards, exchanged controllers, departure sweeps |
| bash run.sh game-03 | Three successor reviews, repairs, patrol counterexamples |
| bash run.sh game-04 full | Latest viewer plus the original-kernel checks and protection ablations |
| bash run.sh studio | Studio Bible 03 and 04, miniature games, blind readings and replay checks |
| bash run.sh art | Both Art Direction studies and Studio Bible 01 and 02 |

The gameplay batches can take several minutes each. Studio uses Pillow, librsvg, libcairo and DejaVu Sans. Art uses NumPy, Pillow, SciPy, g++, ImageMagick convert and the build directory of three@0.184.0. Point THREE_BUILD to an absolute path containing three.core.min.js and three.module.min.js. The art runner verifies their hashes. To install this optional dependency outside the checkout, run the following in this folder.

```sh
deps=$(mktemp -d)
npm install --ignore-scripts --prefix "$deps" three@0.184.0
THREE_BUILD="$deps/node_modules/three/build" bash run.sh art
```

The repository stores the sources and small primary records. Generated HTML viewers, PNG plates, depth buffers, large derived JSON, compiled camera binaries and vendored dependencies stay out of Git. The runner restores dependencies between studies in the scratch copy. Some original study READMEs refer to the earlier self-contained archives. Use this runner first. Hashes for the two unpainted base PNGs were updated after stripping time metadata. Their decoded RGB samples matched the originals.

## Entry points

- [Art Director](studio-01/Art-Director-01.md) and [Producer](studio-02/Producer-02.md) define office authority. Each has a small executable reducer and a test.
- [After the founders](studio-03/Findings.md), [passing an office on](studio-04/inheritance.md) and [decision continuity](studio-05/Decision-Continuity.md) cover succession and the limits of similarity scores.
- [Game Director 01](game-01/Game-Director-01.md), [02](game-02/Game-Director-02.md), [03](game-03/Game-Director-03.md) and [04](game-04/Game-Director-04.md) document design, transfer, repair and autonomous test design.
- [The latest brief](game-04/brief.txt), [engine](game-04/engine.mjs), [evaluation](game-04/score.mjs) and [regression checks](regression.mjs) are the shortest route into the executable research.
