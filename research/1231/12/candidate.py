"""Package the same private candidate as 09 with both orientation entry points."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'09'))
import build
build.VERSION='4.0.0-rc.4.1231.6'
build.KIT='Mojulo-'+build.VERSION
build.CORE+=('lib/mcp/machine-guide.js','lib/mcp/routing-cards/prime-world.md',
             'lib/mcp/tools/context.js','lib/mcp/tools/create-character.js',
             'lib/mcp/tools/prime-world.js','scripts/mcp-cli.mjs')
build.CORE+=tuple('lib/prime-world/'+name+'.mjs' for name in
    ('faculties','witness','agent','recipes','refresh','inherit','lineage','manual','evidence'))
build.build(*map(Path,sys.argv[1:]))
