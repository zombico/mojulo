# Quarter-turn cover fitting

Physical prototype, simulation only. Test fit and stability independently. This removable latch has axial play, a loose gravity pin and no seal or preload. It has no rated load, security or safety function.

With manifold-3d installed, save a request such as

    {"units":"mm","width":88,"depth":76,"cover":3,"clearance":0.30,"play":0.6,"material":"pla","pushN":1,"friction":0.35,"ballastGrams":300}

Then run

    mojulo script print-latch request.json parts
    mojulo script print-bed parts/bed.json full
    mojulo script print-bed parts/trial.json fit

Each output directory must be new. Use node scripts/mcp-stdio.mjs in place of mojulo from the control checkout. The default bed is 200 × 200 × 200 mm. Pass bed as an XYZ array in the request to change it.

## Mechanical interfaces

The receiver has a circular shaft relief intersecting a rectangular entry slot. The flat T-shaped knob prints sideways so that the handle, square shaft and crossbar lie in the same layers. Turn the inserted crossbar 90 degrees under the receiver. Two bosses limit forward travel and a removable anti-rotation pin obstructs reverse travel. The cover’s two locating pegs mate with one round hole and one relieved hole in the receiver, allowing some variation in centre spacing. The knob does not compress the panel stack.

Cover thickness accepts 2–8 mm, play 0.2–1.2 mm and clearance 0.15–0.5 mm per side. Receiver width must be at least 80 mm and depth at least 60 mm. The default feet have four nominal 4.6 mm through holes on 76 × 64 mm centres. For custom dimensions subtract 12 mm from each outside dimension for the hole spacing. No hardware is supplied or modelled.

quarterTurn returns receiver, cover, knob and pin plus a gauge builder. The assembly origin is the receiver mating face. Positive Z points down. Local geometry already has the print orientation. To assemble, rotate the knob about X by −90 degrees and then about Z by +90 degrees to lock. The plate transforms are independent of these operations.

checkLatch replays the nominal motion on reloaded STLs. It samples insertion every 0.5 mm and rotation every 2 degrees. The report gives worst sampled interference in cubic millimetres, with a 0.00001 mm³ numerical tolerance. Virtual overtravel checks include 0.2 mm beyond axial play, lifting the cover 0.2 mm into the grip, turning to 96 degrees against the stop and returning to 78 degrees against the seated pin. Positive overlap here means contact would oppose movement. These probes do not determine force, wear, flex, off-axis motion or the effects of dimensional error.

## Stability

solidCentroid integrates signed tetrahedra. stability combines masses and computes signed distance from the projected centre of mass to the nearest edge of the convex hull of the supplied contact points. The distance is negative outside. The tip threshold is weight times this margin divided by the height of a horizontal force. Slide threshold is weight times the assumed static friction coefficient. These are separate idealized onset checks. Whichever is lower may occur first. The calculation excludes knob torque, dynamic loading, rocking, mount strength and changes in contact. Measured component masses and support points can be passed directly to stability.

The default calculation uses uniform solid density from Mojulo's FDM material table. The optional ballastGrams comparison assumes mass rigidly coupled at the footprint centre at desk height with no change to the lever arm, feet or friction. It adds no geometry. Measured mass, friction and flatness supersede the example assumptions.
