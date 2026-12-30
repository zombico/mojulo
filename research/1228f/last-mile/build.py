"""Repack the pinned F06A kit with tested distribution files."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'installation'))
from assemble import build

tools = ['lib/mcp/tools/'+name+'.js' for name in ('create-character','motion','prime-world')]
core = tools + ['lib/mcp/tools/animal.js','lib/mcp/server.js','lib/motion/encode-gif.js',
                'lib/graph/solid-vocab/animal.md','lib/graph/motion-vocab/camera.md',
                'lib/graph/polygonizer/manji-svg.js']
changes = {
    'mojulo': {p:'control/'+p for p in core},
    'mojulo-ui': {'standalone/'+p:'control/'+p for p in tools},
    'mojulo-world-runtime': {'world/cli.mjs':'world/cli.mjs'},
}

if __name__=='__main__':
    build(Path(sys.argv[1]), Path(sys.argv[2]), old='4.0.0-rc.3.f06a.2',
          new='4.0.0-rc.3.f06b.1', changes=changes,
          expected='1598553f7f9c7c81905862ecfec2373ecaf77e3b93c68cfb955e5db08a0e5cf8',
          note=(b'This local F06A build includes the Form updates to RC.3.',
                b'This local F06B evaluation adds animal paint, offline motion and timed work to F06A.'))
