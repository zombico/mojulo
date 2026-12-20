from engine import *
import csv,statistics
worlds=[make(seed) for seed in range(N)]
with open('boundary.csv','w') as f:
    w=csv.writer(f,lineterminator='\n');w.writerow(['speed','passed','medianSeconds'])
    for speed in [20,40,60,70,71,72,73,74,75,80,*range(81,96),100]:
        group=[run(world,'D',speed) for world in worlds]
        row=[speed,sum(r['stop']=='budget' for r in group),statistics.median(r['seconds'] for r in group)]
        print(row);w.writerow(row)
