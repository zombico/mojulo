"""Companion print edition for the synthetic June and July closes. Pass a PDF path."""
from pathlib import Path
import json, subprocess, sys, os
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import simpleSplit
from reportlab.lib.pagesizes import letter

root = Path(__file__).resolve().parent
facts = json.loads(subprocess.check_output(['node',str(root/'verify.mjs'),'--json']))
fonts = Path(os.environ.get('INTER_DIR','/usr/share/fonts/truetype/artifacts/inter'))
for alias, file in [('body','Inter_400Regular.ttf'),('bold','Inter_700Bold.ttf')]:
    pdfmetrics.registerFont(TTFont(alias,str(fonts/file)))
W,H=letter
pdf=Canvas(sys.argv[1],pagesize=letter,invariant=1)
pdf.setTitle('Switchyard Cycle Goods   /   June and July 2026')
pdf.setAuthor('Mojulo 4.0   /   Simulation Inquiry 02')
ink='#152C31'
mute='#53676B'
rule='#D6DEDB'
tint='#F0F5F2'
gain='#007660'
loss='#BC452B'
light='#BCF274'
white='#FFFFFF'
def rect(x,y,w,h,c):
    pdf.setFillColor(HexColor(c))
    pdf.rect(x,H-y-h,w,h,fill=1,stroke=0)
def line(x,y,x2,y2,c=rule,lw=.65):
    pdf.setStrokeColor(HexColor(c))
    pdf.setLineWidth(lw)
    pdf.line(x,H-y,x2,H-y2)
def text(x,y,s,size=10,c=ink,bold=False,align='left',limit=530):
    f='bold' if bold else 'body'
    assert pdfmetrics.stringWidth(s,f,size) <= limit, s
    pdf.setFont(f,size)
    pdf.setFillColor(HexColor(c))
    {'left':pdf.drawString,'right':pdf.drawRightString,'center':pdf.drawCentredString}[align](x,H-y,s)
def paragraph(x,y,s,width,lines=3,size=10,c=mute):
    wrapped=simpleSplit(s,'body',size,width)
    assert len(wrapped)<=lines,wrapped
    for i,v in enumerate(wrapped):text(x,y+i*14,v,size,c)
def money(v,signed=False):
    return ('−' if v<0 else '+' if signed and v else '')+f'${abs(v):,}'
def tone(v):return gain if v>0 else loss if v<0 else mute
def badge(x,y):
    for k in range(3):
        offset=7*k
        line(x+offset,y,x+offset+7,y-14,gain if k==2 else ink,4.2)
for i in (5,6):
    cur,prior=facts['months'][i],facts['months'][i-1]
    record=facts['comparisons'][i-1]
    june=i==5
    this,last=('June','May') if june else ('July','June')
    badge(42,46)
    text(74,44,'Switchyard Cycle Goods',12,ink,True)
    text(572,44,'MONTHLY REVIEW     /     '+this.upper()+' 2026',9,mute,True,'right')
    line(40,61,572,61,ink,1.15)
    text(40,89,'OPERATIONS     /     TORONTO     /     CAD',8.5,gain,True)
    headline='Overtime erased the gain on orders' if june else 'Hardware credits drove July’s decline'
    text(39,126,headline,26,ink,True)
    para=('Sales rose by $144,000. After product costs and freight, the gain was $27,900. Overtime alone cost $34,440 as the mix shifted toward bundles.' if june else 'Fewer bundles brought overtime down by $26,880. Credits for hardware claims increased by $39,450, more than the entire drop in contribution.')
    paragraph(40,150,para,518,2,11)
    rect(40,186,532,82,ink)
    for j,(label,key) in enumerate([('GROSS SALES','gross_sales'),('CONTRIBUTION','contribution'),('OVERTIME' if june else 'CUSTOMER CREDITS','overtime' if june else 'customer_credits')]):
        x=56+174*j
        v=cur[key]
        if j:line(x-14,201,x-14,253,'#4D6465')
        text(x,206,label,8,'#D3E1DE',True)
        text(x,232,money(v),19,light if j==1 else white,True)
        text(x,252,money(v-prior[key],True)+' vs '+last,9,'#E2EBE9')
    text(40,302,'What changed contribution?',15,ink,True)
    text(572,301,'MONTHLY CHANGE    /    CAD',8,mute,True,'right')
    text(40,321,'Order figures include product costs and outbound freight. Each bar starts at the previous total.',9,mute)
    line(40,334,572,334)
    amounts=[prior['contribution'],*record['components'],cur['contribution']]
    labels=[last+' contribution','Single orders','Bundle orders','Overtime cost','Customer credits',this+' contribution']
    x0=198
    scale=270/160000
    total=0
    for j,(v,label) in enumerate(zip(amounts,labels)):
        y=354+26*j
        end=j in [0,5]
        if end:total=0
        begin=x0+total*scale
        total+=v
        finish=x0+total*scale
        if j==5:line(40,y-13,572,y-13)
        text(40,y+3,label,9.6,ink,end,limit=150)
        rect(min(begin,finish),y-5.5,abs(v)*scale,11,ink if end else tone(v))
        if j<5:
            pdf.setDash(2,1.6)
            line(finish,y+5.5,finish,y+20.5,'#78918D',.8)
            pdf.setDash()
        text(572,y+3,money(v,not end),10,ink if end else tone(v),True,'right')
    line(40,501,572,501)
    delta=record['change']
    text(40,519,'Net change',10,ink,True)
    text(572,519,f'{money(delta)}   /   {delta/prior["contribution"]:.1%}'.replace('-','−'),11,tone(delta),True,'right')
    rect(40,539,532,91,tint)
    rect(40,539,3,91,gain)
    text(55,561,'NEXT INVESTIGATION',8.5,gain,True)
    question='Where did the extra handling time go?' if june else 'Which sales generated the hardware credits?'
    text(55,580,question,12.5,ink,True)
    para=('Bundles rose from 1,200 to 3,000. Compare actual pick and pack times with the 32-minute standard before accepting the vendor’s estimate of six minutes saved per bundle.' if june else 'Hardware accounts for $42,300 of $48,000 in credits. Match claims to sale dates, products and batches. Issue dates alone cannot establish when a problem began.')
    paragraph(55,599,para,494,2,9.6,ink)
    text(40,657,'What if we had bought extra capacity?',12.5,ink,True)
    text(572,656,'MODELED   /   NET OF FEES',8,mute,True,'right')
    for j,desc in enumerate(['Prep station, six minutes saved per bundle, $5,400 monthly fee','Temporary staff, 240 additional hours, $7,200 monthly fee', 'Both options together, $12,600 monthly fee']):
        y=676+j*17
        text(40,y,desc,9.5,bold=j==2)
        v=record['effects'][j]['delta']
        text(572,y,money(v,True),10,tone(v),True,'right')
    text(40,729,'Change in contribution at fixed orders, prices and credits. Savings cannot exceed actual overtime costs.',8.4,mute)
    line(40,738,572,738)
    text(40,755,'Synthetic records    /    Accounts, sales, dispatch, payroll and service',8.5,mute)
    text(572,755,f'MOJULO    /    0{i-4}',8.5,ink,True,'right')
    pdf.showPage()
pdf.save()
