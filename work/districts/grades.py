"""Grade the surveyed road margins using nearby carriageway elevations."""
import numpy as np
import shapely as sh
from pathlib import Path
from scipy.ndimage import gaussian_filter
from affine import Affine
from rasterio.features import rasterize
import zlib

world=np.load('world.npy',mmap_mode='r')[508:4092,272:5904]
coarse=np.load('data/sg-mask.npy',mmap_mode='r')
mask=sh.from_geojson(Path('data/city.json').read_text()).buffer(90)
inside=rasterize([(mask,1)],out_shape=world.shape,transform=Affine(2,0,2739544,0,-2,1257984))
smooth=world.copy()
for j in range(0,len(world),256):
    a,b=max(0,j-28),min(len(world),j+284)
    band=coarse[2*a:2*b,:].reshape(b-a,2,5632,2)
    road=(band==7).mean(axis=(1,3),dtype='f')
    walk=(band==6).mean(axis=(1,3),dtype='f')
    # Keep footpaths and pavements continuous where no road centre is present.
    paths=(band==5).mean(axis=(1,3),dtype='f')
    weight=road**2+.28*walk+.16*paths
    influence=gaussian_filter(weight,1.48)
    baseline=gaussian_filter(weight*world[a:b],1.48)/np.maximum(influence,.00001)
    ratio=np.clip((walk+road+paths)*1.65,0,1)*np.clip((influence-.025)*8,0,1)
    blend=world[a:b]+np.clip(baseline-world[a:b],-3.5,3.5)*ratio
    # Diffuse local ridges, not the overall hillside. A constant grade has
    # zero second derivative and is unchanged. Protect the surveyed shore.
    mobility=np.maximum(ratio,np.clip(gaussian_filter(road+paths+walk,1.12)*1.6,0,1))
    wet=(band==4).mean(axis=(1,3),dtype='f')
    for _ in range(3):
        curvature=gaussian_filter(blend,.94)-blend
        strength=np.clip((np.abs(curvature)-.03)*2.4,0,1)
        blend+=np.clip(curvature,-1.05,1.05)*strength*(.36+.56*mobility)*(1-wet)
    # Redistribute excessive height differences only between adjoining
    # walkable cells. Do not average across gaps, streams or green banks.
    paved=(road+walk+paths>0) & (wet<.5)
    edges=[]
    for axis in (0,1):
        v=blend if axis==0 else blend.T
        mask=paved if axis==0 else paved.T
        rows,cols=np.nonzero(mask[1:] & mask[:-1] & (np.abs(np.diff(v,axis=0))>.26))
        edges.append((v,rows,cols))
    limit=blend.copy()
    for _ in range(14):
        for v,r,c in edges:
            delta=v[r+1,c]-v[r,c]
            excess=(delta-np.clip(delta,-.48,.48))*.32
            v[r,c]+=excess
            v[r+1,c]-=excess
        np.clip(blend,limit-1.8,limit+1.8,out=blend)
    smooth[j:j+256]=blend[j-a:j-a+256]
y=np.where(inside,np.round((smooth-650)*16),-32768).astype('<i2')
d=np.diff(y,axis=1,prepend=np.zeros((len(y),1),'<i2'))
Path('assets/grades.bin').write_bytes(zlib.compress(d.tobytes(),7))
