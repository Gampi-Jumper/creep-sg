from pathlib import Path
import numpy as np, rasterio as geo,zlib
from rasterio.windows import Window
src=Path('packCenter.py').read_text()
exec(src[src.index('path=Path'):src.index('def ortho()')])
ground=layer('swissalti3d')
dsm=layer('swisssurface3d-raster')
world=np.zeros((1200,1600),np.float32)
for step in range(3,246,2):
    dx=round(155/184*step)
    cast=dsm[step::2,dx::2]-step*.5*203/184
    frame=world[:len(cast),:cast.shape[1]]
    np.maximum(frame,cast,out=frame)
# Heights of shadows projected along the key light into each 1 m horizontal cell.
pack('shadow',np.clip(np.round((world-650)*1.4),0,255).astype('u1'))
