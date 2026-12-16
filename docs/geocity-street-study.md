# One street, at two hours

The geocube / show: 'geocity' path can dress the storefronts encountered
along a specific walk while leaving the larger city and its walk-in shops
in charge. Coordinates are metres on GeoCity's board:

    geocity: {
      // … existing metro and evocation …
      shopWalk: {
        path: [[413, 115], [413, 190], [388, 190]],
        radius: 13,
        limit: 24,
        destination: [409.68, 148.34]
      }
    }

- The path selects nearby street-facing bays without re-rolling the building,
  the tenant behind an existing walk-in, or the facade's open/closed state.
  Labels and displays derive from the bay's lease, not separate randomness.
- Close, noninteractive display fronts are reseated on the native terrace
  under the doorway rather than the whole block's nominal median floor.
  The underlying building, sidewalk, and real entered store route do not
  reroute or acquire extra collisions.
- Near bays get readable typography and displays or shut-shop treatment.
  Middle bays get signs, and off-route bays keep stock GeoCity templates.
  This budgets the added layer, not the base city's geometry or draw calls.
- The destination selects one open near threshold on drawn pavement:
  daylight keeps its local contact shadow; dusk also adds warm spill.
  Existing kerb lamps stay in charge and unsupported pools are skipped
  instead of drawing across steps.

To render both native views from the checkout:

    cd control
    node --loader ./scripts/mcp-stdio-loader.mjs scripts/lakeshore-street-study.mjs /tmp/lakeshore

Open either HTML and choose **Approach**, **Market**, or **Turn the corner**.
The named shots have matching cameras. Clicking a camera preset releases
automatic walker follow; the Follow button restores it. This handoff
preserves default follow at startup and leaves worlds without it unchanged.
