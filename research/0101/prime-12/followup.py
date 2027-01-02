"""Exploratory third handoff. Keep the same build, receipts, original hints and prompts."""
from pathlib import Path
import shutil,sys,json
here=Path(__file__).resolve().parent
source,out=map(Path,sys.argv[1:3])
out.mkdir(parents=True)
for n in ['visit.py','retry.mjs','config.json','MCP.txt','CLI.txt']:
    shutil.copy(source/n,out/n)
for seat in ['1','2']:
    a,b=source/seat,out/seat
    b.mkdir()
    for p in a.glob('initial-*'):shutil.copy(p,b)
    # Model records use a directory keyed to the absolute outcomes folder.
    # Import the two exact content records under the fresh studio's root.
    import hashlib
    sub=hashlib.sha256(str((b/'art').resolve()).encode()).hexdigest()
    before=list((a/'work-v1').glob('*'))
    assert len(before)==1 and len(list(before[0].iterdir()))==2
    shutil.copytree(before[0],b/'work-v1'/sub)
    (b/'brief.txt').write_text((a/'brief.txt').read_text()+'\n'+(here/'guidance.txt').read_text().strip())
