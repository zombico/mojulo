"""Exploratory robustness check. Keep eligibility fixed and vary creator orders."""
import experiment as e
from resolver import orders
import random,json,statistics
def main():
    original=e.truth.copy()
    rng=random.Random(671)
    events=e.timeline()
    metrics=[]
    try:
        for _ in range(100):
            e.truth.update({k:rng.choice(orders) for k in original})
            metrics.append({m:e.run(events,m)[0] for m in ('global','district','first','reach')})
    finally:e.truth.update(original)
    summary={m:{k:statistics.mean(x[m][k] for x in metrics) for k in ('correct','wrong','open','questions')} for m in metrics[0]}
    pairs=[x['reach']['correct']-x['first']['correct'] for x in metrics]
    summary['reach_vs_first']=dict(wins=sum(x>0 for x in pairs),ties=pairs.count(0),losses=sum(x<0 for x in pairs))
    print(summary)
    (e.src/'sensitivity.json').write_text(json.dumps(summary,indent=1)+'\n')
if __name__=='__main__':main()
