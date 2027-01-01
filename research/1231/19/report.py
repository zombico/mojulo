from pathlib import Path
import sys,base64,json
root=Path(sys.argv[1])
r=json.loads((root/'results.json').read_text())
images=['lean-45','lean-1','lean-90','lean-visible-blocked','lean-visible-end','lean-visible-reopen',
        'isolated/architecture-0-0','isolated/architecture-1-0','room-0-0','room-1-0','room-2-0']
pics=['data:image/png;base64,'+base64.b64encode((root/(p+'.png')).read_bytes()).decode() for p in images]
html=Path(__file__).with_name('viewer.html').read_text()
Path(sys.argv[2]).write_text(html.replace('/*RECEIPT*/',json.dumps(r)).replace('/*IMAGES*/',json.dumps(pics)))
