import csv
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
from matplotlib import ticker
r={v['arm']:v for v in csv.DictReader(open('summary.csv')) if v['workers']=='4' and v['lag']=='4'}
ink='#152e3c';sub='#476073';bg='#fafaf6'
fig=plt.figure(figsize=(12,6.6),facecolor=bg)
fig.text(.056,.92,'MOJULO    /    STUDY 27                                     CAUSAL CLOCKS',color='#00765c',weight='bold',size=11)
fig.text(.055,.824,'Local clocks save waiting time and add CPU work',color=ink,weight='bold',size=22)
fig.text(.056,.761,'Four simulated workers   /   64 paired worlds   /   2,048 tokens per run   /   medians',color=sub,size=12)
fig.text(.28,.653,'Modeled world speed',color=ink,size=13,weight='bold')
fig.text(.672,.653,'Measured Python time',color=ink,size=13,weight='bold')
fig.text(.28,.607,'Higher is faster',color=sub,size=11)
fig.text(.672,.607,'Lower is faster',color=sub,size=11)
for i,(arm,label,c) in enumerate(zip('ABCDX',['Global fixed','Global adaptive','Local conservative','Local rollback','Unguarded'],['#66788c','#3c6b9c','#007760','#007760','#b44a29'])):
    y=.519-i*.088
    fig.text(.056,y,arm+'   '+label,size=12,va='center',weight='bold',color=ink if arm!='X' else c)
    for left,k,scale,unit in [(.28,'rate',.00116,'×'),(.672,'wallMs',.0057,' ms')]:
        z=float(r[arm][k])
        fig.add_artist(Rectangle((left,y-.021),scale*z,.042,transform=fig.transFigure,fc=c,alpha=.93))
        fig.text(left+scale*z+.009,y,f'{z:.1f}'+unit,color=c,size=11,weight='bold',va='center')
fig.text(.056,.081,'All four guarded policies matched every reference tick. The unguarded control diverged in 64 of 64 worlds.',size=11,color=ink)
fig.text(.056,.035,'Python emulates the workers on one thread and skips modeled waits. Its timings exclude verification and reference generation.',size=10,color=sub)
plt.savefig('Study-27.png',dpi=160)
