# Study 20 · Capability registry and requirement provenance

**One shared registry now handles the water and contact catalogues.** The candidate ISA still has the same instructions. The contact provider no longer checks dependency closure itself. Both providers register a catalogue and declare their offered subset. The ISA checks each manifest and each raw BIND against the declared dependencies.

## What changes for Forward Context

Forward Context selects the domain, operations and user-required guarantees. The registry computes an explicit profile set for that selection. It never infers an outcome from the fact that a command ran.

~~~js
const intent = {
  address: "bed/1",
  revision: "0.2.0",
  operations: ["height", "patch", "load", "wait", "tick"],
  guarantees: ["retention/1"]
}
const decision = registryInstance.plan(ask({op:"DESCRIBE"}).value, intent)
if (decision.bind) {
  const receipt = ask(decision.bind)
  // Check receipt.ok and the returned world revision before acting.
}
~~~

The revision above pins the catalogue. It is independent of a live world's numeric revision. The optional budget argument adds bytes/1. Use guarantees: [] when the objective is to measure whatever happens. The calling agent owns this distinction.

| Objective | Required profiles in addition to the address |
|---|---|
| Measure water after a timed pour | clock/1, edit/1, water/1 |
| Require certified lateral transport | Same plus lateral/1 |
| Survey soil under a timed load | clock/1, contact/1, edit/1, height/1, load/1 |
| Require the specified retained depression | Same plus retention/1 and yield/1 |

Each reason records a kind, source and path. For contact/1, patch requires it directly, load requires it through load/1, and retention/1 reaches it through yield/1 and load/1. The registry retains one shortest dependency path per root. It preserves distinct sources. The complete direct edges remain in the catalogue.

When a required profile is absent, bind is null and missing names every gap. Inspect reasons[missingProfile] to explain it. A direct incomplete BIND is still rejected by the endpoint. Invalid input, an unknown operation, a conflicting registration or a mismatched catalogue throws before planning. The caller must surface that error. A missing profile is never silently discarded.

Use registryInstance.audit(description, intent, proposedProfiles) to compare an existing plan with the independently declared intent. Unjustified and omitted profiles are reported separately. These are diagnostic differences. They are not permission to weaken an objective. If the caller incorrectly declares a guarantee as necessary, the registry cannot recover the original natural-language intent.

## What was verified

- The registry checked 576 profile subsets across the two catalogues. Every one of the 512 candidate soil bindings was also submitted to the endpoint and compared with an independent membership check.
- Seven of eight archived operator plans used exactly the required set. The registry identified the sole extra yield/1 request in B's measurement plan. On the restricted manifest all four measurements retained a valid route. All four requests for retention stayed blocked.
- Study 18's recorded observations and bindings matched, including refusal at revision zero. Study 19's evidence, summary, operator results and filtered-manifest control matched the archived results. These are deterministic replays. There were no new agent trials.
- The deliberately mislabeled provider remains able to bind and fails the physical witness. Dependency checking cannot detect a false physical claim.

Shared profile dependency lists, provided facts and binding arguments must agree. Operation names and non-entailments belong to the selected catalogue. The implementation accepts one pinned revision per address in one registry instance. Load another instance when comparing versions. The legacy external-name path remains available for independent profiles without declared dependencies. Use catalogue registration whenever a profile depends on another.

## Limits and reproduction

This is a local research implementation. Planning does not certify provider honesty, runtime arguments, clock suitability, field availability, physical behavior or authority. Forward Context still checks resource limits and outcome evidence. The common registry handles required sets, not alternative-route search or natural-language compilation.

From the archive root, use Node 24.24.0 and run sh docs/forward-context/isa/study20/verify.sh. The .before files preserve the three sources referenced by the old hash manifests. The script checks them separately and runs current code against old outputs. Running the old pin commands directly against updated source will report those intentional changes.

The incremental patch targets the extracted Study-19-Operators.zip tree. It is not a standalone patch against the GitHub branch, where earlier research changes are still pending. The complete package is self-contained.
