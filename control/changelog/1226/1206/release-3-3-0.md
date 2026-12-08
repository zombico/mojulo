### 1129-rc becomes the 3.3.0 release candidate

- **The next release is 3.3.0, not a patch:** the work since 3.2.0 adds games, words and stored rows that render
  differently. The plugin's CLI shape is first released with it (`plugin-cli.mjs` `MIN_VERSION` 3.3.0, was 3.2.1),
  and the README's demos say they were made with 3.3.0.
- **A 3.3.0 release summary is drafted** (`changelog/release-3.3.0.draft.md`, read by no tool and not shipped), with
  the release-day checklist: the detailed log to move to a new `CHANGELOG-3.3.md`, the version pins, the plugin
  agents' release lists (`NEW_SINCE_RELEASE` names `pixelizer_asset_painter`, the one tool new since 3.2.0; the
  others are empty), the plugin lock after `npm publish`, the plugin's CLI shape
  on `claude-marketplace`, and the published install to measure, which 3.2.0 never was.
- **Checked on 1129-rc as it stands:** the published manifests agree on 3.2.0 (`check-plugin-version --since
  v3.2.0`), the plugin's generated agents and skills are current (`plugin-agents --check`), and the cold-install gate
  passes on the branch (`npm run smoke:tarball`, machine gate only: core and dashboard tarballs 22 MB each, 69 MB and
  83 MB unpacked, 335 MB of node_modules).
