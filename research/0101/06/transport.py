"""Repeat only failed reads on separate copies, never adding budget to a visitor."""
import json,shutil,sqlite3,sys
from pathlib import Path
from subprocess import run,DEVNULL
base=Path(sys.argv[1]).resolve()
for test,ordinal in [('second',3),('final',4)]:
    root=base/test/'east'
    log=root/'logs/2'
    calls=json.loads((log/'calls.json').read_text())
    rejected=calls[ordinal-1]
    argv=rejected['argv']
    assert rejected['exit']==1 and json.loads(argv[-1])['args']['op']=='projection'
    assert (log/f'reply-{ordinal}').read_text()=='MCP closed before replying'
    diagnostic=base/'readback'/test
    data=diagnostic/'home/state/data'
    data.mkdir(parents=True)
    (diagnostic/'kit').symlink_to((root/'kit').resolve(),target_is_directory=True)
    shutil.copy2(root/'visit.py',diagnostic/'visit.py')
    # The index was requested before the edit, the named projection after.
    source=(root/'authored.sqlite' if test=='second' else root/'home/state/data/mojulo-lite.db')
    db=sqlite3.connect(source.as_uri()+'?mode=ro',uri=True)
    copy=sqlite3.connect(data/'mojulo-lite.db')
    db.backup(copy)
    copy.close()
    db.close()
    for args in [[],argv]:
        run([sys.executable,'visit.py','2',*args],cwd=diagnostic,check=True,stdout=DEVNULL)
    reply=json.loads((diagnostic/'logs/2/reply-1').read_text())
    if test=='second': assert reply['items']==[dict(id='quaywatch',revision=1)]
    else:
        assert reply['revision']==2 and reply['observed']['value'] is True
        assert sorted(t['status'] for t in reply['targets'])==['unchanged','unchanged']
    print(test,'read recovered')
