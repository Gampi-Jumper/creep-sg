"""Pack AV land cover into indexed scanlines, local metres, LV95 origin 2746200/1254400."""
from pathlib import Path
import json, zlib
import numpy as np
import shapely as sh
from affine import Affine
from rasterio.features import rasterize

west,north=-6656,-3584
width,height=11264,7168
scale=3
def layer(name):
    items=json.loads(Path('data/sg-'+name+'.json').read_text())
    shapes=sh.from_geojson([json.dumps(f['geometry']) for f in items])
    return np.array([f['properties'].get('Art') for f in items]),sh.transform(shapes,lambda a:(a-[2746200,1254400])*[1,-1])

def pack(name,data):
    buf=zlib.compress(data,7)
    Path('assets/'+name+'.bin').write_bytes(buf)
    print(name,len(buf),flush=True)

k,plans=layer('LCSF')
extra,objects=layer('SOSF')
codes={'Gebaeude':2,'uebrige_befestigte':1,'Bahn':3,'Gewaesser_stehendes':4,
       'Gewaesser_fliessendes':4,'Wasserbecken':4,'Trottoir':6,'Verkehrsinsel':6,'Strasse_Weg':7}
shapes=[(p,codes[t]) for t,p in zip(k,plans) if t in codes]
shapes.extend((p,5) for p,t in zip(objects,extra) if t in ['wichtige_Treppe','Bahnsteig'])
# Do not paint the deck onto the bottom of the valley.
raised=sh.STRtree([sh.Polygon([(x,z) for x,y,z in deck]) for deck in json.loads(Path('assets/decks.json').read_text())])
shapes.extend((p,7 if p.area>100 else 5) for p,t in zip(objects,extra)
              if t=='Bruecke_Passerelle' and not len(raised.query(p.representative_point(),predicate='within')))
tree=sh.STRtree([p for p,_ in shapes])
offsets=[0]
changes=[]
values=[]
# Keep a 1 m copy for testing how far back from a kerb a fixture can sit.
coarse=np.zeros((height,width),np.uint8)
for j in range(0,height,128):
    ids=tree.query(sh.box(west,north+j,west+width,north+j+128))
    if len(ids):
        buf=rasterize([shapes[i] for i in sorted(ids)],out_shape=(128*scale,width*scale),
              transform=Affine.translation(west,north+j)*Affine.scale(1/scale),dtype='uint8')
    else: buf=np.zeros((128*scale,width*scale),np.uint8)
    coarse[j:j+128]=buf[1::3,1::3]
    r,x=np.nonzero(buf[:,1:]!=buf[:,:-1])
    x+=1
    offsets.extend((offsets[-1]+np.bincount(r,minlength=len(buf)).cumsum()).tolist())
    changes.append(x.astype('<u2'))
    values.append(buf[r,x])
pack('network',np.array(offsets,'<u4').tobytes()+np.concatenate(changes).tobytes()+np.concatenate(values).tobytes())

np.save('data/sg-mask.npy',coarse)
