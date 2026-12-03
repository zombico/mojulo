### Local vehicles of South-East Asia in the registry: the jeepney, the tricycle taxi, a redesigned tuk-tuk

- **Jeepney** (`jeepney`, a `transit` row): the Philippines' route jeep, a city truck kind on the hull kit
  (`road-city-truck.js`).
  - Its front is a long-nosed jeep's: a bonnet between flat-topped fenders, a chrome grille of upright slots, round lamps
    in chrome rings, a chrome bumper and its over-riders, the bonnet's ornament and the fenders' antennas.
  - Behind its split screen, a long body of facing benches. Open windows run down its sides between their pillars, with
    chrome mouldings and painted stripes along its belt and skirt.
  - Its roof runs the body's length, with its rails, its route board and its marker lamps. Its doorway is in its back,
    over a step between chrome grab rails.
  - It has its own physics class (`roads/vehicles.js`), facet traits and a class key.
- **Tricycle taxi** (`tricycle-taxi`, a `hire` row; the `tricycle` key stays the pedal cargo trike): a cycle shelf
  archetype (`tricycleTaxi`), an underbone motorcycle with a roofed sidecar cab on its right.
  - The cab is a new sidecar family (`cab`, row `sidecar-cab-tricycle`), a shell on its rails and struts:
    - its sides are closed to the belt with no door, the outer one arched over its wheel (a chrome lip on the arch);
    - the wheel stands beside the bench, level with the machine's rear axle, in a well under the bench;
    - its nose is a rounded shell falling to a chrome bumper and a pair of lamps;
    - its windscreen is raked between its pillars, with closed quarters and their windows behind;
    - its open back is the way in, over a step, past a grab rail;
    - its rounded roof, with a visor at the front, reaches across the machine over its rider and is braced to the
      machine's tail;
    - a route board sits under the roof's front.
  - It has a 14-inch sidecar wheel, a palette (`trikeRed`) and its own physics class (a `sidecar` layout). Every
    cycle law holds, its stability among them.
- **The tuk-tuk redesigned:**
  - Its cab card takes a tub: a floor pan over its frame, and sides closed to the passengers' elbows. The sides arch
    over each rear wheel, with a chrome lip and a well inside, and step down ahead of the bench to the driver's sill,
    with a chrome edge along their tops.
  - Its roof flares into a visor over the screen, with a yellow valance under its edge, chrome grab bars at the doorways
    and a rail along the bench's back.
  - `cabCanopy` reads each of these from an optional card key (`tub`, `valance`, `rails`). The cab's emission pin is
    re-pinned and the sidecar cab's added (`cycle-shelf.char.test.js`).
- **Their drivers fit.** The tricycle's roof is raised to clear its driver's head, and so is the tuk-tuk's (the shelf's
  realistic rider, astride on its own seat, grips and pegs; the e-bike's rider sits its saddle as before). A deep test
  holds a roofed machine's driver under its roof, one machine for each roof builder (a cab's canopy, a sidecar's cab),
  picked in code (`cycle-rider.deep.test.js`).
- **The machi towns park them.** Thailand's tuk-tuks, and the Philippines' tricycles and jeepneys, are now the
  registry's builds in place of hand-built box templates:
  - each is one model a town, tinted a vehicle, through geotown's `carModel` (`cycle:<archetype>`, new: the paint is
    the faces that change with the palette's paint);
  - a jeepney's collider takes its true length;
  - an apron's scooters part round a parked tuk-tuk or tricycle.
- `scripts/render-cycles.mjs` frames a machine on its longest reach (a cab's width or a roof's height), not only its
  length.
