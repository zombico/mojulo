import base64
from pathlib import Path
s=Path('screen.html').read_text()
s+='\n'.join(Path(f+'.js').read_text() for f in 'kit core hall person scheduling depth surface draw controls'.split())
s=s.replace('ACTORDATA',base64.b64encode(Path('ren.bin').read_bytes()).decode())
s+='</script><!--\nAdapted from the Mojulo Groundfall body and Aphelion station research.\n'+Path('../groundfall/NOTICE').read_text()+Path('../groundfall/LICENSE').read_text()+'--></html>'
Path('Between-Two-Lights.html').write_text(s)
