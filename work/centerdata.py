from catalog import *
codes=['2745-1254','2746-1254','2745-1253','2746-1253']
def citydata(code,size):
    if 'surface' in code:
        url='https://data.geo.admin.ch/api/stac/v1/collections/ch.swisstopo.'+code+'/items?bbox=9.357,47.414,9.385,47.43&limit=100'
        data=get(url).json()['features']
        print(len(data),data[0]['id'],list(data[0]['assets'])[:3],flush=True)
        (ROOT/'dsm.json').write_text(json.dumps(data))
    else:data=catalog(code)
    for tile in codes:
        if 'image' in code and tile=='2746-1254':continue
        sub=sorted([f for f in data if tile in f['id']],key=lambda f:f['id'])
        if not sub: continue
        for name,a in sub[-1]['assets'].items():
            if name.endswith('.tif') and size in name:
                try: download(a)
                except Exception as e:print(str(e),flush=True)
with ThreadPoolExecutor(3) as pool:
    rs=[pool.submit(citydata,*arg) for arg in [('swissalti3d','0.5'),('swissimage-dop10','0.1'),('swisssurface3d-raster','0.5')]]
    for r in rs: r.result()

