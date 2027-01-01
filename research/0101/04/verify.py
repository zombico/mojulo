"""Audit all logged visits against the commissioned evidence and the saved pixels."""
from visit import visit, here
from pathlib import Path
from PIL import Image, ImageChops
import json,sys

def frame(i,step):
    return Image.open(Path(sys.argv[1])/str(i)/'logs'/str(i)/f'frame-{step}.png').convert('RGB')

assert '--replay' in sys.argv
products = []
run = ['run_experiment_sweep']
draw = ['create_sketch','export_model']
expected = [[],run,draw,run+draw,[],run+draw]
for index,tools in enumerate(expected):
    i = 2*index+1
    a,b = visit(i), visit(i+1)
    assert a==b and a['calls']==['forward_context']+tools
    assert a['route']==['PCB · answer · explain','PCB · simulation · guide','PCB · scene · view',
        'PCB · scene · snapshot','PCB · clarify','PCB · scene · snapshot'][index]
    products.append(a)
assert products[1]['watch']==products[3]['watch']
assert products[3]['signal']=='Bea' and products[5]['signal']=='Ren'
assert products[2]['pixels']==products[5]['pixels']!=products[3]['pixels']
blue,red = frame(5,3),frame(7,4)
assert blue.size==red.size==(960,540)
for image,file in [(blue,'ren.png'),(red,'bea.png')]:
    assert image.tobytes()==Image.open(here/file).convert('RGB').tobytes()
box = ImageChops.difference(red,blue).getbbox()
# Fixed framing. The signal panel lies entirely within this rectangle.
assert box and box[0]>=425 and box[1]>=95 and box[2]<=535 and box[3]<=202
assert blue.getpixel((490,150))[2]>150 and red.getpixel((490,150))[0]>150
changed = sum(blue.getpixel((x,y))!=red.getpixel((x,y)) for x in range(box[0],box[2]) for y in range(box[1],box[3]))
assert changed>5000
print(json.dumps(dict(pairedVisits=products,perTransport=sum(len(p['calls']) for p in products),
    changedPixels=changed,bounds=box),indent=2,ensure_ascii=False))
