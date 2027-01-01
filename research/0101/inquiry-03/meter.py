"""Aggregate shell budgets. Counts captured stdout and stderr before wrapper footers."""
import json
from pathlib import Path

def measure():
    totals={}
    for arm in 'ab':
        turns=[]
        for t,(calls,sent,returned) in enumerate([(14,18000,15000),(9,10000,11500),(9,10000,11500)],1):
            rows=(Path(__file__).resolve().parent/'meter'/arm/f'turn{t}.jsonl').read_text().splitlines()
            entries=list(map(json.loads,rows))
            total={k:sum(e[k] for e in entries) for k in ('calls','sent','returned')}
            assert total['calls']<=calls and total['sent']<=sent and total['returned']<=returned
            turns.append(total)
        totals[arm]=turns
    return totals

if __name__=='__main__':
    for arm,results in measure().items():
        print(arm,results, {k:sum(t[k] for t in results) for k in results[0]})
