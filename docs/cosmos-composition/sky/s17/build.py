import json,math,base64,pathlib
P=pathlib.Path
read=lambda f:json.loads(P(f).read_text())
# Manually traced from C, with a two-flight correction from A and B.
nodes={'trail':[145,986,0],'bend':[190,944,0],'approach':[342,912,0],'corner':[435,848,0],'market':[451,566,0],'west':[496,566,0],'crown':[686,566,.42],'east':[876,566,0],'around':[962,495,0],'north':[1124,452,0],'foot':[1355,533,0],'elbow':[1355,340,2.88],'terrace':[1185,235,5.4],'bell':[1318,235,5.4]}
scale=32
rules=read('rules.json')
geo={k:[round((x-686)/scale,5),h,round((z-566)/scale,5)] for k,(x,z,h) in nodes.items()}
links=[]
for a,b in zip(nodes,list(nodes)[1:]):
 x,y,z=geo[a];u,v,w=geo[b];L=math.hypot(x-u,z-w)
 s=dict(start=a,end=b,lengthM=round(L,4),widthM=1.25,kind='path')
 if b in ['elbow','terrace']:
  n=16 if b=='elbow' else 14
  depth=1.6
  going=(L-depth)/n
  rise=(v-y)/n
  assert going>=rules['minGoing'] and rise<=rules['maxRise'] and depth>=1.5
  s.update(kind='stairs',risers=n,riseM=round(rise,4),goingM=round(going,5),widthM=1.5,landingDepthM=depth)
 elif b in ['crown','east']:s.update(kind='bridge',widthM=1.35,grade=round(abs(v-y)/L,4))
 assert s['widthM']>=rules['passage']
 links.append(s)
def distance(pt,a,b):
 x,z=pt;u,v,_=nodes[a];i,j,_=nodes[b];dx=i-u;dz=j-v
 t=min(1,max(0,((x-u)*dx+(z-v)*dz)/(dx**2+dz**2)))
 return math.hypot(x-u-t*dx,z-v-t*dz)
clear=min(distance((1092,599),e['start'],e['end'])-63-e['widthM']*scale/2 for e in links)/scale
assert clear>0
plan=dict(name='Bellwater Cut',status='S17 interpreted layout, no collision mesh',frame='metres XYZ east up south. Origin below bridge crown at bank level.',source='C.png 1536x1024. Pixel anchors manually interpreted. Stair turn from A and B.',pixelsPerMetre=scale,nodes=geo,edges=links,planter={'centerXZ':[406/32,33/32],'radiusM':63/32},probeCandidates={'marketUnderRoof':[335,550],'openPlaza':[1260,700]},probeUnits='C image pixels, validate on actual surfaces before use',checks={'minRouteEdgeToPlanterM':round(clear,3),'bridgeSpanM':380/32,'projectedRouteLengthM':round(sum(e['lengthM'] for e in links),2)},unverified=['support','headroom','stair junctions','overhang depth','rain access','collision','full route traversal'])
P('Bellwater.json').write_text(json.dumps(plan,indent=2))
print(plan['checks'],links[-3:-1])
ledger=[
['A','River and crossing','One west–east arch over a north–south river. Preserve an open channel below.','Sky · sculpture'],
['A','Route order','Southwest trail → market → bridge → plaza → stairs → bell.','Sky · Mandala'],
['A','Market shelter','Timber posts and tiles sit beneath a second, rock shelter. Keep the two casters separate.','Sky · surfaces'],
['A','Maple','The trunk and circular curb occupy ground. Reserve the centre and pass around it.','Sky · area'],
['A','Stair silhouette','Two flights change direction at a landing. Do not merge them.','Sky · circulation'],
['A','Landmark colours','Red roof and maple, teal tower cap and jade river distinguish the banks.','Art direction'],
['B','Bridge section','The deck crests above both banks. Its arch and its walking surface need separate profiles.','Sky · sculpture'],
['B','Stall frontage','The clear strip is riverward of the posts. Keep stock behind the post line.','Sky · circulation'],
['B','River depth cue','The clay reveals high rock abutments. Its flat water plane discards the turbulence.','Sky · banks'],
['C','Market proportions','A long roof follows the west bank. The visible aisle is much narrower than the roof.','Sky · Mandala'],
['C','Plaza bypass','The overhead view exposes room north of the planter. Choose that side to reach the stairs.','Sky · route choice'],
['C','Entrance bend','The southwest trail hooks east around the end of the roof before turning north.','Sky · Mandala'],
['D','Sunlight','The upper left lip and tower catch light while the cleft stays dark. Target a grazing key.','Renderer · key'],
['D','Lantern contribution','Market lights form a repeated warm band. Three stair lights mark changes in level.','Renderer · emitters'],
['D','Reflection placement','The broadest reflective field is the plaza. Warm streaks under the eaves are a visual cue only.','Renderer · response'],
['—','Absolute scale','Choose 32 px/m for C. This is an assumed scale, with no surveyed reference.','Sky · assumption'],
['—','Vertical profile','Choose 0.42 m crown rise and 5.4 m terrace rise. Check the actual mesh next.','Sky · assumption'],
['—','Hidden volume','Depth of overhang, rear of stalls and head clearance cannot be recovered reliably.','Sky · S18'],
['—','Exposure and history','Neither glints nor sheltered tiles determine retained water. Query first contact after sculpture.','Earth · deferred'],
['—','Water dynamics','River direction is authored. Speed, discharge and splash reach are unknown.','Deferred']]
P('decisions.json').write_text(json.dumps(ledger,ensure_ascii=False,indent=2))
assets={k:'data:image/png;base64,'+base64.b64encode(P(k+'.png').read_bytes()).decode() for k in 'ABCD'}
data=dict(images=assets,plan=plan,anchors=nodes,ledger=ledger,prompts=read('prompts.json'))
P('Sky-S17.html').write_text(P('viewer').read_text().replace('STUDY_DATA',json.dumps(data,ensure_ascii=False)))
