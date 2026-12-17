import sys,json
from pathlib import Path
here=Path(__file__).resolve().parent
lib=here.parents[2]/'lib/graph/effects'
out=Path(sys.argv[1])
brush=(lib/'rbrush-form.js').read_text().replace("import { taijiOrbit } from './taiji-field.js';",'')
orbit=(lib/'taiji-field.js').read_text().split('export const TAIJI_WGSL')[0]
page=(here/'page.html').read_text()
for tag,value in dict(brush=orbit+brush,refs=(out/'masks.json').read_text()).items():
    page=page.replace('/*'+tag+'*/',value)
(out/'RBrush-Forms.html').write_text(page)
