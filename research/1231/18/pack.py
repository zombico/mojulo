"""Return the exported assets unchanged. Include the editable sources and measurements."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import json,hashlib,sys
root,out=map(Path,sys.argv[1:])
here=Path(__file__).resolve().parent
v=json.loads((here/'results.json').read_text())
names={'game':'Orchard-Night','device':'The-Reduction','science':'The-Long-Second',
       'architecture':'The-Night-Archive','animation':'The-Turning-Beacon'}
guide="""1231 × 18   /   The Unfamiliar World

The-Long-Second/study.html         Open directly. Select Compare and Play.
The-Night-Archive/world.html       Open directly. Choose Walk, then use WASD and the mouse. Escape releases the pointer.
The-Turning-Beacon/motion.mp4      Play the four-second silent turntable. The folder includes the original SVG and recipe.
The-Reduction/model.stl            Two meshed gears in millimetres. The recipe carries the joint rules. STL holds static geometry.
Orchard-Night/game.html            Serve the entire Orchard-Night folder on localhost. Direct file opening cannot load its assets.

To play Orchard Night, open Terminal in the unpacked folder and run

    python3 -m http.server 8080 --bind 127.0.0.1 --directory Orchard-Night

Then open http://127.0.0.1:8080/game.html and select Play. W and S walk, A and D turn, I opens the bag.
The flag ends the run even with an empty bag. Stop the server with Control-C.

Evidence/results.json includes every authoring request and measurements. Evidence/briefs.json contains the original brief for each run.
The room is the final revision. The two runs of the game used the same files. Neither the gear pair nor its load capacity was physically tested.
"""
with ZipFile(out,'w',compression=ZIP_DEFLATED,compresslevel=6) as z:
    z.writestr('START-HERE.txt',guide)
    for k,files in v['files'].items():
        for path,h in files.items():
            f=root/k/'state/data/outcomes'/path
            assert f.is_file() and hashlib.sha256(f.read_bytes()).hexdigest()==h
            z.write(f,names[k]+'/'+path.split('/',1)[1])
    for n in ['results.json','briefs.json']:z.write(here/n,'Evidence/'+n)
with ZipFile(out) as z:
    assert z.testzip() is None and len(set(z.namelist()))==len(z.namelist())
    assert all(not p.startswith('/') and '..' not in Path(p).parts for p in z.namelist())
    print(out.name,out.stat().st_size,len(z.namelist()))
