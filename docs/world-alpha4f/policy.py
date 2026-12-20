"""The scheduling code consumes rendered cues and intent. It never sees verdicts."""
from render import desk,root,base,Image,np,json,src
from scipy.ndimage import gaussian_filter

def cues(row):
    def pixels(view,moment):
        folder=base if row['state']['geo']=='base' else base/'changes'/row['state']['geo']
        owners=np.fromfile(folder/(view+'.owner'),'uint8').reshape(540,960)
        image=np.array(Image.open(root/(row['keys'][3*desk.views.index(view)+moment]+'.webp')),dtype='f')
        return image,lambda tag:owners==desk.tags.index(tag)
    def warmth(x):return float((x[:,0]-x[:,2]).mean())
    def lum(x):return x@np.array([.28,.58,.14],'f')
    opening,market=pixels('market',0)
    answer,span=pixels('span',2)
    wide,cut=pixels('cut',0)
    m=market('south')
    grey=lum(opening)
    return dict(middle=warmth(opening[market('middle')]),weave=float(abs(grey-gaussian_filter(grey,2))[m].mean()),
        source=int(span('belfry').sum()),water=float(lum(wide[cut('river')]).mean()),
        stair=warmth(answer[span('water stair')]),bridge=float(lum(opening[market('bridge')]).mean()))

def flags(x,ref,intent):
    return sorted(k for k,v in {
        'cloth':x['middle']<ref['middle']-45,
        'signal':x['source']<.5*ref['source'],
        'water':x['water']>ref['water']+24,
        'weave':x['weave']>1.5*ref['weave'],
        'stair':x['stair']<ref['stair']-60,
        'bridge':x['bridge']>ref['bridge']+45,
        'commission':intent!='relief'
    }.items() if v)

def snapshot(row):
    return tuple(row['keys']),row['state']['intent']

def publish(staged,current,confirm):
    if snapshot(staged)==snapshot(current):return staged
    if snapshot(current)==snapshot(confirm):return current
    return None

def schedule(rows,check=True):
    ref=cues(rows[0])
    last=rows[0]
    previous=[]
    decisions=[]
    for now in rows[1:]:
        # A staged read may be overtaken by an edit before publication.
        staged=rows[now['t']-1] if now['t'] in (17,30) else now
        r=publish(staged,now,now) if check else staged
        if r is None:raise RuntimeError('open snapshot')
        metrics=cues(r)
        alarms=flags(metrics,ref,r['state']['intent'])
        decisions.append(dict(t=now['t'],metrics=metrics,flags=alarms,retried=check and r!=staged,
            wakes=dict(always=True,periodic=now['t']%4==0,inputs=r['keys']!=last['keys'],relations=alarms!=previous)))
        previous,last=alarms,r
    return decisions
