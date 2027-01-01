"""Build an offline report from audited observations and original canvas pixels."""
from pathlib import Path
from base64 import b64encode
import hashlib,json,sys
from PIL import Image
here=Path(__file__).resolve().parent
root=Path(sys.argv[1]).resolve()
frames=json.loads((root/'flame.json').read_text())
def frame(name):
    path=root/'check'/name/'spawn.png'
    assert hashlib.sha256(Image.open(path).convert('RGB').tobytes()).hexdigest()==frames[name]['view']
    return 'data:image/png;base64,'+b64encode(path.read_bytes()).decode()
labels=['Original amber','Blue recipe','Shader test']
pictures=''.join(f'<img src="{frame(name)}" alt="{labels[i]} in the workshop" {"" if i==1 else "hidden"}>' for i,name in enumerate(frames))
report=(here/'viewer.html').read_text().replace('<!--FRAMES-->',pictures)
for key,file in [('VISITS',root/'results.json'),('BRIEFS',here/'briefs.json'),('FLAMES',root/'flame.json')]:
    report=report.replace('/*'+key+'*/null',json.dumps(json.loads(file.read_text())).replace('<',r'\u003c'))
Path(sys.argv[2]).write_text(report)
