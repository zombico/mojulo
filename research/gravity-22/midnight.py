from pathlib import Path
import json
def desk(inventory):
 return 'accepted' if 'iva' in inventory else 'missing'
def export(order):
 carry={'iva'} if any(x in order['marks'] for x in ['iva_pier','iva_door']) else set()
 return sorted(set(order['pages'])|carry)
audit={}
for r in json.loads(Path('results.json').read_text()):
 i=r['id']
 packet=json.loads(json.dumps(export(json.loads(Path(i,'order.json').read_text()))))
 actual=desk(packet) if 'desk opens' in Path(i,'report.txt').read_text() else 'closed'
 assert actual==r['desk']
 audit[i]=dict(pages=packet,midnight=actual,probeIfCalled=desk(packet))
 assert desk([p for p in packet if p!='iva'])=='missing'
Path('midnight.json').write_text(json.dumps(audit,indent=2)+'\n')
