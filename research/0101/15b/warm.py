"""Equal lifetime comparison. Keep each transport open for all ten requests."""
import json
import os
from pathlib import Path
import select
import subprocess
import sys
import tempfile
import time

here = Path(__file__).resolve().parent
if sys.platform != 'linux':
    sys.exit('Linux wait4 required.')
cli = Path(sys.argv[1]).resolve(strict=True)


def read(path):
    return json.loads((here / path).read_text())


def run(studio):
    with tempfile.TemporaryDirectory() as name:
        env = dict(os.environ, HOME=name, MOJULO_HOME=name, MOJULO_KEPT='off',
                   MOJULO_TOOL_PACKS='on', MOJULO_SEMANTIC_INDEX_DISABLED='1', MOJULO_UI_NO_FETCH='1')
        args = [] if studio else ['machine', 'run']
        start = time.monotonic()
        p = subprocess.Popen(['node', cli, *args], cwd=name, env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE)

        def exchange(msg):
            p.stdin.write((json.dumps(msg)+'\n').encode())
            p.stdin.flush()
            if studio and 'id' not in msg:
                return
            while True:
                if not select.select([p.stdout], [], [], 120)[0]:
                    raise TimeoutError('No response')
                reply = json.loads(p.stdout.readline())
                if not studio:
                    assert reply['status']=='ok', reply['decision']
                    return reply['result']
                if reply.get('id') == msg['id']:
                    return reply['result']

        try:
            if studio:
                exchange(dict(jsonrpc='2.0', method='initialize', id=1, params=dict(protocolVersion='2025-03-26',
                              capabilities={}, clientInfo=dict(name='wake-comparison', version='1'))))
                exchange(dict(jsonrpc='2.0', method='notifications/initialized', params={}))
            watch = read('../03/watch.json')
            jobs = [dict(model=watch['model']), dict(inherit=watch), None, read('../12/mill.json')]
            jobs += [v['args'] for v in read('../15/visit.json')]
            results, laps = [], []
            for i, job in enumerate(jobs):
                if i == 2:
                    job = dict(resume=results[1]['resume'])
                if studio:
                    res = exchange(dict(jsonrpc='2.0', method='tools/call', id=i+2,
                                   params=dict(name='pack_plan', arguments=dict(tool='run_experiment_sweep', args=job))))
                    assert not res.get('isError'), res
                    results.append(json.loads(res['content'][0]['text']))
                else:
                    results.append(exchange(job))
                laps.append(round(1000*(time.monotonic()-start)))
        except BaseException:
            p.kill()
            p.wait()
            raise
        p.stdin.close()
        _, status, usage = os.wait4(p.pid, 0)
        p.returncode = os.waitstatus_to_exitcode(status)
        assert p.returncode == 0
        return results, dict(peakMiB=round(usage.ru_maxrss/1024), firstMs=laps[0], totalMs=laps[-1],
                             nextNineMs=laps[-1]-laps[0])


report = []
for first in (True, False, True):
    runs = {mode: run(mode) for mode in (first, not first)}
    baseline, studio = runs[True]
    candidate, machine = runs[False]
    assert len(baseline) == 10 and candidate == baseline
    report.append(dict(studioFirst=first, identical=len(candidate), studio=studio, machine=machine))
    print(report[-1], flush=True)
if '--write' in sys.argv:
    (here / 'warm.json').write_text(json.dumps(report, indent=2)+'\n')
