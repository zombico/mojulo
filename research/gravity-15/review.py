import json
from proof import render
from pathlib import Path
worlds=json.load(open('worlds.json'))
Path('review').mkdir(exist_ok=True)
items=[]
for j,i in enumerate([7,3,5,2,6,1,9,4,8]):
 w=worlds[i-1]
 items.append(('review/'+chr(65+j)+'.png',w['draft']|w['final']))
render(items)
