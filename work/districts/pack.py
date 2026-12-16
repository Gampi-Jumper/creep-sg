"""Run from work/. AV 24.0, geodienste.ch/db/av_0/deu WFS 2.0.0, EPSG:2056.
LCSF west 2744670,1253270,2746330,1255860 and east 2746270,1253270,2747650,1255860.
SOLI rail 2744660,1253290,2745770,1254070. Cache as data/district-{west,east,rail}.json.
"""
import json, zlib
from pathlib import Path
import numpy as np
from affine import Affine
from rasterio.features import rasterize
from scipy.ndimage import distance_transform_edt
from shapely import geometry as geom, affinity

def features(name):
    for f in json.loads(Path('data/district-'+name+'.json').read_text())['features']:
        yield f['properties']['Art'], affinity.affine_transform(
            geom.shape(f['geometry']), [1,0,0,-1,-2746200,1254400])

# Red encodes surface, green is signed shore distance in eighths of a metre.
codes = {'Gartenanlage':0, 'geschlossener_Wald':0, 'uebrige_humusierte':0,
         'Acker_Wiese_Weide':0, 'Gebaeude':62, 'Bahn':90, 'uebrige_befestigte':62,
         'Verkehrsinsel':156, 'Trottoir':156, 'Strasse_Weg':255}
surfaces, water = [], []
for name in ['east','west']:
    for k,p in features(name):
        if k in codes:
            surfaces.append((p,codes[k]))
        if k=='Gewaesser_stehendes' and p.area>400:
            water.append((p,1))
grid = Affine.translation(-1512,-1344)*Affine.scale(.75)
shape = (2944,3920)
field = np.zeros((*shape,2),np.uint8)
field[:,:,0] = rasterize(surfaces,out_shape=shape,transform=grid,dtype='uint8')
wet = rasterize(water,out_shape=shape,transform=grid,dtype='uint8')
# Compute distances in the eastern subwindow containing all the ponds.
s = np.s_[1050:,2100:]
d = distance_transform_edt(wet[s])-distance_transform_edt(1-wet[s])
field[s+(1,)] = (128 + (d-.5*np.sign(d))*6).clip(0,255)
Path('assets/districts.bin').write_bytes(zlib.compress(field.tobytes(),9))
# Local 2 m heights from swissALTI3D, as in pack_geo.py.
dem = np.load('world.npy',mmap_mode='r')[1628:2732,2844:4314]
values = np.round((dem-650)*25).astype('<i2')
Path('assets/relief.bin').write_bytes(zlib.compress(
    np.diff(values,axis=1,prepend=np.zeros((len(values),1),'<i2')).tobytes(),9))
# Track sections on the north side of the old freight shed.
rails = []
for k,p in features('rail'):
    if k!='Bahngeleise': continue
    line = p.intersection(geom.Point(-966,704).buffer(90))
    for part in getattr(line,'geoms',[line]):
        if part.length>3:
            rails.append([[round(u,2),round(v,2)] for u,v in part.simplify(.09).coords])
Path('assets/sidings.json').write_text(json.dumps(rails,separators=(',',':')))
print(len(rails),'rails',int(sum(geom.LineString(line).length for line in rails)),'metres')
