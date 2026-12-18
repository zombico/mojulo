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
