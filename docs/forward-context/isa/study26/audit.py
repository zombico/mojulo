# Independent reconstruction from delivered messages, without the scheduling code.
import json, math
from engine import ENC,CAP,make,safe
def audit(trace,result,seed,speed,a):
    flows,events=make(seed)
    tok=lambda text:len(ENC.encode_ordinary(text))
    price=tok(trace[0]['standing'])
    timeline={};expected=0
    for msg in trace[1:]:
        i=tok(msg['request']);o=tok(msg['response'])
        assert (i,o)==(msg['input'],msg['output'])
        price+=i+o
        t=msg['t'];arrive=msg['arrive']
        assert t>=expected and arrive==t+math.ceil(speed*(.020+i/1000+o/100))
        expected=arrive
        reply=json.loads(msg['response'])
        if 'pump' in reply:timeline[arrive]=('a',reply['pump'])
        elif 'offset' in reply:
            for k in range(arrive,arrive+10):timeline[k]=('b',reply['offset'])
        else:
            b,e=reply['boost']
            for k in range(max(arrive,b),e):timeline[k]=('grant',0)
    assert price==result['used']<=CAP
    if result['stop']=='budget':assert result['deniedCost']+price>CAP
    level=50
    for t in range(result['seconds']+int(result['stop']=='breach')):
        q=flows[t];mode,x=timeline.get(t,('none',0))
        if a in 'CD':want=50-level-q;power=8 if mode=='grant' else 3
        elif mode=='b':want=50-level+x;power=8 if abs(x)>3 and abs(q)>3 else 3
        else:want=x;power=8 if abs(q)>3 else 3
        level+=q+sorted((-power,power,want))[1]
        assert (10<=level<=90)==(t<result['seconds'])
