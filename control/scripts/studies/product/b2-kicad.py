"""D4 B2 artwork. KiCad 10 pcbnew with the standard footprint library."""
from pathlib import Path
import sys, os
import pcbnew as k
folder=Path(sys.argv[1])
import tempfile
s=(folder/'D4-B.kicad_pcb').read_text()
s=s[:s.index('(gr_text "CAM+')] + s[s.index('(segment'):s.index('(segment (start 100 100) (end 100 90)')] + ')'
with tempfile.TemporaryDirectory() as tmp:
    f=Path(tmp)/'d4.kicad_pcb'
    f.write_text(s)
    b=k.LoadBoard(str(f))
def mm(x,y):
    return k.VECTOR2I(k.FromMM(x),k.FromMM(y))
lib=Path(os.environ.get('KICAD10_FOOTPRINT_DIR','/usr/share/kicad/footprints'))/'Connector_JST.pretty'
name='JST_XH_B2B-XH-A_1x02_P2.50mm_Vertical'
fp=k.FootprintLoad(str(lib),name)
fp.SetReference('J11')
fp.SetPosition(mm(98.75,90))
fp.SetFPID(k.LIB_ID('Connector_JST',name))
fp.Reference().SetVisible(False)
fp.Value().SetVisible(False)
b.Add(fp)
for num,net in [('1','VBAT'),('2','GND')]:
    fp.FindPadByNumber(num).SetNet(b.FindNet(net))
def route(net,layer,points):
    for start,end in zip(points,points[1:]):
        t=k.PCB_TRACK(b)
        t.SetStart(mm(*start))
        t.SetEnd(mm(*end))
        t.SetLayer(layer)
        t.SetNet(b.FindNet(net))
        t.SetWidth(k.FromMM(1))
        b.Add(t)
route('VBAT',k.F_Cu,[(100,100),(98.75,90)])
route('GND',k.B_Cu,[(100,106),(105,100),(105,93.75),(101.25,90)])
def label(x,y,s,h=.8):
    t=k.PCB_TEXT(b)
    t.SetText(s)
    t.SetPosition(mm(x,y))
    t.SetTextSize(mm(h,h))
    t.SetTextThickness(k.FromMM(.13))
    t.SetLayer(k.F_SilkS)
    b.Add(t)
label(100,111.7,'D4  /  B2',1)
label(92.9,90,'J11 +')
label(106.5,94,'RAW')
label(85,100,'PORT')
label(115,100,'STBD')
label(100,103,'4S',.8)
def line(x,y,u,v,width=.14):
    t=k.PCB_SHAPE(b)
    t.SetShape(k.SHAPE_T_SEGMENT)
    t.SetStart(mm(x,y))
    t.SetEnd(mm(u,v))
    t.SetWidth(k.FromMM(width))
    t.SetLayer(k.F_SilkS)
    b.Add(t)
for s in (-1,1):
    for t in (-1,1):
        line(100+24*s,100+1.2*t,100+24*s,100+13*t)
        line(100+24*s,100+13*t,100+14*s,100+13*t)
        line(100+13*s,100+12*t,100+13*s,100+7*t)
        line(100+13*s,100+7*t,100+18*s,100+2*t)
        line(100+18*s,100+2*t,100+22*s,100+2*t)
    line(100+4*s,96,100+4*s,110)
    line(100+4*s,110,100+6*s,112)
    for j in range(4):
        line(100+s*(6+j),98,100+s*(7+j),97,.35)
for x,y in [(90,110),(110,110),(110,90)]:
    t=k.PCB_SHAPE(b)
    t.SetShape(k.SHAPE_T_CIRCLE)
    t.SetCenter(mm(x,y))
    t.SetEnd(mm(x+2.2,y))
    t.SetWidth(k.FromMM(.16))
    t.SetLayer(k.F_SilkS)
    b.Add(t)
label(91.5,103,'MOJULO')
label(108.5,103,'PWR 02')
label(91.5,105,'D4 PRO')
label(108.5,105,'STUDY')
k.SaveBoard(str(folder/'D4-B2.kicad_pcb'),b)
