from run import read,source,sys,json,src,Path
data=source(sys.argv[1])
timeline=read('timeline.json')
keys={str(t[0]):data['rows'][t[0]]['keys'] for t in timeline}
pool={k:data['pool'][k] for group in keys.values() for k in group}
payload=dict(pool=pool,frames=keys,timeline=timeline,report=json.loads(Path('results.json').read_text()),rules=read('concerns.json'),
             fork=read('transfer.json')['fork'],proposal=read('amendment.json'))
Path('Bellwater-Keeper.html').write_text((src/'viewer.html').read_text().replace('/*DATA*/',json.dumps(payload).replace('</','<\\/')))
