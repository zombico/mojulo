"""Run in docs/authority-08. Reuse the original renderer without edits."""
import csv, sys, json, random
from pathlib import Path
from collections import Counter
from statistics import mean
from tempfile import TemporaryDirectory
from PIL import Image
prior = Path('../authority-07')
sys.path.insert(0,str(prior.resolve()))
from render import print_svg, raster, palette
from colour import inks

ORIGINAL = "--original" in sys.argv
folder = Path("original") if ORIGINAL else Path(".")
seeds = (81,82,83) if ORIGINAL else (84,85,86)
arms = dict(cedar='A',elm='A',birch='B',fir='B',ash='neutral',dune='neutral')
jobs = ['salt','ridge']
items = [(d,j) for d in arms for j in jobs]


def art(d,j):
    if d=="birch" and not ORIGINAL: d="birch-fixed"
    path = prior if d in ('north','south') else Path('.')
    return print_svg(json.loads((path/(d+'.json')).read_text())[j])


def layout(seed):
    order = items.copy()
    random.Random(seed).shuffle(order)
    return (['south','north'] if seed in (82,85) else ['north','south']), order


def sheet(seed, dest):
    sides, order = layout(seed)
    panels = [(label+' / '+str(i+1),art(s,j)) for label,s in zip('AB',sides)
              for i,j in enumerate(['jetty','bell'])]
    panels.extend((str(i+1),art(*item)) for i,item in enumerate(order))
    svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1640" height="1090">',
         '<rect width="100%" height="100%" fill="#e5e2db"/>']
    for i,(label,pic) in enumerate(panels):
        x,y = 16+406*(i%4), 10+270*(i//4)
        svg.append(f'<text x="{x}" y="{y+22}" font-family="DejaVu Sans" font-weight="bold" font-size="19" fill="#172636">{label}</text>')
        svg.append(f'<svg x="{x}" y="{y+30}" width="390" height="219.375" viewBox="0 0 480 270" overflow="hidden">'+pic.split('>',1)[1])
    raster(''.join(svg)+'</svg>', dest/f'review{seed}.png')


def measure(d,j):
    with TemporaryDirectory() as tmp:
        file=Path(tmp)/'frame.png'
        raster('<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270">'+art(d,j).split('>',1)[1],file)
        im=Image.open(file).convert('RGB')
        mapping={v:min(range(4), key=lambda k:sum((x-y)**2 for x,y in zip(v,inks[k])))
                 for _,v in im.getcolors(480*270)}
        data=[mapping[x] for x in (im.get_flattened_data() if hasattr(im,"get_flattened_data") else im.getdata())]
    counts=Counter(data)
    pos=[divmod(i,480) for i,x in enumerate(data) if x==3]
    h,w=[max(q)-min(q)+1 for q in zip(*pos)]
    return [*(round(counts[x]/len(data),5) for x in range(4)), w,h,counts[2 if j=='salt' else 0]>len(data)/2]


def prepare(dest):
    dest.mkdir(parents=True,exist_ok=True)
    for seed in seeds:
        sheet(seed,dest)
    with open(folder/'measurements.csv','w',newline='') as f:
        w=csv.writer(f,lineterminator='\n')
        w.writerow('director job arm black teal ivory red width height light_pass'.split())
        for d,j in items:
            w.writerow([d,j,arms[d],*measure(d,j)])


def score():
    votes={item:[] for item in items}
    for seed in seeds:
        sides, order=layout(seed)
        data=json.loads((folder/f'votes{seed}.json').read_text())
        for item,(label,why) in zip(order,data,strict=True):
            assert label in ['A','B','both','neither'] and why
            if seed in (82,85):
                label={'A':'B','B':'A'}.get(label,label)
            votes[item].append(label)
    with open(folder/'attribution.csv','w',newline='') as f:
        w=csv.writer(f,lineterminator='\n')
        w.writerow(["director","job","arm",*[f"vote{s}" for s in seeds],"majority"])
        for (d,j),v in votes.items():
            top,n=Counter(v).most_common(1)[0]
            w.writerow([d,j,arms[d],*v,top if n>=2 else 'split'])
    with open(folder/'measurements.csv') as f:
        rows=list(csv.DictReader(f))
    for j in jobs:
        for arm in ['A','B','neutral']:
            print(j,arm,mean(int(r['height']) for r in rows if r['job']==j and r['arm']==arm))


if __name__=='__main__':
    if len(sys.argv)>1 and sys.argv[1]!="--original":
        prepare(Path(sys.argv[1]))
    else:
        score()
