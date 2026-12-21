"""Exploratory baseline. Ignore positions and use ink proportions only."""
from tempfile import TemporaryDirectory
from PIL import Image
from render import read, raster, refs, jobs, owners, studios, palette, Path
from statistics import mean
import csv

inks = [tuple(bytes.fromhex(c[1:])) for c in palette]


def coverage(art):
    with TemporaryDirectory() as d:
        file = Path(d)/'ink.png'
        raster('<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270">'+art.split('>',1)[1], file)
        with Image.open(file) as im:
            pixels = im.convert('RGB').getcolors(maxcolors=480*270)
        counts = [0]*4
        for count, rgb in pixels:
            k = min(range(4),key=lambda i: sum((a-b)**2 for a,b in zip(rgb,inks[i])))
            counts[k] += count
        return [n/(480*270) for n in counts]


if __name__ == '__main__':
    with open('colour.csv','w',newline='') as f:
        w = csv.writer(f,lineterminator='\n')
        w.writerow(['studio','job','black','teal','ivory','red','red_only','all_inks'])
        centers = {}
        for s in studios:
            points = [coverage(read(s)[j]) for j in refs]
            centers[s] = list(map(mean,zip(*points)))
            for job,point in zip(refs,points):
                w.writerow([s,job,*point,'',''])
        for s in studios:
            for job in jobs:
                x = coverage(read(owners[s])[job])
                def closest(indices):
                    return min(studios,key=lambda t:sum((x[i]-centers[t][i])**2 for i in indices))
                w.writerow([s,job,*x,closest([3]),closest(range(4))])
