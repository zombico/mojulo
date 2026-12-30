"""Build the local F06E verification kit from the pinned F06B archive."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "installation"))
from assemble import build

changes = {
    "mojulo": {
        path: "control/" + path for path in (
            "lib/mcp/server.js",
            "lib/mcp/tools/sketch-mint.js",
            "lib/graph/level/greybox-scene.js",
            "lib/graph/worlds/world-kinds.js",
        )
    },
    "mojulo-ui": {},
    "mojulo-world-runtime": {
        "control/lib/graph/level/greybox-scene.js": "control/lib/graph/level/greybox-scene.js",
    },
}

if __name__ == "__main__":
    build(
        Path(sys.argv[1]), Path(sys.argv[2]),
        old="4.0.0-rc.3.f06b.1", new="4.0.0-rc.3.f06e.1",
        changes=changes,
        expected="5d6e70d8e1d640d0d66e081555b325ae55c8bacf0a3a3f88afd153f4b3aed83c",
        note=(
            b"This local F06B evaluation adds animal paint, offline motion and timed work to F06A.",
            b"This local F06E evaluation includes the F06B changes and the F06C orientation, furniture validation and Walk entry fixes. Compiled dashboard assets remain from RC.3.",
        ),
    )
