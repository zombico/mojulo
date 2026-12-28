"""Compare the fine field to the old mesh at every vertex. Check the four edges."""
import struct, math, pathlib
def read(name, count):
    return struct.unpack('<%dh'%count, pathlib.Path('data/'+name+'.bin').read_bytes())
g = read('height',385*385)
r = read('relief',257*545)
def old(x,z):
    i, u = divmod(x+1536,8)
    j, v = divmod(z+1536,8)
    k = 385*j+i
    if u+v<=8:
        return (g[k]*(8-u-v)+g[k+1]*u+g[k+385]*v)/256
    return (g[k+386]*(u+v-8)+g[k+1]*(8-v)+g[k+385]*(8-u))/256
edges=changes=0
displacements=[]
for j in range(545):
    for i in range(257):
        dy=abs(r[257*j+i]/256 - old(i-128,j-224))
        if i in (0,256) or j in (0,544):
            assert dy==0,(i,j,dy)
            edges+=1
        displacements.append(dy)
        changes+=dy>0
assert changes>100000
print('Fine vertices',len(r))
print('Identical perimeter samples',edges)
print('Modified vertices',changes)
print('Mean absolute adjustment (metres)',round(sum(displacements)/len(r),4))
print('Largest absolute adjustment (metres)',max(displacements))
