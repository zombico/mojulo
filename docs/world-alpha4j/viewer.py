from packet import *
d=json.JSONDecoder().raw_decode(Path(sys.argv[1]).read_text().split('const data=')[1])[0]
payload=json.loads(Path('details.json').read_text())
payload.update(summary=json.loads((src/'results.json').read_text()),places=directory(),images=d.get('pool',d.get('images')),
               moments=[dict(name=r['event'],img=r['image']) for r in d['events']] if 'events' in d else d['moments'])
Path('Bellwater-Discovery.html').write_text((src/'viewer.html').read_text().replace('/*DATA*/',json.dumps(payload,separators=(',',':')).replace('</','<\\/')))
