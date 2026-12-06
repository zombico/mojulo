### 1129-rc becomes the 3.2.1 release candidate

- **A 3.2.1 release summary is drafted** (`changelog/release-3.2.1.draft.md`, read by no tool and not shipped), with
  the release-day checklist: the detailed log to move to a new `CHANGELOG-3.2.1.md`, the version pins, the plugin
  agents' release lists (empty: the tool list is 3.2.0's), the plugin lock after `npm publish`, the plugin's CLI shape
  on `claude-marketplace` (first released with 3.2.1), and the published install to measure, which 3.2.0 never was.
- **Checked on 1129-rc as it stands:** the published manifests agree on 3.2.0 (`check-plugin-version --since
  v3.2.0`), the plugin's generated agents and skills are current (`plugin-agents --check`), and the cold-install gate
  passes on the branch (`npm run smoke:tarball`, machine gate only: core and dashboard tarballs 22 MB each, 69 MB and
  83 MB unpacked, 335 MB of node_modules).
