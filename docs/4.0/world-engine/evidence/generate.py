from addresses import *
r=random.Random(394041)
fresh=[[round(r.uniform(.55,3.3),3),round(r.uniform(-54,54),2),round(r.uniform(-.32,.32),3)] for _ in range(96)]
fresh.extend([[1.45,12,.11],[1.55,-19,.08]])
assert len(set(map(tuple,fresh+train+test+read('guardweather'))))==262
Path('weather.json').write_text(wire(fresh))
