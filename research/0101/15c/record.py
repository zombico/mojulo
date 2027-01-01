"""Reduce meter output to replayable requests, timing, byte counts and digests."""
import hashlib, json, sys
from pathlib import Path
def digest(reply):
    return hashlib.sha256(json.dumps(reply, ensure_ascii=False, separators=(',',':')).encode()).hexdigest()
def record(folder):
    state=json.loads((Path(folder)/'visit.json').read_text())
    events=state['stages'][:1]+state['steps'][:3]+state['stages'][1:]+state['steps'][3:]
    assert len(state['stages'])==2 and 4<=len(state['steps'])<=6
    result=[]
    for i, event in enumerate(events):
        row={k:event[k] for k in ['peakKiB','ms','output']}
        row['request']=event.get('request')
        row['digest']=digest(event['reply'])
        row['elapsedMs']=round((event['started']-events[0 if i<4 else 4]['started'])/1e6)+events[0 if i<4 else 4]['ms']
        result.append(row)
    return dict(mode=state['mode'],events=result,saved=state['steps'][-1]['reply'])
if __name__=='__main__':
    print(json.dumps([record(folder) for folder in sys.argv[1:]],indent=2))
