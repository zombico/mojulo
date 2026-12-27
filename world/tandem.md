# Phase 34 · Cooperative logistics

Start the tandem template and wait four turns for the first repair. Three more waits prepare the material, brace it and carry it to the deck. The last wait moves the resident by one metre. Moving away breaks the shared grip. The portable player starts at turn four.

The keeper first evaluates Phase 33 solo plans. When none is feasible, two nearby inhabitants can assemble a compatible pair on the ground, brace the finished stock, then translate together and install it. Each wait spends one world turn and one keeper gas when work takes place. The resident has no separate personal gas ledger. The existing reciprocity decision is directed from the keeper toward the resident. A completed lift counts once toward help given. Preparation and bracing spend gas without earning relationship credit.

Both carriers need unobstructed grips and separate footprints. Each bears a share proportional to fitted strength. The stock uses a swept collision proxy. Duty, waking state, resources, relationship and reach are checked again before the move. An interrupted brace expires. A prepared lot remains on the floor with its identity, mass and parents.

Run from the repository root with Node 24 or later.

    TANDEM_CSV=trials.csv node world/tandem.test.mjs
    node --test world/portage.test.mjs world/detour.test.mjs world/tandem.test.mjs

The 54 cases cross three masses, three trust values, two duty states and three gas budgets. All use the same ten waits and a reserve of one. Additional tests interrupt a brace, change footing, reduce capacity, import checkpoints and vary household stock. These are deterministic cases, not estimates of population behaviour.

The fallback is authored. Ground assembly combines handling actions that are separate in the solo path. The light-load result depends on that cost difference. The solver covers one straight stride with both actors already in reach. It does not negotiate between two independently planning agents, route a team around corners or schedule a rendezvous.
