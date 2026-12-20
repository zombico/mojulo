from pathlib import Path
import base64,json
root=Path('final')
pics={key:'data:image/png;base64,'+base64.b64encode((root/(key+'.png')).read_bytes()).decode() for key,_ in json.loads((root/'gpu.json').read_text())}
assert len(pics)==12
pics["ref"]="data:image/png;base64,"+base64.b64encode((root.parent/"reference.png").read_bytes()).decode()
(root/'Earth-D13.html').write_text(Path('compare.html').read_text().replace('PICTURES_HERE',json.dumps(pics)))
