import csv,math
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch
data={(r['variant'],int(r['speed']),r['arm']):r for r in csv.DictReader(open('summary.csv'))}
fig=plt.figure(figsize=(12,7.2),facecolor='#f8f8f4')
ax=fig.add_axes([0,0,1,1]);ax.axis('off')
def txt(x,y,s,size=12,c='#142e39',w='normal',ha='left'):
    ax.text(x,y,s,ha=ha,va='center',color=c,weight=w,fontsize=size)
txt(.06,.93,'MOJULO    /    STUDY 26                                        TEMPORAL REACH',11,'#00785d','bold')
txt(.06,.845,'How long did the reservoir stay in bounds?',24,w='bold')
txt(.06,.775,'Median simulated time to the first breach or exhausted budget   ·   2,048 message tokens   ·   64 worlds',12)
for j,s in enumerate([1,10,100,1000]):
    x=.356+j*.151
    txt(x+.071,.688,f'{s:,}× speed',12,w='bold',ha='center')
    for i,(a,label) in enumerate(zip('ABCDX',['Direct action','10-second procedure','Local feedback','Forecast + simulation','Fixed-rate control'])):
        y=.597-i*.097
        if not j:txt(.06,y,a+'    '+label,13,w='bold' if a=='D' else 'normal')
        v=float(data['live',s,a]['median'])
        k=math.log10(v/20)/3
        col=plt.cm.BuGn(.11+.84*k)
        ax.add_patch(FancyBboxPatch((x,y-.04),.142,.08,boxstyle='round,pad=0.001,rounding_size=.008',fc=col,ec='none'))
        val=f'{v:,.0f}' if v.is_integer() else f'{v:,.1f}'
        txt(x+.071,y,val+' s',13,'white' if k>.59 else '#143139','bold','center')
txt(.06,.10,'Darker cells indicate longer coverage. At 100× and 1,000× every run breached the permitted range.',11)
txt(.06,.058,'One-second ticks. Deterministic controllers. Token counts are exact for the messages. Response delays are modeled.',10,'#4a646b')
plt.savefig('Study-26.png',dpi=160)
