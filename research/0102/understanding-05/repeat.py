"""Retest only the last turn. Same studio, fresh wrapper logs and operators."""
from pathlib import Path
import json
import shutil
import sys

original, root, kit = [Path(s).resolve() for s in sys.argv[1:]]
root.mkdir()
for name in ['MCP.txt','CLI.txt','retry.mjs']:
    shutil.copy(original/name,root/name)
config=json.loads((original/'config.json').read_text())
config.update(install=str(kit),studio=str(original))
(root/'config.json').write_text(json.dumps(config))
s=(original/'visit.py').read_text()
# Keep the original absolute paths and store all new logs in root.
s=s.replace('env=dict(os.environ)', "studio=Path(cfg['studio'])/slot\nenv=dict(os.environ)")
s=s.replace('str(home)', 'str(studio)').replace("str(home/'game.sqlite')","str(studio/'game.sqlite')")
s=s.replace("str(home/'art')","str(studio/'art')").replace('cwd=home','cwd=studio')
(root/'visit.py').write_text(s)
for seat in ('1','2'):
    src,dst=original/seat,root/seat
    dst.mkdir()
    log=json.loads((src/'log.json').read_text())
    paid=[c for c in log if c['turn']<3]
    if len(paid)!=4 or any(c['exit'] for c in paid):
        raise ValueError('Expected four paid operations and two completed saves')
    (dst/'log.json').write_text(json.dumps(paid,indent=2))
    for name in ['turn','brief.txt','intro1.txt','intro2.txt','intro3.txt','seed-reply1.txt','before.json',
                 'reply1.txt','reply2.txt','reply3.txt','reply4.txt']:
        shutil.copy(src/name,dst/name)
