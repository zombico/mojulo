# F06E · The packaged candidate

29 December 2026 · [Release progress](../../../docs/4.0/1228f.md) · [Archive hashes](SHA256SUMS)

**Ready for private host testing.** This Linux x64 evaluation build carries the four [F06C](../front-doors/README.md) changes in installed files. It replaces the local source overlay used for the [3.3 return tests](../returning/README.md). The runtime package also contains a copy of the greybox resolver, so the builder updates both copies. The dashboard's precompiled assets are still RC.3. This is an incremental repack. A clean production build, including the UI, remains open.

The Work and Claude ZIPs in this test set have matching F06E versions and instructions. The Work launcher checks the exact F06E runtime archive hash. The sources on [the Work RC branch](https://github.com/zombico/mojulo-chatgpt/tree/rc/mojulo-work-4.0/work-plugin) and [the Claude RC branch](https://github.com/zombico/mojulo/tree/rc/mojulo-3d-studio-4.0) still target F06B at 9b9b556 and 0c7d0c8 respectively. Keep the sets separate. No production plugin branch, registry or marketplace was updated.

## Rebuild and check

Use Python 3.12, Node 24, npm and a Linux x64 glibc environment. Start at the repository root with the original three F06B ZIPs under inputs. The [kit builder](build.py) checks the previous payload manifest. The [plugin builder](plugins.py) checks the two source ZIPs and the exact new kit digest. Keep output in a fresh directory. Use the usual OpenSCAD and Pillow prerequisites for the checks.

```sh
mkdir f06e
python3 research/1228f/packaged/build.py inputs/Mojulo-4.0.0-rc.3.f06b.1.zip f06e/Mojulo-4.0.0-rc.3.f06e.1.zip
python3 research/1228f/packaged/plugins.py inputs f06e
(cd f06e && sha256sum -c ../research/1228f/packaged/SHA256SUMS)
unzip -q f06e/Mojulo-4.0.0-rc.3.f06e.1.zip -d f06e
kit="$PWD/f06e/Mojulo-4.0.0-rc.3.f06e.1"
(cd "$kit" && sha256sum -c SHA256SUMS && node install.mjs && node world.test.mjs studio && node adapters.test.mjs studio && python3 recovery-tests.py studio)
cli="$kit/studio/node_modules/.bin/mojulo"
python3 research/1228f/last-mile/check.py "$kit/studio"
python3 research/1228f/front-doors/check_furniture.py "$cli"
python3 research/1228f/front-doors/check_walk.py "$cli"
python3 research/1228f/returning/check.py "$MOJULO_33_CLI" "$cli" "$PWD/f06e/return-test"
```

Set MOJULO_33_CLI to the absolute path to an installed 3.3.0 executable before the last command. Several initial concurrent checks ended with SIGKILL under resource pressure. After reclaiming scratch space and reducing concurrency the affected checks passed. Run the commands sequentially on smaller machines.

## Evidence from this archive

| Check | Result |
| --- | --- |
| Clean installation | Offline install passed. Both CLIs reported 4.0.0-rc.3.f06e.1. |
| Studio and recovery | Installed agent and viewport discovery, create/edit/reopen, stale tick and revision refusal, nonmutating preview and all 21 recovery checks passed. |
| Host simulation | Eight adapter sessions passed including ChatGPT and Claude profiles. |
| Earlier defects | Palette and GLB, decoded animation, counted turns, invalid furniture refusal and Walk entry settings passed. |
| Returning work | The 3.3 tray, chart, cottage and workshop reopened and changed. The copy retained its recipe identities. The untouched fallback opened under 3.3. These fixtures do not cover every older project. |
| Local plugin checks | Both ZIPs passed archive and manifest checks. The Work launcher rejected an incorrect archive, installed the right one, reused it and preserved markers in the ordinary workspace. Both local profiles returned the intended adapter ID and included the updated orientation. |

## Remaining work

1. In actual Work and Claude sessions, exercise installation and discovery, creation, return, edit and download. Confirm the same reference, regenerated HTML and matching recipe in another clean home. Try keyboard and pointer entry and note whether pointer capture causes an unintended turn. Rebuild a requested bundle after editing.
2. Reconcile the Claude generator with the tracked plugin layout. Replace evaluation-only setup with verified production paths. Check the release descriptions, examples, package metadata, versions and dependencies together.
3. Build all shipping packages from the chosen source, refresh the dashboard and test the resulting archives and production upgrade paths. Verify the branch checks and explicitly review the public channel changes before promotion. Test new and returning installs after publication.
