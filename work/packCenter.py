from pathlib import Path
import numpy as np, rasterio as geo, zlib
from rasterio.enums import Resampling
from scipy import ndimage as nd
from rasterio.windows import Window
path=Path('data')
def pack(name,values):
    output=zlib.compress(values.tobytes(),8)
    Path('assets',name+'.bin').write_bytes(output)
    print(name,values.shape,len(output),flush=True)
def layer(code):
    raster = np.empty((2400,3200),dtype='f')
    for j in range(2):
        for i in range(2):
            key=str(2745+i)+'-'+str(1254-j)
            p=next(path.glob(code+'_*_'+key+'_0.5*.tif'))
            with geo.open(p) as dataset:
                win=Window(400 if i==0 else 0,200 if j==0 else 0,1600,1800 if j==0 else 600)
                raster[j*1800:j*1800+win.height,i*1600:i*1600+1600]=dataset.read(1,window=win)
    print(code,raster.min(),raster.max(),flush=True)
    return raster
def ortho():
    rgb=np.empty((3,4608,6144),dtype=np.uint8)
    for j in range(2):
        for i in range(2):
            key=str(2745+i)+'-'+str(1254-j)
            p=path/'abbey.tif' if (i==1 and j==0) else next(path.glob('swissimage-dop10_2025_'+key+'_0.1*.tif'))
            with geo.open(p) as dataset:
                win=Window(2000 if not i else 0,1000 if not j else 0,8000,9000 if not j else 3000)
                height=3456 if not j else 1152
                rgb[:,j*3456:j*3456+height,i*3072:(i+1)*3072]=dataset.read(window=win,out_shape=(3,height,3072),resampling=Resampling.bilinear)
    with geo.open('assets/court.jpg','w',width=6144,height=4608,driver='JPEG',count=3,dtype='uint8',quality=85) as dest: dest.write(rgb)
    return rgb
base=layer('swissalti3d')
top=layer('swisssurface3d-raster')
# LV95 grid pixel centres at (-999.75,-499.75), relative height in 2 cm units.
encoded=np.round((base-650)*50).astype('<i2')
pack('center',np.diff(encoded,axis=1,prepend=np.zeros((2400,1),dtype='<i2')))
print("height samples",base[1190,2150],base[1250,2140],base[990,1950])
rgb=ortho()
# Vegetation peaks: non-max suppression by canopy radius on dsm, then local chromatic classification.
r,g,b=rgb.astype(np.int16)
foliage=(g>r*1.024)&(g>b*1.15)&(g-b>8)&(g>34)
confidence=nd.uniform_filter(foliage.astype('f'),size=18)
above=np.maximum(0,top-base)
smooth=nd.gaussian_filter(above,1.4)
zs,xs=np.nonzero((smooth==nd.maximum_filter(smooth,size=13))&(smooth>3.25))
scores=confidence[np.floor((zs+.5)*1.92).astype(int),np.floor((xs+.5)*1.92).astype(int)]
where=np.flatnonzero(scores>.44)
pts=[]
density=np.zeros_like(base,dtype=bool)
for k in where[np.argsort(-smooth[zs[where],xs[where]])]:
    z,x=zs[k],xs[k]
    height=above[z,x]
    if density[z,x] or height>35 or height<3:continue
    radius=max(6,min(13,int(height*.61)))
    density[max(0,z-radius):z+radius,max(0,x-radius):x+radius]=True
    w=np.mean(above[max(0,z-7):z+8,max(0,x-7):x+8]>height*.52)
    crown=np.clip(7.5*np.sqrt(w),2.4,height*.95)
    pts.append([x*2-3999,z*2-1999,round(height*50),round(crown*50)])
pack('canopy',np.array(pts,dtype='<i2'))
# Horizon test in 12 directions using surveyed roof/crown heights. Factors for diffuse skylight and narrow courtyards.
shade=np.zeros_like(base)
for a in np.arange(12)*np.pi/6:
    horizon=np.zeros_like(base)
    for s in [3,7,13,22,40,72,123]:
        dz,dx=round(s*np.sin(a)),round(s*np.cos(a))
        dest=(slice(max(dz,0),min(2400,2400+dz)),slice(max(dx,0),min(3200,3200+dx)))
        src=(slice(max(-dz,0),min(2400,2400-dz)),slice(max(-dx,0),min(3200,3200-dx)))
        diff=(top[src]-base[dest])/(.5*s)
        np.maximum(horizon[dest],diff,out=horizon[dest])
    shade+=horizon/np.sqrt(1+horizon*horizon)
ao=nd.gaussian_filter(shade/12,1.4)
pack('horizon',np.round(255-152*ao[1::2,1::2]).astype('u1'))

