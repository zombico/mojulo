# Study 20 · A virtual PCB generated from capabilities

The board takes a catalogue, an endpoint description and a structured request. It generates a graph, asks the Study 19 resolver for a minimum binding and highlights that selection. The same graph is available to a human through the offline HTML inspector and to an agent through JSON. The graph describes prerequisites. Execution order and scheduling remain open.

## Try the redundant bus

Open Mojulo-PCB-20.html. Leave the request on History + receipt. Select a profile on the left and use the orange button to remove or install it.

| Cumulative change | Minimum live set | Reason |
|---|---|---|
| Start | bus, snapshot | One supplier covers both obligations |
| Remove snapshot | bus, archive, signer | The signer consumes the archive |
| Also remove signer | bus, sensor, clock, recorder, audit | A different route can still provide both facts |
| Also remove audit | Blocked | A history remains available but no supplier can issue a receipt |
| Reset machine | bus, snapshot | Original selection returns |

The redundant bus is synthetic. Its alternatives test the resolver independently of world behavior. All changes are local hypotheses about the installed profile list. They do not modify Mojulo or create working implementations. Installing a profile in an archived configuration cannot create proof.

## Inspect an actual provider description

Choose Retaining bed, Recovering bed and Bed · false claim with residual/1 selected. The first has a passing archived test, the second lacks a required profile, and the third binds but failed its test. Mandala, Local columns and Water · false claim expose the same distinction for neighbor/1.

Study 19 supplies six recorded endpoint configurations including deliberate negative controls. Only matching, unedited requests can show archived proof. Toggling any profile clears that evidence for the edited board, even after reinstalling it. Reset reloads the saved description and its historical evidence. No provider is contacted from the HTML file.

## Coverage

For each of 63 machine and request pairs, the test switched every catalogue profile independently on and off. It found 3,254 feasible and 17,482 blocked combinations across 20,736 checks. In 74 feasible cases the minimum set differed from a feasible starting set. All 74 arose in the synthetic fixture. Removing hardware can change a selected route without changing the underlying request.

The checker walks required edges from the request, then tests installed profile subsets in dependency order using the independent Study 19 oracle. Every result matched, including exact tie-breaking and highlighted profiles. These are combinations, not independent real machines. The checker shares catalogue data and graph extraction with the application. It checks binding consistency, not the truth of providers' claims.

## Graph contract and replay

Nodes identify profiles, facts, operations, witnesses and a request. Edges go from prerequisite to consumer. Requires edges impose obligations. Provides edges are alternative suppliers. Inputs record declared relationships without inventing extra binding requirements. Operation specs preserve their raw inputs, effects and evidence. The inspector projects request wiring and profile dependencies. Export graph includes the broader catalogue, selected binding or failure reason, and evidence status.

From docs/forward-context/board20 in the archive, with Node 24, run

~~~sh
node build.mjs
node verify.mjs
node test-ui.mjs
node cli.mjs ../resolve19/bed.json ../resolve19/describe.json ../resolve19/goal.json
~~~

The CLI uses trusted catalogues and returns a graph even for a blocked request, with exit status 2. The standalone HTML bundles the included fixtures only. The program generator and resolver contain no provider-specific drawing coordinates. The layout was designed for these small catalogues.

The UI test executes the bundled script against simulated controls and checks the JSON export, profile changes, requests and reset. The two SVG diagrams were rendered separately for inspection. An optional Playwright check is included in browser.cjs. The Chromium launcher in the study environment lacked its executable, so live page layout, download behavior and pointer interaction remain unverified. The cumulative patch targets the Study 08 base. No production runtime changes were made.
