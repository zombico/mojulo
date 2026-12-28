"""Hand-marked screen coordinates on the uncropped images. Normalize to hat and soles."""
import math,json,statistics
names=['brim left','brim right','eyes','crescent centre','sash knot','sword guard','free fingertips','scabbard tip','leftmost scarf','left toe','right toe']
marks={
 'target':(8,926,[(655,114),(973,72),(816,111),(852,278),(778,404),(851,403),(632,572),(1184,742),(247,405),(561,891),(1053,905)]),
 'reed':(39,509,[(392,98),(565,72),(478,93),(504,184),(460,247),(498,249),(389,328),(681,418),(212,206),(364,496),(595,496)]),
 'flint':(40,509,[(399,99),(557,75),(478,96),(500,181),(461,244),(494,249),(392,323),(662,409),(185,244),(374,493),(586,493)])}
# Pin the origin to the midpoint of the two toes along x, the hat tip along y.
def normalize(row):
 top,bottom,points=row
 center=(points[-1][0]+points[-2][0])/2
 return [((x-center)/(bottom-top),(y-top)/(bottom-top)) for x,y in points]
for k in ['reed','flint']:
 d=[100*math.dist(a,b) for a,b in zip(normalize(marks['target']),normalize(marks[k]))]
 print(k,dict(zip(names,[round(x,1) for x in d])),round(statistics.median(d),1))
