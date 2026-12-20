from pathlib import Path as P
import json,base64
r=lambda f:P(f).read_text()
def mod(f):return 'data:text/javascript;base64,'+base64.b64encode(r(f).encode()).decode()
s=r('page').replace('IMPORTMAP',json.dumps(dict(imports={'three':mod('three.module.min.js'),'core':mod('three.core.min.js')}))).replace('GROUND_DATA',r('ground.json'))
P('Sky-S11.html').write_text(s+r('world.js')+r('nav.js')+'</script></html>')
