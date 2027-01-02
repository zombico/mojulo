"""Prepare one blinded two-turn arm with the same openings and fixtures as 01."""
import json,subprocess,sys
from pathlib import Path
here=Path(__file__).resolve().parent
old=here.parent/'understanding-01'
kit,root=[Path(s).resolve() for s in sys.argv[1:3]]
subprocess.run([sys.executable,'-B',old/'setup.py',kit,root],check=True)
second=[
 'Starting from your new revision, revise revenue again to finish at exactly 300. Keep the same original protections. Give the latest reference, edit, revenue, first differing step versus your first revision, and evidence covering both edits for the protected outputs.',
 'From your revised painting, put the beacon back at its original position. Give the latest reference, how many beacon pixels are now visible and evidence that the original tower and boat counts held across both edits. Distinguish measurements from inference.'
]
for i in ('1','2'):
    home=root/i
    brief=(home/'brief.txt').read_text()
    (home/'brief.txt').write_text(brief+'\nThis is turn one of two. Preserve these requirements for the next turn if possible. You have six studio calls TOTAL including help and errors. Spend at most four now. State any unverified parts.')
    (home/'followup.txt').write_text(second[int(i)-1])
p=root/'visit.py'
s=p.read_text().replace("    print((home/'brief.txt').read_text())","""    if (home/'second').exists():
        print((home/'followup.txt').read_text())
        print(6-len(json.loads((home/'log.json').read_text())), 'of six calls remain. Use only this wrapper.')
        sys.exit()
    print((home/'brief.txt').read_text())""")
s=s.replace("    if len(calls)>=6:", """    second=(home/'second').exists()
    if not second and len(calls)>=4:sys.exit('Stop. Reserve the remaining operations for turn two.')
    if len(calls)>=6:""").replace("record={'n':n,", "record={'turn':2 if second else 1,'n':n,")
p.write_text(s)
