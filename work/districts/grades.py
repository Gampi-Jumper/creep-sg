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
    a,b=max(0,j-12),min(len(world),j+268)
    band=coarse[2*a:2*b,:].reshape(b-a,2,5632,2)
    road=(band==7).mean(axis=(1,3),dtype='f')
    walk=(band==6).mean(axis=(1,3),dtype='f')
    weight=road**2
    influence=gaussian_filter(weight,1.48)
    baseline=gaussian_filter(weight*world[a:b],1.48)/np.maximum(influence,.00001)
    ratio=np.clip((walk+road)*1.7,0,1)*np.clip((influence-.045)*7,0,1)
    blend=world[a:b]+np.clip(baseline-world[a:b],-3.5,3.5)*ratio
    smooth[j:j+256]=blend[j-a:j-a+256]
y=np.where(inside,np.round((smooth-650)*16),-32768).astype('<i2')
d=np.diff(y,axis=1,prepend=np.zeros((len(y),1),'<i2'))
Path('assets/grades.bin').write_bytes(zlib.compress(d.tobytes(),7))
