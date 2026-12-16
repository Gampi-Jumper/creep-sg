from graph import *
from shapely.ops import substring
import zlib
def join(ids):
 arr=[]
 for i in ids:
  ls=list(lines[abs(i)].coords)[::1 if i>=0 else -1]
  if arr:assert math.dist(arr[-1],ls[0])<.06
  arr.extend(ls)
 return geo.LineString(arr)
def merge(parts):
 v=[]
 for l in parts:
  if v:assert math.dist(v[-1],l.coords[0])<.1
  v.extend(list(l.coords))
 return geo.LineString(v)
head=join([1042,1041,1039,1104])
first=lines[1103].project(geo.Point(lines[1030].coords[0]))
link=merge([join([1101,1102]),substring(lines[1103],0,first)])
south=join([1030,1028,441,440,443,-438,411,409,435,431,436,434,-430,444,447,1166,1169,-1164,448,-803,423,422])
north=merge([substring(lines[1103],first,lines[1103].length),join([442,-439,412,410,-437,433,432,445,446,-429,1165,1167,1168,1163,802,421,420,419,418])])
rise=join([417,416,415,414,413,428,427,426,425,424,-392,391,390,389,388,1097,-1096,1092])
nextpart=join([1093,-1156,-1155])
switch=join([-1162,1160,1161])
a,b=[lines[1158].project(geo.Point(p)) for p in [switch.coords[0],switch.coords[-1]]]
hills=merge([nextpart,substring(lines[1158],0,a)])
outer=substring(lines[1158],a,b)
tail=merge([substring(lines[1158],b,lines[1158].length),join([1159,-1157])])
segments=[head,lines[1099],lines[1100],link,south,north,rise,lines[1095],lines[1094],hills,outer,switch,tail]
def route(i):
 return merge([head,lines[1099+i],link,segments[4+i],rise,segments[7+i],hills,segments[10+i],tail])
stops=[(-653,1437),(-1032,788),(-571,245),(19,-246),(242,-70),(829,-115),(1247,-217),(2095,-165),(2944,101)]
names=['Riethüsli','Güterbahnhof','St. Gallen','Marktplatz','Spisertor','Schülerhaus','Birnbäumen','Notkersegg','Schwarzer Bären']
def distances(line):return [line.project(geo.Point(*p)) for p in stops]
if __name__=='__main__':
 print([round(j.length,1) for j in segments])
 for r in [route(0),route(1)]:
  print('len',r.length,'stations',np.round(distances(r),1))
  print('gaps',np.round(np.diff(distances(r))))
  for d in distances(r):
   p=r.interpolate(d)
   print(*(round(v,1) for v in (p.x,p.y)),end=' ; ')
  print()
 print('portal',lines[1042].length,head.project(geo.Point(-1239.45,1143.65)))
 r=route(0)
 world=np.load("world.npy",mmap_mode="r")
 def h(x,z):return world[round((z+4599)/2),round((x+7199)/2)]-650
 for d in range(470,1500,50):
  p=r.interpolate(d)
  print(d,round(p.x),round(p.y),round(float(h(p.x,p.y)),2))
