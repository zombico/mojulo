# Mojulo World Engine · Bellwater 0.1

[Consolidation handoff](HANDOFF.md) · [Research baseline](../MOJULO-4.md)
A local research runtime consolidated from Benevolent Shrine 35–41. The world persists in SQLite. A single resident Stand proposes a change. The local host can approve it after checking the physical screen. Run with Python 3.11+ including SQLite and Node.js 22+ on PATH. All dependencies and geometry are local. No package install or network is needed.

## Start here

Extract the ZIP, open its directory and run these commands in a writable working directory.

    python world.py
    python world.py catalog
    python world.py --session 1 review private

The first command boots Bellwater once. On subsequent starts it reports the current state and command list. A new world starts at revision 0, session 1, with screen 000000010101. The first private review should propose 000200111121. For this crosswind, intercepted rain paths change from [91, 103, 117] to [117, 117, 117]. Clear sightlines drop from 1,320 to 1,080. Blocked direct speech paths rise from 12 to 160 out of 234. The model measures intersections. It cannot establish real privacy or audibility.

The review leaves the screen unchanged. To approve it, replace TICKET below with the exact ticket in the response. Use decline instead of publish to discard the proposal.

    python world.py --session 1 --host bellwater.db.host publish TICKET
    python world.py status
    python world.py log

The default database is bellwater.db in the working directory. Use --db PATH before the command for a separate world. First boot also creates PATH.host exclusively. Keep it with the trusted supervisor and out of source control. No state file or key is distributed. A session number rejects stale commands. It does not authenticate a person. This prototype assumes trusted local code and filesystem access. Do not expose the CLI or the database to untrusted clients.

## Pass the world on

    python world.py --session 1 install harbourwatch 30 35 35 0
    python world.py --session 1 --host bellwater.db.host handoff
    python world.py catalog
    python world.py --session 2 review harbourwatch

The weights, in order, apply to weakest rain direction, clear view, open speech paths and blocked speech paths. Weights must be nonnegative and total 100. A named goal extends the ranking policy over existing instruments. A handoff invalidates the old generation and pending ticket. It preserves the current world, history, review program and installed goals. The host file belongs to the supervisor and need not travel with the new wielder.

## Reproduce the paging boundary

In a fresh directory or using --db lab.db on every command, run the following with the appropriate host filename.

    python world.py
    python world.py --session 1 --host bellwater.db.host weather 1.9 31.63 0.014
    python world.py --session 1 review listen 8
    python world.py --session 1 review listen 16
    python world.py --session 1 --host bellwater.db.host weather 2.937 -50.25 0.122
    python world.py --session 1 review listen

The first review runs out of evidence, the second finds a qualifying screen, and the last proves the available components cannot meet the floor. A changed weather event cancels any pending ticket. Reissuing an identical request returns the previous receipt with zero new candidate checks. A new budget starts a new review. Within one review each additional page only checks new candidates.

The weather parameters are horizontal travel per unit descent from 0.55 to 3.3, incident bearing offset from −54 to 54 degrees, and speech-source height offset from −0.32 to 0.32 metres. The fixture has twelve horizontal slots. Each code reads from bottom to top, with 0 for a gap, 1 for a projecting fin and 2 for a flat plank.

## Run the acceptance tests

    python verify.py
    python regression.py

Run without Python optimization. verify.py launches separate processes against a temporary database, including two competing publishers. regression.py regenerates the measurements for 160 weather conditions and compares status, checked count, screen, measured paths and proof with the 480 archived searches. It tests candidate selection before the live incumbent comparison. Neither script alters a user world.

See Mojulo-World-Engine-0.1.md for interfaces, measurements and integration limits.
