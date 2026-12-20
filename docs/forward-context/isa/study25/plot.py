import matplotlib.pyplot as plt
import json
from pathlib import Path
s=json.loads(Path('summary.json').read_text())
ink='#172939';teal='#007a69';red='#b54626';sub='#526373'
fig=plt.figure(figsize=(12,7),facecolor='#fafaf7')
fig.text(.065,.922,'MOJULO     /     STUDY 25                                     CONCEPTUAL GRAVITY',fontsize=11,color=teal,weight='bold')
fig.text(.063,.827,'Which relationships reduce the need for repair?',fontsize=23,weight='bold',color=ink)
fig.text(.065,.765,'Average external assignments or moves per 10 households after a disturbance. Lower is better.',fontsize=12,color=sub)
ax=fig.add_axes([.085,.205,.586,.49],facecolor='none')
ax.set_xlim(-.04,5.08);ax.set_ylim(0,8)
ax.set_xticks(range(6));ax.set_yticks(range(0,9,2))
ax.tick_params(axis='both',colors=sub,length=0,pad=8,labelsize=11)
ax.grid(axis='y',color='#d9deda',linewidth=.9)
for sp in ax.spines.values():sp.set_visible(False)
for a,name,c in [('R','Randomized',red),('A','Independent','#6a6a77'),('B','Semantic','#8661a4'),('C','Physical','#346da2'),('D','Combined',teal)]:
 y=s['depth'][a]
 ax.plot(range(6),y,'o--' if a in 'RA' else 'o-',c=c,lw=3 if a=='D' else 2,ms=6,clip_on=False)
 ax.text(5.22,y[-1],name,color=c,va='center',weight='bold',fontsize=12)
 ax.text(7.13,y[-1],f'{y[-1]:.2f}',ha='right',color=c,va='center',weight='bold',fontsize=13)
ax.set_xlabel('Relationship layers available to the local search',labelpad=12,color=ink,fontsize=11)
fig.text(.065,.052,'553 feasible cases across 128 seeds. Another 87 cases had no complete solution.\nEach layer offers one semantic test and one physical test. Each policy uses the tests available to it.',color=sub,fontsize=10,linespacing=1.45)
plt.savefig('Study-25.png',dpi=160)
