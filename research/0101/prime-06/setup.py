"""Reuse Prime 04's budget and ports with independent empty homes."""
import json, shutil, sys
from pathlib import Path
here = Path(__file__).resolve().parent
old = here.parent/'prime-04'
work, kit = (Path(v).resolve() for v in sys.argv[1:3])
before = '--before' in sys.argv
work.mkdir(parents=True)
for f in ['retry.mjs','CLI.txt','MCP.txt']:
    shutil.copy(old/f,work/f)
shutil.copy(here/'brief.txt',work)
wrapper = (old/'visit.py').read_text().splitlines()
(work/'visit.py').write_text('\n'.join(line.replace('those and returned files','returned files')
    for line in wrapper if 'Your handoff from the previous artist' not in line)+'\n')
if before:
    arms = {'61':['current','CLI'],'62':['current','MCP']}
else:
    arms = {'63':['current','CLI'],'64':['current','MCP']}
    source = (kit/'lib/mcp/server.js').read_text().splitlines()
    flight, = [s for s in source if s.startswith('- Flight · get_game_vocab')]
    for port in ['CLI','MCP']:
        intro=work/(port+'.txt')
        intro.write_text(intro.read_text().replace('- Ground ·',flight+'\n- Ground ·'))
(work/'config.json').write_text(json.dumps(dict(arms=arms,current=str(kit),browser='')))
for slot in arms:
    (work/slot).mkdir()
