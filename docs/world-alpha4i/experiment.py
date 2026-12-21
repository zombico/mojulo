from world import timeline,sites,districts,actions,local,json,src
from resolver import Desk,questions,choices,feasible,scope_of
import random,statistics
# Only the simulated creator and evaluator read these orders.
truth={'0.0':'TFVG','0.1':'VFTG','1.0':'GFVT','2.0':'VGTF','2.1':'FGTV','2.2':'VGTF'}
def reference(s,known,mode):
    rows=[]
    for i in range(s['limit']):
        r=local(i,s['facts'].__getitem__)
        k=scope_of(r['scope'],mode)
        rows.append(dict(**r,key=k,options=choices(r['eligible'],feasible(known.get(k,[])))))
    return rows
def run(stream,mode,seed=0,cap=31):
    d=Desk(mode); rng=random.Random(seed)
    metrics=dict(contests=0,correct=0,wrong=0,open=0,questions=0,blocked=0,required=0,sites=0,settledByReplies=0)
    history=[]
    for s in stream:
        tick=s['t']
        before=d.visits;old=d.ranks
        rows=d.inspect(s)
        assert rows==reference(s,d.known,mode)
        candidates=questions(rows,d.known)
        q=None
        opened=sum(len(r['options'])>1 for r in rows)
        if candidates and mode!='abstain' and metrics['questions']<cap:
            if mode=='random':q=rng.choice(candidates)
            elif mode=='first':q=min(candidates,key=lambda v:(v['site'],v['pair']))
            else:q=candidates[0]
            scope=rows[q['site']]['scope']
            reply=min(q['pair'],key=truth[scope].index)
            d.respond(q,reply)
            q=dict(**q,reply=reply,scope=scope)
            metrics['questions']+=1
            rows=d.inspect(s)
            assert rows==reference(s,d.known,mode)
        metrics['settledByReplies']+=opened-sum(len(r['options'])>1 for r in rows)
        for r in rows:
            e=r['eligible'];opt=r['options']
            metrics['sites']+=1
            metrics['blocked']+=r['floor']=='unknown'
            metrics['required']+=r['floor']=='required'
            if len(e)>1:
                metrics['contests']+=1
                winner=min(e,key=truth[r['scope']].index)
                metrics['open' if len(opt)>1 else 'correct' if opt==winner else 'wrong']+=1
        history.append(dict(question=q,rows=rows,read=[sorted(d.deps[i]) for i in range(s['limit'])],
                            visits=d.visits-before,ranks=d.ranks-old))
    return dict(**metrics,visits=d.visits,ranks=d.ranks),history

def main():
    events=timeline()
    summary={};history={}
    for m in ['global','district','abstain','first','reach']:
        summary[m],history[m]=run(events,m)
    samples=[run(events,'random',seed)[0] for seed in range(100)]
    summary['randomMean']={k:statistics.mean(s[k] for s in samples) for k in samples[0]}
    budget={str(n):{m:run(events,m,cap=n)[0] for m in ['first','reach']} for n in (4,8,12)}
    print(json.dumps(summary,indent=1));print([(k,[x['correct'] for x in v.values()]) for k,v in budget.items()])
    (src/'results.json').write_text(json.dumps(dict(summary=summary,budget=budget,transcript=[dict(t=i,**v['question']) for i,v in enumerate(history['reach']) if v['question']]),indent=1)+'\n')
    return dict(events=events,history=history,summary=summary,sites=sites,districts=districts,actions=actions,truth=truth)
if __name__=='__main__':main()
