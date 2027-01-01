"""Copy the actual interrupted MCP handoff into a third, isolated CLI study."""
from pathlib import Path
import shutil,sys
base=Path(sys.argv[1]).resolve()
failed=base/'run/west'
trial=base/'repair'
trial.mkdir()
(trial/'kit').symlink_to(base/'kit2/kit',target_is_directory=True)
shutil.copy2(failed/'visit.py',trial/'visit.py')
shutil.copytree(failed/'home',trial/'home')
d=trial/'successor'
d.mkdir()
for name in ['handoff.txt','watch.json','quay.json']:
    shutil.copy2(failed/'author'/name,d/name)
(d/'brief.txt').write_text("""Recover the unfinished commission in this studio using the two existing designs and supplied original materials. Keep Archive and all unrelated artwork untouched. Working should follow the calculation. Now change the watch from six to four turns per person counting from dawn. Show turn ten. Use #1555ff for Ren, #f33532 for Bea. I authorize saving the missing relationship on Working after review and making the requested schedule change. Don't repaint by hand or create replacement designs. Export both as offline HTML and inspect their opening pictures. No game turns. Explain your result in everyday words.""")
