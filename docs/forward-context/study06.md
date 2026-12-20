# Study 06 · What must survive compression?

The skill has already selected an entry. The machine now needs to recover an executable route or answer a relationship question. These require different information. This study uses the frozen 3b688c9e snapshot. It leaves the installed interface and source unchanged.

## Use the portable reader

From the unpacked folder, run with Node 24.24.0. No installation or network required.

```sh
node lookup06.mjs route weather control/lib/graph/worlds/world-scene.js
node lookup06.mjs route geocube control/lib/graph/worlds/world-scene.js
node lookup06.mjs links control/lib/graph/worlds/world-scene.js 0
node lookup06.mjs full '{"op":"recall","id":"water-contact.js"}'
```

Route takes a bare entry card key and exact target path. A null path means unreachable under the Study 02 filter. Each step gives origin, line, kind, destination and source text from the board. Links reads eight unfiltered incoming or outgoing references per page. Pass next as the offset. Full runs the Study 02 query against the complete restored board. Files are pinned references to a particular revision. The reader does not contain the referenced implementation files or execute them.

## Three graph contracts

The routing graph contains 10,693 files and 17,930 entry and import references after excluding test origins. The full inventory has 33,863 records across seven relationship kinds. The 70 entry cards each have one entry edge, landing in 24 registration files. For each card we checked all 10,692 other files, including 277,620 positive and 470,820 negative pairs in total.

| View | Retained routing edges | Changed entry distances | Changed selected paths | Missing edges on shortest paths |
|---|---:|---:|---:|---:|
| Reachability | 9,009 | 244,752 | 249,915 | 4,781 |
| Canonical | 6,311 | 0 | 0 | 2,975 |
| All shortest | 9,286 | 0 | 0 | 0 |

**Reachability.** Collapse strongly connected components, reduce the resulting directed acyclic graph transitively, then retain one real crossing per reduced edge and two rooted spanning trees within each nontrivial component, one per direction. Every vertex can travel to the representative and back. There were 23 multi-file components, the largest with 323 files. The construction preserved all 4,022,045 reachable ordered non-self pairs, checked by traversal from every file. As a subgraph it cannot introduce a new pair. Distance can increase by up to nine hops for the entry queries. This is a construction, not a globally minimum equivalent graph.

**Canonical.** For each entry s run breadth-first search in original reference order. Keep the union of first predecessor edges for every reachable destination. Each chosen edge is necessary for at least one reference path. The union is therefore minimal among subgraphs required to return those exact edge sequences. Keeping edge order preserves tie breaking including parallel edges. We checked every route by comparing predecessor edge identity and propagating any disagreement down the reference tree. This contract only covers card starts and unit hop costs.

**All shortest.** Keep edge (u,v) if some entry s has finite distance to u and d(s,v) = d(s,u) + 1. Any such edge terminates a shortest path to v. Conversely every edge on every shortest path satisfies the condition. This retains all tied shortest alternatives from entries. Longer direct references and cycles may still be absent. For shortest paths to one specific destination t the finer query is d(s,u) + 1 + d(v,t) = d(s,t), where all distances must be finite.

**Preserve the source.** Use the small view to answer only its declared questions. Direct dependencies, provenance, cross-domain links, alternate kinds and historical observations stay authoritative in source.br. The complete compact JSON round-trips byte for byte through Brotli quality 6. Storage measurements include filenames. Canonical takes 120,121 bytes compared with 203,333 for a like-for-like full routing view. The unfiltered board alone takes 314,235 bytes. Keeping both indexes adds storage. They load separately. None of these file sizes measure LLM context.

## Compressing the signal to M1

Treat the operation label as an equivalence relation over actions. Two choices share a family when their operation names agree. Replace names with local integers preserving this partition. The host still knows arguments and executes the indexed action. The driver receives the same order and the same search budget.

For a fixed supplied goal G, map each preview to 0 if rejected, 1 if accepted but G is unmet, or 2 if accepted and G holds. These preserve the exact tests the seven schedulers perform. Given identical history, they dispatch the same next batch, and by induction the entire trace is preserved. This is specific to the current M1 decision rule. A planner using moisture gradients, error explanations or uncertainty would need a richer observation.

| Response policy | Changed traces | Changed winners | Verified successes | Invalid proposals |
|---|---:|---:|---:|---:|
| Original | 0 | 0 | 1,552 | 0 |
| Only goal fields and acceptance | 0 | 0 | 1,552 | 0 |
| Three outcomes and family IDs | 0 | 0 | 1,552 | 0 |
| Count rejection as unfinished | 362 | 21 | 1,531 | 0 |
| Count unfinished as rejection | 1,036 | 535 | 1,089 | 0 |
| Erase operation groups | 288 | 39 | 1,519 | 0 |
| Ignore the second rain condition | 492 | 554 | 1,350 | 554 |

Each row reuses all 2,016 Study 05 episodes. Trace compares ordered preview batches, winner compares the proposed action sequence or abstention. The last control relaxes the local predicate, allowing the planner to switch off rain everywhere. The original objective rejects that shortcut before final grading. Results compare a deterministic controller with itself. They do not measure human or language-model comprehension.

For 14,601 previews, framing the original replies as one compact JSON array per batch takes 1,322,800 bytes. Goal fields take 465,203. An array of three-valued digits takes 37,197. Each digit packet was decoded and checked against the projected controller input. The reduction is 97.2% for reply payloads only. The host evaluates the predicate and retains full observations. Input requests, execution costs, initial action bindings, protocol definitions and transport overhead are excluded. These are byte counts, not token savings. Neither negative test establishes a universal lower bound for stateful coding.

## Reproduce

From the branch, generate the Study 05 recording using the instructions in study05.md. The portable folder includes a reduced input with the same verified simulator tables. The runner checks both the environment digest and the full original decision trace against the Study 05 reference.

```sh
node --test compression06.test.mjs
node run06.mjs /path/to/Mojulo-PCB.html /path/to/log05.json out > result06.json
diff -u study06.json result06.json
```

In the portable folder, use the included archives to recreate inputs and run the same checks.

```sh
node -e "for(const f of ['source','env05'])require('fs').writeFileSync(f+'.json',require('zlib').brotliDecompressSync(require('fs').readFileSync(f+'.br')))"
node run06.mjs source.json env05.json out > result06.json
diff -u study06.json result06.json
```
