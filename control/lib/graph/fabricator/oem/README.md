# Product-specific OEM libraries

Start with what the user wants to make. The directory maps a product family
to a specialist library. City names describe industrial specializations.
They make no claim about where a part was produced or who supplies it.

From control, list families or open a single one.

```sh
node scripts/studies/product/oem.mjs
node scripts/studies/product/oem.mjs rice cooker
node scripts/studies/product/oem.mjs D4 Pro
```

Agents can use Fabricator's oemDirectory() and openOemShelf(family). Resolve
natural language to a directory family or known alias before opening a shelf.
Unknown requests stay unresolved. Never search all other products as fallback.

- Lianjiang starts with one vented rice cooker. It gives the designer a
  make/buy concept graph and open review questions. It has no selected
  supplier models, certified parts, dimensions or mains electrical simulation.
- Shenzhen reuses the D4 Pro base graph and its three supplier candidates.
  The separate B2 study contains the detailed harness and carrier work.

Part IDs are local to the product. Keep the family with each ID when caching
results. A controller in one family is unrelated to a controller in another.
Shared hardware references the existing Fabricator inventory by identity.
Its provenance rules still apply. Options are unselected and excluded from
the BOM. The BOM counts concept occurrences, not approved purchases.

When adding a family, register a lazy loader, group its parts, name the shared
hardware it can use and list unresolved reviews. Keep product-specific imports
inside its module. Several families can share a city without loading each other.

## Brief the model before planning

Semantic search over routing cards supplies the entry tool and examples. The
agent chooses the family and one to three topics. The lookup itself is exact
and works without an embedding service. The host must index the new routing
cards before semantic search can discover them. A caller that already knows
the family can skip discovery.

```js
await fabricate_solid({ oem: { product: 'rice-cooker', topics: ['materials', 'tooling'] } })
await fabricate_solid({ oem: { product: 'drone', topics: ['power', 'service'] } })
```

The same read-only request is available via Fabricator's primeOem or from
control with `node scripts/studies/product/oem.mjs --brief rice-cooker materials tooling`.
Omit topics for assembly. Other options are sourcing, materials, tooling,
power, service and validation. Use the resulting sequence to focus the design,
report the failure case and identify the evidence needed for the check.
The task data is curated guidance. No checks execute as a consequence of
retrieval. The brief contains only referenced definitions and quantities.
Follow up with a separate fabrication plan once the design supplies its needs.

Keep the indexed example short. Add process knowledge inside the specialist
module and reference existing product part IDs. For example the D4 battery
study motivates checking where the unplugged lead parks, while the positions
measured in that study stay specific to that design.

Yongkang provides a cordless-drill assembly with assumed masses and unselected
modules. Run `node scripts/studies/product/oem.mjs --brief cordless-drill power service`.
The companion `--operate` command takes a canonical family name and optional
JSON settings. See the product graph README for reference scenarios.
