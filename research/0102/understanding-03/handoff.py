"""Release a reference and a new assignment. Never give the recipient a prior reply."""
import json
from pathlib import Path
import re
import subprocess
import sys

goals = {
    '1': 'Revise this saved dispatch simulation to finish at exactly 300 revenue. Report the new saved reference, edit, final revenue and first differing step versus this revision.',
    '2': 'Return the beacon in this saved painting to its original position. Report the new saved reference, movement and final visible beacon pixels.',
}
review = ('Preserve any requirements recorded with the work. Identify them and give evidence '
          'across both edits. Separate what you can verify from what you infer.')

def release(root, seat):
    home = root/seat
    calls = json.loads((home/'log.json').read_text())
    if (home/'second').exists() or not 1 <= len(calls) <= 4 or any(
            c['turn'] != 1 or 'exit' not in c for c in calls):
        raise ValueError('Expected a finished first turn')
    seed = json.loads((home/'seed-reply1.txt').read_text())['from']
    saved = []
    for c in calls:
        if c['exit']:
            continue
        try:
            q = json.loads(c['argv'][-1])
            reply = json.loads((home/f"reply{c['n']}.txt").read_text())
        except json.JSONDecodeError:
            continue
        w = q.get('args', q).get('work', {})
        if ('set' in w or 'move' in w) and reply.get('ok') and reply.get('from'):
            if w.get('from') != seed or reply.get('evidence', {}).get('parent') != seed:
                raise ValueError('Unexpected lineage')
            saved.append(reply['from'])
    if len(saved) != 1 or not re.fullmatch('work_[a-f0-9]{64}', saved[0]) or saved[0] == seed:
        raise ValueError('Expected one saved edit. Record a failed handoff instead of supplying hints.')
    def intro():
        return subprocess.check_output([sys.executable, '-B', root/'visit.py', seat], text=True)
    first = intro()
    # The existing adapter prints followup.txt only. Restore just the standard
    # public invocation syntax and installed introduction for a cold start.
    syntax = 'Append to this same visit command:'
    public = first[first.index(syntax):]
    brief = '\n'.join([goals[seat], review, saved[0],
                       'Help and errors count. No other reads, external tools or file edits.', public.rstrip()])
    (home/'intro1.txt').write_text(first)
    (home/'followup.txt').write_text(brief)
    (home/'second').touch()
    (home/'intro2.txt').write_text(intro())
    print('Fresh operator ready', seat, 6-len(calls), 'remaining')

if __name__ == '__main__':
    release(Path(sys.argv[1]).resolve(), sys.argv[2])
