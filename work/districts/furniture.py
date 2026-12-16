"""Infer kerbside furniture and road markings. Run after network.py."""
import json,zlib,math
import numpy as np
import shapely as sh
from pathlib import Path
from collections import defaultdict

mask=np.load('data/sg-mask.npy',mmap_mode='r')
def cover(p):
    return mask[(p[:,1]+3584).astype(int),(p[:,0]+6656).astype(int)]
items=json.loads(Path('data/sg-LCSF.json').read_text())
roads=sh.from_geojson([json.dumps(f['geometry']) for f in items if f['properties']['Art']=='Strasse_Weg'])
roads=sh.orient_polygons(sh.transform(roads,lambda a:(a-[2746200,1254400])*[1,-1]))
# Sample perimeters at regular intervals. Reject junctions and corners using both edges.
segments=[]
for ring in sh.get_rings(roads):
    pts=sh.get_coordinates(ring)
    lengths=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
    sample=np.arange(4,lengths[-1]-3,6.4)
    if not len(sample):continue
    def at(dist):
        return np.stack([np.interp(dist,lengths,u) for u in pts.T],axis=1)
    tangent=at(sample+2.3)-at(sample-2.3)
    ok=np.linalg.norm(tangent,axis=1)>4.47
    segments.append(np.column_stack([at(sample)[ok],tangent[ok]]))
p=np.concatenate(segments)
t=p[:,2:]/np.linalg.norm(p[:,2:],axis=1,keepdims=True)
p=p[:,:2]
n=t[:,::-1]*[-1,1]
def span(q):
    run=np.zeros(len(p),dtype=float)
    for i in range(1,32):
        road=cover(q+n*(i*.5+.25))==7
        run[(run==0)&(~road)]=i*.5
    return run
w=span(p)
left,right=span(p-t*2.1),span(p+t*2.1)
edge=cover(p-n*.85)
side=edge==6
straight=(abs(left-w)<1.4)&(abs(right-w)<1.4)
# Keep poles outside active traffic. Prefer sidewalks over grass verges.
ok=(w>=3.5)&(w<=14)&(side|((edge<=1)&(w<8)))&(left>2.5)&(right>2.5)
ok&=~((p[:,0]>-700)&(p[:,0]<320)&(abs(p[:,1])<380))
lamps=[]
bins=defaultdict(list)
for i in np.argsort(-side.astype(int),kind='stable'):
    if not ok[i]:continue
    x,z=p[i]-.67*n[i]
    a,b=int(x//36),int(z//36)
    limit=24 if side[i] else 35
    if any((x-u)**2+(z-v)**2<limit**2 for j in range(a-1,a+2) for k in range(b-1,b+2) for u,v in bins[j,k]):continue
    bins[a,b].append((x,z))
    lamps.append((x,z,math.atan2(*n[i]),int(side[i])))
# One side per carriageway, short broken lines only on wide, parallel runs.
ok=straight&(w>=6.5)&(w<=13.5)&(n[:,0]>.01)&(edge!=7)
center=p+n*((left+right+w*2)/8)[:,None]
dashes=np.column_stack([center,np.arctan2(t[:,1],t[:,0]),w])[ok]
def encode(rows):
    return np.round(np.array(rows)*[4,4,5000,10]).astype('<i2').tobytes()
print(len(lamps),'lights',len(dashes),'stripes')
Path('assets/verges.bin').write_bytes(zlib.compress(len(lamps).to_bytes(4,'little')+encode(lamps)+encode(dashes)))
names=[]
for f in json.loads(Path('data/sg-LOCPOS.json').read_text()):
    x,y=f['geometry']['coordinates']
    props=f['properties']
    names.append([round(x-2746200),round(1254400-y),round(props['Ori'],1),props['Strassenname']])
Path('assets/names.json').write_text(json.dumps(names,separators=(',',':'),ensure_ascii=False))
