"""Prepare one visit, optionally with a copy of a closed preexisting studio."""
import json,shutil,sys,subprocess
from pathlib import Path
here=Path(__file__).resolve().parent
work,kit,browser=map(lambda x:Path(x).resolve(),sys.argv[1:4])
slot,port=sys.argv[4:6]
subprocess.run([sys.executable,'-B',here.parent/'prime-06'/'setup.py',work,kit],check=True)
(work/'config.json').write_text(json.dumps(dict(arms={slot:['current',port]},current=str(kit),browser=str(browser))))
source=(kit/'lib/mcp/server.js').read_text()
play,=[s for s in source.splitlines() if s.startswith('- Play · design_game')]
intro=work/(port+'.txt')
intro.write_text('\n'.join(play if s.startswith('- Play · design_game') else s for s in intro.read_text().split('\n')))
for directory in ['63','64']:(work/directory).rmdir()
if len(sys.argv)>6:
    shutil.copytree(sys.argv[6],work/slot,ignore=shutil.ignore_patterns('log.json','err*','reply*.txt'))
    brief=(here/'return.txt').read_text()+sys.argv[7]
else:
    (work/slot).mkdir()
    brief=(here/'first.txt').read_text()
(work/'brief.txt').write_text(brief)
