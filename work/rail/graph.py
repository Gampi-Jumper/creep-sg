from shapely import geometry as geo,ops
import numpy as np,math,json,collections
from PIL import Image,ImageDraw
def coords(g):return np.array(g['geometry']['coordinates'])*[1,-1]+[-2746200,1254400]
lines=[geo.LineString(coords(f).round(3)) for f in json.load(open("rail/sg.json"))["features"]]
border=geo.Polygon(json.load(open("assets/edge.json")))
ends=collections.defaultdict(list)
for i,g in enumerate(lines):
 for pt in (g.coords[0],g.coords[-1]):ends[pt].append(i)
def show(i):
 p=lines[i];print(i,*(round(v) for v in p.coords[0]),'->',*(round(v) for v in p.coords[-1]), round(p.length),ends[p.coords[0]],ends[p.coords[-1]])
def plot(x,z,w,h,sc,name="plan"):
 im=Image.new('RGB',(int(w*sc),int(h*sc)),'#132633');dr=ImageDraw.Draw(im)
 def p(a,b):return ((a-x)*sc,(b-z)*sc)
 clip=geo.box(x,z,x+w,z+h)
 dr.line([p(*j) for j in border.exterior.coords],'#988136',2)
 for i,l in enumerate(lines):
  if not clip.intersects(l):continue
  dr.line([p(*j) for j in l.coords],['#78d1ae','#de9793','#97b9c8','#ffee99'][i%4],2)
  m=l.interpolate(.5,normalized=True)
  if l.length>18/sc:dr.text(p(m.x,m.y),str(i),fill='#fff',stroke_width=1,stroke_fill='#232533')
  for j in (l.coords[0],l.coords[-1]):
   if len(ends[j])==1:dr.ellipse([d+a for a in [-2,2] for d in p(*j)],fill='#ff4488')
 for k,j in json.load(open('rail/stops.json')).items():
  dr.text(p(*j),k.replace('St. Gallen ',''),fill='#fe7594')
 im.save('rail/'+name+'.png')
if __name__=="__main__":
 plot(-1530,-350,6100,2820,.235)
 plot(-1240,365,571,647,1.4,'west')
 plot(-620,-34,366,348,2.1,'hub')
 for k,p in json.load(open('rail/stops.json')).items():
  near=sorted((round(g.distance(geo.Point(*p)),1),i) for i,g in enumerate(lines))[:4]
  print(k,near)
