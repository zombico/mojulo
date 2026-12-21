"""Exploratory temporal faults. Use real frames, holding back a specific beat."""
from run import source,images,read,measure,step,json,Path,sys
def stress(d):
    ref=images(d,0)
    rules=read('concerns.json')
    result={}
    for name,target,donor in [('stalls',0,1),('signal',1,0),('answer',2,1)]:
        fault=dict(ref)
        for v in ('market','span','cut'):
            fault[v+str(target)]=ref[v+str(donor)]
        rows={}
        for policy in ('optimistic','hold','explicit'):
            state={}
            history=[]
            for i,(img,missing) in enumerate([(ref,[]),(fault,[]),(fault,['market','cut','span']),
                    (fault,[]),(ref,['market','cut','span']),(ref,[]),(fault,[])]):
                state=step(state,rules,i,'relief',measure(rules,ref,img,missing),policy)
                history.append(state)
            rows[policy]=history
        result[name]={}
        for policy,h in rows.items():
            ids=[k for k,x in h[1]['duties'].items() if x['episode']]
            result[name][policy]=dict(opened=ids,
                false_retirements=[[i,k] for i in (2,4) for k in ids if h[i-1]['duties'][k]['episode'] and not h[i]['duties'][k]['episode']],
                unmarked=sum(h[i]['duties'][k]['status']!='unknown' for i in (2,4) for k in ids),
                released=[k for k in ids if not h[5]['duties'][k]['episode']],
                reactivated=[k for k in ids if h[6]['duties'][k]['episode']==k+'@6'])
    return result
if __name__=='__main__':
    result=stress(source(sys.argv[1]))
    print(result)
    Path('stress.json').write_text(json.dumps(result,indent=1)+'\n')
