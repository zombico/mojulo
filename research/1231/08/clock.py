"""Record the adapter's pre/post-call file timestamps, excluding queue time."""
import json
from pathlib import Path
import sys
import time

root = Path(sys.argv[1])
seen = {}
while not (root / 'done').exists():
    for file in (root / 'logs').glob('*/calls.json'):
        try:
            calls = json.loads(file.read_text())
            stamp = file.stat().st_mtime_ns / 1e9
        except (OSError, ValueError):
            continue  # a write may be in progress
        if not calls:
            continue
        key = f'{file.parent.name}-{len(calls)}'
        span = seen.setdefault(key, {})
        if calls[-1]['exit'] is None:
            span.setdefault('start', stamp)
        elif 'end' not in span:
            span['end'] = stamp
            if 'start' in span:
                span['ms'] = round(1000 * (stamp - span['start']))
            (root / 'clock.tmp').write_text(json.dumps(seen, indent=1))
            (root / 'clock.tmp').replace(root / 'clock.json')
    time.sleep(.2)
