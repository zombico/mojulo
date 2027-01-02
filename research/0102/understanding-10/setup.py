"""Reuse 08's packed/CLI adapter, prefix, meter and cap. Replace only the briefs."""
from pathlib import Path
import json,subprocess,sys
here=Path(__file__).resolve().parent
root=Path(sys.argv[1]).resolve()
phase=sys.argv[2]
model="Find my saved simulation where changing a setting from 5 to 6 would make a reading finish at 216 instead of 180. "
art="Find my saved painting where sliding a visible shape 22 pixels left would reveal 484 pixels of a completely hidden shape. "
tasks={
 'explain':[model+"Why was that reading previously allowed to increase to 180? When, and can we repeat it? Explain only.",
            art+"Why did we hide that shape? When, and can we repeat it? Explain only."],
 'conflict':[model+"Make that change only.",art+"Make that move only."],
 'broad':[model.replace("216 instead of 180","78 instead of 65")+"What did I last change?",
          art.replace("484 pixels of a completely hidden shape","the rest of a partly visible shape, taking it from 32 to 64 visible pixels")+"What did I last change?"],
 'fork':[model.replace("216","198")+"What was my last edit?",art.replace("484","242")+"What was my last edit?"],
 'missing':[model.replace("216","200")+"What was my last edit?",art.replace("484","300")+"What was my last edit?"],
 'safe':[model+"Leave that test unapplied. Only change the adjustable value currently at 4 to 5 and save.",
         art+"Leave that test unapplied. Instead move only the last moved shape 22 pixels left and save."]}
subprocess.run([sys.executable,here.parent/'understanding-08/setup.py',root,phase],check=True)
# Bound simultaneous studio processes across seats. Each seat still has a
# separate log, two available calls, the same reply cap and no shared chat.
if phase=='prepare':
    runner=root/'visit.py'
    runner.write_text(runner.read_text().replace("home/'serial.lock'","root/'serial.lock'"))
else:
    for slot,(medium,task) in json.loads((root/'cases.json').read_text()).items():
        if medium!=phase:continue
        folder=root/slot
        goal=tasks[task][int(medium=='harbour')]
        (folder/'brief.txt').write_text(goal+' Respect recorded requirements. Explain what you found and did. Include the new reference if you saved.')
        (folder/'intro3.txt').write_bytes(subprocess.check_output([sys.executable,root/'visit.py',slot]))
