"""Charge the first of six calls for the unedited brief in the routed arm."""
from pathlib import Path
import sys,json,subprocess
folder=Path(sys.argv[1]).resolve()/'focus'
for i in map(int,sys.argv[2:]):
    log=folder/'logs'/str(i)
    assert not (log/'calls.json').exists()
    visit=[sys.executable,'visit.py',str(i)]
    subprocess.run(visit,cwd=folder,stdout=subprocess.DEVNULL,check=True)
    text=(folder/'homes'/str(i)/'brief.txt').read_text()
    cmd=['mojulo','call','forward_context','--json'] if i%2 else ['call','forward_context']
    subprocess.run(visit+cmd+[json.dumps({'intent':text})],cwd=folder,check=True)
