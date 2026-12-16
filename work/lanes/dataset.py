from pathlib import Path
import json,math
import numpy as np
from shapely import geometry as ge,affinity,ops,make_valid
from PIL import Image,ImageDraw
here=Path(__file__).resolve().parent
def read(source,types=None):
 for obj in json.load(open(here/(source+'.json')))['features']:
  attrs=obj['properties']
  kind=attrs.get('Art',attrs.get('Strassenname'))
  if types and kind not in types: continue
  shape=ge.shape(obj['geometry'])
  yield kind,affinity.affine_transform(shape,[1,0,0,-1,-2746200,1254400])
def plot(x1,z1,x2,z2,scale,grid=50):
 w=round((x2-x1)*scale);h=round((z2-z1)*scale)
 im=Image.new('RGB',(w,h),'#232633');dr=ImageDraw.Draw(im)
 def coord(x,z):
  return round((x-x1)*scale),round((z-z1)*scale)
 for k,g in read('LCSF'):
  col={'Strasse_Weg':'#b89f79','Trottoir':'#abc4bc','Verkehrsinsel':'#e283b1','Gebaeude':'#232633','uebrige_befestigte':'#586274'}.get(k,'#334c43')
  for p in getattr(g,"geoms",[g]):
   dr.polygon([coord(*v) for v in p.exterior.coords],col)
   for ring in p.interiors:dr.polygon([coord(*v) for v in ring.coords],'#232633')
 for k,g in read('SOLI',['Bahngeleise']):
  dr.line([coord(*v) for v in g.coords],'#935f6d',1)
 for k,g in read('LOCPOS'):dr.ellipse([n+d for d in [-2,2] for n in coord(g.x,g.y)],'#ffe')
 for x in range(x1,x2,grid):
  for z in range(z1,z2,grid):
   a,b=coord(x,z)
   dr.point((a,b),'white')
   if (x//grid)%2==0 and (z//grid)%2==0:dr.text((a,b),str(x)+','+str(z),'#f39876',stroke_width=1,stroke_fill='#211a1e')
 im.save(here/'map.png')
if __name__=='__main__':plot(-350,-300,300,250,1.5,50)
