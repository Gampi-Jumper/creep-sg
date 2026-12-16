from lanes.dataset import *
from streetmap import houses
def plan(st):
 c=math.cos(.888) if st else 1
 s=math.sin(.888) if st else 0
 X,Z=(-540,125) if st else (0,0)
 a,b,w,h,d=(-170,-85,320,180,4) if st else (-150,-275,250,120,5)
 im=Image.new("RGB",(w*d,h*d),'#172233');dr=ImageDraw.Draw(im)
 def pt(x,y):return round((x-a)*d),round((y-b)*d)
 def local(g):return affinity.affine_transform(g,[c,-s,s,c,-X*c+Z*s,-X*s-Z*c])
 dest=ge.box(a,b,a+w,b+h)
 for k,g in read('LCSF'):
  p=local(g)
  if not dest.intersects(p):continue
  col={'Strasse_Weg':'#846446','Trottoir':'#789095','Verkehrsinsel':'#db80b8','Gebaeude':'#232633','uebrige_befestigte':'#586274'}.get(k,'#334c43')
  for poly in getattr(p,'geoms',[p]):dr.polygon([pt(*v) for v in poly.exterior.coords],col)
 for k,g in read('SOLI',['Bahngeleise']):
  p=local(g)
  dr.line([pt(*v) for v in p.coords],'#e3e699',2)
 for k,g in read('SOSF',['Unterstand','Bahnsteig','Tunnel_Unterfuehrung_Galerie','wichtige_Treppe','unterirdisches_Gebaeude']):
  p=local(g)
  if not dest.intersects(p):continue
  if k!='unterirdisches_Gebaeude' or p.area>600:print(k[:5],*(round(f,1) for f in p.bounds),round(p.area))
  col={'Unterstand':'#7fffff','Bahnsteig':'#ffb755','Tunnel_Unterfuehrung_Galerie':'#ff7474','wichtige_Treppe':'#f2f2ff','unterirdisches_Gebaeude':'#ff5050'}[k]
  for poly in getattr(p,'geoms',[p]):dr.line([pt(*v) for v in poly.exterior.coords],col,2)
 for seed,k,t in houses(1000):
  x,y,z=t.reshape(-1,3).T
  u,v=(x-X)*c-(z-Z)*s,(x-X)*s+(z-Z)*c
  if not dest.intersects(ge.box(u.min(),v.min(),u.max(),v.max())):continue
  for tri in np.stack([u,v],axis=-1).reshape(-1,3,2):dr.polygon([pt(*p) for p in tri],'#262733')
  m,n=(u.min()+u.max())*.5,(v.min()+v.max())*.5
  dr.text(pt(m,n),str(seed),'#ffd3c2',anchor='mm')
  if st and abs(n)<50 or not st and n>-252 and n<-188 and m<59:print('b',seed,*(round(f,1) for f in [m,n,np.ptp(u),np.ptp(v),y.min(),y.max()]))
 for i in range(a,a+w,10):
  for j in range(b,b+h,10):
   dr.point(pt(i,j),'white')
   if i%40==0 and (j-b)%40==10:dr.text(pt(i,j),str(i)+','+str(j),'#77fbbb')
 im.save('transit/'+('hub' if st else 'square')+'.png')
plan(True);plan(False)
