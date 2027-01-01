"""Post-trial probe. Replay B's own submitted fallback, without editing a line."""
import json, sys
from pathlib import Path
from tempfile import TemporaryDirectory
from replay import run

out=Path(sys.argv[1])
for turn in (1,2,3):
    for month in (turn+5,turn+6):
        key=f'b{turn}-{month}-normal'
        if not (out/(key+'.json')).exists():
            continue
        with TemporaryDirectory() as tmp:
            directory=Path(tmp)
            obs=run('b',turn,month,directory,enable_cli=False)
            earlier=json.loads((out/(key+'.json')).read_text())
            same=obs['page'] and (directory/(key+'.html')).read_bytes()==(out/(key+'.html')).read_bytes()
            print(key, 'exit',obs['exit'],'equal result',obs['actual']==earlier['actual'],'identical HTML',same)
