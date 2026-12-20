# Alpha 3D · One instruction, many candidate worlds

A thought moment can commission a whole search. The caller specifies the
objective once. A trusted local kernel expands and scores the candidates.
Only the shortlisted designs need the expensive check. The caller decides
whether to publish a verified proposal through the existing world owner.

This is a serial CPU reference for the virtual GPU. Workgroup width controls
partitioning. It says nothing about hardware parallelism or speedup. The
example runs one commission directly. Clock scheduling, review routing and
persistent memory remain separate.

## Replay

From the repository root with Node 24, run these commands.

```sh
node docs/world-alpha3d/bellwater.mjs
node docs/world-alpha2/verify.mjs
```

In an installed control checkout, run
`npx vitest run lib/world/workgroups.test.js`.

## Contract

[dispatch](../../control/lib/world/workgroups.js) takes an owner, a JSON
instruction and a trusted synchronous kernel. The [example](bellwater.mjs)
contains a complete instruction and its kernel.

- Version 1 supports minimum finite scalar score. The operation name versions
  the objective. The base pins world, epoch and Prime revision. The binding
  must exactly match the provider's declared inputs including revision and
  units. The provider is responsible for declaring all dependencies correctly.
- The write list contains allowed resource and field pairs. Other fields keep
  their Prime values. Reads can span the immutable snapshot. This interface
  assumes trusted code and does not sandbox providers.
- prepare receives immutable parameters and resources. It declares the exact
  count before expansion. Above the lane budget the whole request fails.
  The caller controls budgets. They bound counts, not time inside a kernel.
- expand maps a zero-based lane to edits. Each lane forks from the same base.
  evaluate receives the preview and lane. Return null for infeasibility.
  Malformed scores, exceptions and invalid edits abort dispatch.
- Each group retains the best K eligible lanes ordered by score then lane.
  A discarded lane already has K better peers in its group, so it cannot
  enter the global top K. Reduction retains at most two shortlists at once.
  The reference implementation uses insertion into small sorted lists.
- verify receives the preview and lane in rank order. False spends a finalist
  slot and advances to the next. Exhaustion or no feasible lane returns an
  undefined view and a null winner. This does not establish infeasibility
  outside the verified shortlist.
- The receipt records the instruction, counts, verification attempts and
  winning lane. The separate view is local to the owner. Publication still
  checks the complete composition and rejects stale views.

## Live Bellwater result

The commission requests 1.2, 1.8 and 2.4 square metres of newly sheltered
ground, south to north, in ochre. The kernel minimizes summed squared area
error subject to the existing market constraints. It rebuilds the S19 scene
and direct rain measurements. Local feasibility leaves 49 × 15 × 11 designs.
The three runs below repeat the same search for comparison.

| Width | Groups | Evaluated | Jointly feasible | Full scene checks | Winning lane |
|---:|---:|---:|---:|---:|---:|
| 1 | 8,085 | 8,085 | 6,651 | 1 | 4,200 |
| 64 | 127 | 8,085 | 6,651 | 1 | 4,200 |
| 127 | 64 | 8,085 | 6,651 | 1 | 4,200 |

Alpha 1 enumeration checks feasibility counts. A separate nested traversal
and full sort check the winning lane and score. Both reuse the same feasibility
rules. The full weather pass checks the incremental projection cell by cell.
The three runs share a base and publish once. The owner confirms 8,781 newly
sheltered cells, 5.47963 m² and 42.3612 litres retained on the market surface.
Replaying the original command after publication fails as stale.

The next useful measurement is how much repeated work can be removed across
lanes while keeping the same ranking, mask and publication evidence.
