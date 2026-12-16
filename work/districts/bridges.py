"""Extract long, raised AV decks with a linear grade between the abutments."""
import json
import numpy as np
import shapely as sh
from pathlib import Path

world=np.load('world.npy',mmap_mode='r')
features=json.loads(Path('data/sg-SOSF.json').read_text())
plans=sh.from_geojson([json.dumps(f['geometry']) for f in features if f['properties']['Art']=='Bruecke_Passerelle'])
plans=sh.transform(plans,lambda a:(a-[2746200,1254400])*[1,-1])
decks=[]
def ground(p):
    return world[((p[:,1]+4600)/2).astype(int),((p[:,0]+7200)/2).astype(int)]-650
for p in plans:
    q=p.simplify(.18)
    c=sh.get_coordinates(q.exterior)[:-1]
    edges=np.diff(sh.get_coordinates(q.minimum_rotated_rectangle),axis=0)
    v=edges[np.argmax(np.linalg.norm(edges,axis=1))]
    length=float(np.linalg.norm(v))
    if length<28 or q.area/length<1.3 or len(q.interiors): continue
    v/=length
    t=c@v
    lo,hi=t.min(),t.max()
    a,b=c[t<lo+3].mean(axis=0),c[t>hi-3].mean(axis=0)
    # Sample slightly beyond each end to avoid reading the slope below the deck.
    start,end=ground(np.array([a-v*1.7,b+v*1.7]))
    if abs(start-end)>length*.135: continue
    ys=ground(np.linspace(a,b,17))
    if max(np.linspace(start,end,17)-ys)<2.4: continue
    if -770<q.centroid.x<400 and abs(q.centroid.y)<400: continue
    y=start+(end-start)*(t-lo)/(hi-lo)+.115
    decks.append(np.column_stack([c[:,0],y,c[:,1]]).round(2).tolist())
Path('assets/decks.json').write_text(json.dumps(decks,separators=(',',':')))
print(len(decks),'decks',sum(map(len,decks)),'vertices')
