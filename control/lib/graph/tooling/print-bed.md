# Compose parts and plan a printer bed

This is an explicit print study. Simulation and recommendations only. Review your own slice and test your material, joint clearance and assembly before use. No machine commands are emitted. Ordinary solid creation and mould layouts are unchanged.

From the control directory with manifold-3d installed, run

    node scripts/drawing-stencil.mjs study
    node scripts/mcp-stdio.mjs script print-bed study/request.json study/job

The packaged equivalent for an existing request is `mojulo script print-bed request.json NEW_DIRECTORY`. Source paths are relative to the request. The output directory must be new.

    {"source":"stencil.stl","units":"mm","bed":[200,200,200],"margin":5,"gap":4,"clearance":0.22}

Supply a connected, closed, outward-facing STL in mm, Z up. An optional sha256 pins the input. The default 1 mm station step, 7 mm reach, 7 mm neck, 12 mm head, 2 mm land and 0.22 mm clearance are editable via step, reach, neck, head, land and clearance. The clearance offsets each sloping flank normally and extends the socket tip. The straight butt faces touch nominally. These defaults are trial values. Extra keepOut intervals such as [[80,95]] reserve positions along the longer XY axis measured from its minimum. The model is never scaled.

For an existing parts graph, place a second request beside the first and run the command again with a fresh output directory.

    {"design":"job/design.json","units":"mm","bed":[190,140,190],"margin":5,"gap":4}

The design uses version 1 parts and instances from the mould workflow. STL references resolve relative to the design. Existing parts must already fit individually. The new print layout preserves assembly placements and joint IDs. Each part definition has one STL. Each instance appears in a plate 3MF. See design.json for transforms (mm and yaw in degrees), one-based plate IDs and XY bounds. Use composeParts with a layout to materialize its transforms and group by plate before displaying a multi-plate print. The report includes input hashes, counts, and for automatic splits, protected spans and volume checks.

## What the solver does

- For flat stock, project feature walls onto the long axis. Look for a continuous solid band across the full width and thickness. Dynamic programming minimizes piece count, then squared lengths on the permitted grid. The search includes the projecting tab length and clearance. Curved edges, ribs and bevels can eliminate feasible stations. A failed search stops the export.
- Cut each seam with two through dovetails. Insert along negative Z, from the last part back to the first. These joints register pieces in plane and allow lifting apart. They have no vertical retention. Check for interference from first-layer spread and shrinkage. There is no load, strength or durability prediction.
- Reassemble using the original world coordinates. Reject disconnected pieces, overlap, extra material or unexplained missing volume. Reopen each exported STL. These digital checks cannot establish physical fit.
- Pack rectangular footprints at 0 or 90 degrees with edge margin and part gap. The best of six greedy runs wins by plate count. Holes remain reserved. This does not optimize diagonal placement, arbitrary orientations, seams across two axes, support, travel or brim clearance. Allow extra room for printer exclusions and adhesion features.

## Stencil regression

The 432 × 54 × 3.2 mm reference has 33 openings. Equal cuts at 144 and 288 cross circles. The solver chooses 117 and 261. The three pieces including tabs measure 124, 151 and 171 mm along X. All fit one 200 mm square plate. Repacking onto 190 × 140 mm uses two plates. Preserve the 3MF placements when opening the job in a slicer.

## Raised parts on a continuous base

For a Z-up organizer with a known base thickness, run

    node scripts/desk-organizer.mjs desk
    node scripts/mcp-stdio.mjs script print-bed desk/request.json desk/job

    {"source":"organizer.stl","units":"mm","floor":3.2,"bed":[200,200,200],"clearance":0.22,"connectors":["dovetail","puzzle"]}

The explicit floor thickness selects the raised-base algorithm. The two connectors apply to seams normal to X and Y respectively. The default pair is shown above. Use keepOutXY with a list per axis, for example [[[75,89]],[]], to reserve a band. Distances are from the model minimum. Use a continuous base and reserve any recessed or sensitive areas yourself. This mode protects connected features above the declared floor by their bounding boxes. It does not infer hidden cavities, stress concentrations or functional surfaces.

For each bed orientation the solver searches independent full-length grid cuts. It selects the grid with fewer cells and checks material at the key locations, part connectivity, removed volume and reassembly. A failed key site stops the job. Alternative local seams and arbitrary 3D partitions are outside this search. Narrow cells can fail even if a different cut pattern would work.

The receiving side goes down first. The assembly order follows the dependency graph, with disjoint XY projections required throughout vertical insertion. The CLI repeats this check on reloaded STL geometry. Projection is conservative and may reject interleaving parts. It ignores flex, friction, tolerances, hands, fixtures and lateral approach. Vertical removal is possible. Independently test before use.

The 304 × 242 × 82 mm organizer yields four parts on four plates. The cuts at X 162 and Y 129 leave the raised features intact. The final corner engages both types of connector.
