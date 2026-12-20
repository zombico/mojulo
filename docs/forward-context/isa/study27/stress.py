from sweep import *
rows=[]
for seed in range(16):
    w=create(seed)
    gold=reference(w,4)
    for mult in (0.25,1,2):
        events,h,rain,toks=w
        case=([(t,g,v,math.ceil(d*mult),q,ans) for t,g,v,d,q,ans in events],h,rain,toks)
        for a,guess in [('B',0),('C',0),('D',0),('D',3)]:
            hist,x=simulate(case,4,a,4,guess)
            assert hist==gold,(seed,mult,a,guess)
            rows.append(dict(seed=seed,delayFactor=mult,arm=a,guess=guess,**x))
write('stress.csv',rows)
for key in sorted(set((r['delayFactor'],r['arm'],r['guess']) for r in rows)):
    rs=[r for r in rows if (r['delayFactor'],r['arm'],r['guess'])==key]
    print(key,st.median(r['slots'] for r in rs),st.median(r['replayed'] for r in rs))
