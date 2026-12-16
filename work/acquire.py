from catalog import *
import pyogrio, shapely, pyproj
from shapely.geometry import shape,box,mapping

boundary=download(next(a for name,a in catalog('swissboundaries3d')[-1]['assets'].items() if name.endswith('.gpkg.zip')))
path='/vsizip/'+boundary
layers=pyogrio.list_layers(path)
print(layers,flush=True)
layer='tlm_hoheitsgebiet'
data=pyogrio.raw.read(path,layer=layer)
field=next(i for i,x in enumerate(data[0]['fields']) if x.lower()=='name')
city=shapely.force_2d(shapely.from_wkb(data[2][list(data[3][field]).index('St. Gallen')]))
print(city.bounds,city.area/1e6,flush=True)
(ROOT/'city.json').write_text(json.dumps(mapping(city)))
to_lv95=pyproj.Transformer.from_crs(4326,2056,always_xy=True)
assets=[]
buildings={}
for f in catalog('swissbuildings3d_3_0'):
    if len(f['id'].split('_'))!=5: continue
    area=shapely.transform(shape(f['geometry']),to_lv95.transform,interleaved=False)
    if city.buffer(130).intersects(area):
        buildings[f['id'].split('_')[-1]]=next(a for name,a in f['assets'].items() if name.endswith('.gdb.zip'))
print(buildings.keys(),flush=True)
assets.extend(buildings.values())
for code in ['swissalti3d','swissimage-dop10']:
    files={}
    for f in catalog(code):
        t=f['id'].split('_')[-1]
        x,y=[int(i)*1000 for i in t.split('-')]
        if city.buffer(390).intersects(box(x,y,x+1000,y+1000)):
            files[t]=next(a for name,a in f['assets'].items() if name.endswith('.tif') and '_2_2056' in name)
    assets.extend(files.values())
print(len(assets),'files',flush=True)
(ROOT/'manifest.json').write_text(json.dumps(assets))
with ThreadPoolExecutor(3) as pool:
    list(pool.map(download,assets))

