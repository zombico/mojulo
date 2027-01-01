"""One metered shell per arm. Invoke by absolute path with shell source on stdin."""
from pathlib import Path
import json, subprocess, sys, time

base = Path(__file__).resolve().parent
turn = int((base/'turn').read_text())
caps = [(14,18000,15000),(9,10000,11500),(9,10000,11500)][turn-1]
log = base/('turn%d.jsonl'%turn)
history = [json.loads(line) for line in log.read_text().splitlines()] if log.exists() else []
left = [n-sum(item[key] for item in history) for n,key in zip(caps,['calls','sent','returned'])]
cmd = sys.stdin.buffer.read()
if left[0]<=0 or len(cmd)>left[1]:
    print('Rejected. Remaining calls / send bytes / return bytes:',*left)
    sys.exit(1)
start = time.monotonic()
try:
    result = subprocess.run(['bash','-c',cmd],cwd=base/'desk',stdout=subprocess.PIPE,
                            stderr=subprocess.STDOUT,timeout=45)
    data, code = result.stdout,result.returncode
except subprocess.TimeoutExpired as e:
    data,code=(e.output or b'')+b'\nTIMEOUT',124
returned = data[:left[2]]
with log.open('a') as f:
    f.write(json.dumps(dict(calls=1,sent=len(cmd),returned=len(returned),code=code,
                            elapsed=round(time.monotonic()-start,3)))+'\n')
sys.stdout.buffer.write(returned)
print('\nexit',code,'| left calls / send bytes / return bytes:',left[0]-1,left[1]-len(cmd),left[2]-len(returned))
