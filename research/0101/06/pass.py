"""Pass only the author's note to the second visitor. Freeze the original DB for audit."""
import sys,sqlite3,shutil
from pathlib import Path
root=Path(sys.argv[1]).resolve()
note=root/'author/handoff.txt'
assert note.read_text().strip()
target=root/'successor/handoff.txt'
assert not target.exists()
db=root/'home/state/data/mojulo-lite.db'
src=sqlite3.connect(db.as_uri()+'?mode=ro',uri=True)
out=sqlite3.connect(root/'authored.sqlite')
src.backup(out)
src.close()
out.close()
shutil.copy2(note,target)
