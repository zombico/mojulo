"""After receiving turn one's report, release turn two without changing the ledger."""
from pathlib import Path
import sys,subprocess,json
root=Path(sys.argv[1]).resolve()
seat=sys.argv[2]
home=root/seat
def intro():
    return subprocess.check_output([sys.executable,'-B',root/'visit.py',seat],text=True)
calls=json.loads((home/'log.json').read_text())
assert 1<=len(calls)<=4 and all(x['turn']==1 and 'exit' in x for x in calls)
assert not (home/'second').exists()
(home/'intro1.txt').write_text(intro())
(home/'second').touch()
(home/'intro2.txt').write_text(intro())
print('Turn two ready',seat,6-len(calls),'remaining')
