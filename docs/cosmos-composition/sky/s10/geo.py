import ctypes as c,json,math
g=c.CDLL('libgeos_c.so.1')
P=c.c_void_p
def fn(n,t,*args):
 f=getattr(g,n); f.argtypes=args; f.restype=t;return f
fn('initGEOS',None,P,P)(None,None)
read=fn('GEOSGeomFromWKT',P,c.c_char_p)
write=fn('GEOSGeoJSONWriter_writeGeometry',c.c_char_p,P,P,c.c_int)
writer=fn('GEOSGeoJSONWriter_create',P)()
def coords(a):return json.loads(write(writer,a,0))
def geom(t,pts):return read((t+'('+','.join('%s %s'%tuple(p) for p in pts)+')'+(')' if t=='POLYGON(' else '')).encode())
def rect(x,z,w,h):return geom('POLYGON(',[(x,z),(x+w,z),(x+w,z+h),(x,z+h),(x,z)])
def area(a):
 v=c.c_double();fn('GEOSArea',c.c_int,P,P)(a,c.byref(v));return v.value
union=fn('GEOSUnion',P,P,P);diff=fn('GEOSDifference',P,P,P);inter=fn('GEOSIntersection',P,P,P);buffer=fn('GEOSBuffer',P,P,c.c_double,c.c_int)
def triangles(a):return [i['coordinates'][0][:3] for i in coords(fn('GEOSConstrainedDelaunayTriangulation',P,P)(a))['geometries']]
p=json.load(open('plan.json'));pr=p['protected'];arc=pr['moleCentreXZ'];xs=[f['xz'][0]+4 for f in pr['facades']]
a=rect(*pr['deck']); pieces=[]
def add(n,u,col):
 global a
 b=diff(u,a); pieces.append(dict(name=n,area=area(b),overlap=area(u)-area(b),col=col,shape=b));a=union(a,u)
pieces.append(dict(name='Original quay',area=area(a),overlap=0,col=0,shape=a))
add('West apron',rect(74,78,4.5,10),1)
add('Rear street',rect(74,72,47.5,6),2)
add('Mole + light landing',union(buffer(geom('LINESTRING',arc),2.65,12),buffer(geom('POINT',[arc[0]]),3.8,16)),3)
for i,x in enumerate(xs):add('Pier '+str(i+1),rect(*p['fingersXZ'][i]),4)
def mesh(b):
 return sum([triangles(inter(b,rect(0,z,160,h))) for z,h in [(0,88),(88,9.5),(97.5,62.5)] if area(inter(b,rect(0,z,160,h)))>.00001],[])
for it in pieces:it['tri']=mesh(it.pop('shape'))
ground=coords(a)['coordinates'];assert ground and abs(sum(i['area'] for i in pieces)-area(a))<1e-5
free=a;zones=[]
def claim(n,u,col):
 global free
 assert abs(area(inter(free,u))-area(u))<1e-5,n
 zones.append(dict(name=n,area=area(u),tri=mesh(u),col=col));free=diff(free,u)
for i,f in enumerate(pr['facades']):claim('House '+str(i+1),rect(*f['xz']),5)
claim('Light base',buffer(geom('POINT',[arc[0]]),2.16,8),5)
claim('Clear walk',rect(*pr['walkXZ']),3)
for i,x in enumerate(xs[:-1]):claim('Alley '+str(i+1),rect(x+4,78,3,6),3)
claim('Back lane',rect(74,73,47.5,4),3)
for i,r in enumerate(p['editable']['marketXZ']):claim('Market '+str(i+1),rect(*r),1)
claim('Kerb',rect(*p['editable']['kerbXZ']),4)
zones.append(dict(name='Unassigned',area=area(free),tri=mesh(free),col=0))
print([(i['name'],round(i['area'],2),round(i['overlap'],2)) for i in pieces],area(a),len(ground))
print(sum(i['area'] for i in zones),area(free))
json.dump(dict(pieces=pieces,zones=zones,outline=ground,xs=xs,arc=arc,total=area(a),heights=[7.8,6.15,8.9,7.6]),open('ground.json','w'))
