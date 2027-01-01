"""Use 11's transport unchanged except to retain every image returned in a call."""
from pathlib import Path
import shutil
src=Path(__file__).resolve().parents[1]/'11'
code=(src/'go.py').read_text()
code=code.replace('    img = re.search',"""    for j,name in enumerate(re.findall(r'\\[image\\]\\s+(\\S+\\.png)',text)):
        shutil.copyfile(local(name),log/f'output-{len(calls)}-{j}.png')
    img = re.search""").replace('            img = next',"""            for j,c in enumerate(p for p in parts if p['type']=='image'):
                (log/f'output-{len(calls)}-{j}.png').write_bytes(base64.b64decode(c['data']))
            img = next""")
Path('go.py').write_text(code)
shutil.copyfile(src/'coverage04.py','coverage04.py')
