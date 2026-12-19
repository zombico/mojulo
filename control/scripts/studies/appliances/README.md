# Appliance studies · Design credits and source lineage

Folder 12 and Groundskeeper share a small, renderer-independent controller module. This study keeps one copy in core/appliance.mjs. Each export includes that exact file, its SHA-256 and a portable credit sidecar. The origin is the earliest recorded study in this series. Attribution is distinct from licence terms, ownership and physical validation.

| Helper | Folder 12 | Groundskeeper 01 | Groundskeeper 13 |
| --- | --- | --- | --- |
| screen | Transfer limits | Target mass | Tool change checks |
| handoff | Collector permission | Yard clearance and loss | — |
| reserve | Two arms and collector | Base motion | — |
| polarWrist | Collector pose | — | — |
| recall | Verified replay lookup | — | — |

These are direct uses. The historical yard controller is preserved as yard-01.mjs. It does not run in the reversible head study. Folder's model.mjs and memory.mjs are full-snapshot consumers. The small default export omits those files and the multi-megabyte viewer. Folder's saved outcomes are five simulated transfers on one garment mesh. None reached the target footprint. The head study checks an idealized section and synthetic signals. No physical build or field performance is claimed.

## Run here

Use Node 22+ and Python 3.10+ with the standard library. From this directory run

```sh
node test.mjs
python3 -B check.py
python3 export.py folder /tmp/folder.zip
python3 export.py groundskeeper /tmp/groundskeeper.zip
```

The default review archives contain the controller sources, study metadata, software citation, credits, portable component sidecars, repository notices and checksums. Verify with `sha256sum -c SHA256SUMS` after extraction. Tests cover the study controllers, recorded direct calls, source identity, two deterministic exports and archive contents. Direct call checks target these specific source files and do not infer arbitrary JavaScript dependencies.

For a complete viewer export append `--snapshot PATH` pointing to a trusted, unpacked Folder-12 or Groundskeeper-13 study directory. This optional input supplies the matching original HTML, source and build assets. The exporter checks controller bytes, copies an explicit list of files and adds the credits dialog to the viewer and its template. The input is never edited. Controller equality does not authenticate the other files. Follow the included README.md or Principles.md to reproduce the full simulation. Full snapshots and generated archives stay outside the repository.

## Extending the record

Edit lineage.json to record a revision, the credited design direction, assisted work, component parents and evidence. Preserve earlier consumers. If core changes, record a new revision and retain historical fingerprints before updating the pin. Verify the actual call sites for each new use. A future project can reuse a module without claiming every function. A sidecar travels with each credited component. Retain the applicable notices and terms too.

This is a standalone study export, with no public MCP or runtime changes. It does not publish a release, validate licences, assign hardware rights or certify a machine.
