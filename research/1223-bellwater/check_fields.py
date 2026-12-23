if not __debug__: raise SystemExit("Run without -O")
from pathlib import Path
import json,subprocess,itertools,sys
engine=Path(sys.argv[1] if len(sys.argv)>1 else 'engine').resolve()
worker=['node',str(Path(__file__).with_name('measure.mjs')),str(engine)]
codes=['000000010101','000200111121']
def ask(cmd,**kwargs):
    return json.loads(subprocess.check_output(cmd,input=json.dumps(kwargs),text=True))
for weather in [[1.8,25,-.22],[1.8,35,-.22],[1.8,35,.21]]:
    reference=ask(['node',str(engine/'geometry/live.mjs')],weather=weather,verify=codes)
    for size in range(1,4):
        for fields in itertools.combinations(['rain','view','speech'],size):
            got=ask(worker,weather=weather,codes=codes,fields=fields)
            assert list(got)==codes
            for code,row in zip(codes,reference):
                expected=dict(rain=row[:3],view=row[3],speech=row[4])
                assert got[code]=={k:expected[k] for k in fields}
    print(weather,reference,'7 subsets pass')
for override in [dict(fields=[]),dict(fields=['other']),dict(fields=['rain','rain']),dict(codes=[]),dict(codes=[codes[0]]*2),dict(codes=['bad']),dict(weather=[4,1,0])]:
    args=dict(weather=weather,codes=codes,fields=['rain'])|override
    r=subprocess.run(worker,input=json.dumps(args),capture_output=True,text=True)
    assert r.returncode and not r.stdout
print('7 invalid requests refused')
