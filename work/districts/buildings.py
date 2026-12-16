"""Supplement swissBUILDINGS3D only where the cadastral footprint is absent."""
import json, zlib, struct
from collections import defaultdict
from pathlib import Path
import numpy as np
import shapely as sh

def existing():
    data = zlib.decompress(Path('assets/houses.bin').read_bytes())
    k = 4
    while k < len(data):
        x,z,size=struct.unpack_from('<hhI',data,k)
        k+=8
        end=k+size
        while k<end:
            count,base,kind,seed=struct.unpack_from('<HhHH',data,k)
            k+=8
            a=np.frombuffer(data,'<i2',count*9,k).reshape(-1,3,3)
            k+=18*count
            plan=a[:,:,[0,2]].astype(float)/50 + [x,z]
            faces=sh.polygons(plan)
            yield sh.union_all(faces[sh.area(faces)>.00001],grid_size=.02)

def to_local(v):
    return (v-[2746200,1254400])*[1,-1]

world=np.load('world.npy',mmap_mode='r')
def solid(poly,seed):
    p=sh.orient_polygons(poly.simplify(.12))
    coords=sh.get_coordinates(p)
    y=world[((coords[:,1]+4600)/2).astype(int),((coords[:,0]+7200)/2).astype(int)]-650
    base=float(y.min())-3
    # Estimate levels where only the plan is available. Set the roof above uphill entrances.
    levels=1 if p.area<66 else 2 if p.area<138 else 3 if p.area<370 else 4
    top=float(y.max())+levels*3.08+.45
    faces=[]
    for ring in sh.get_rings(p):
        pts=sh.get_coordinates(ring)
        for (x,z),(u,v) in zip(pts,pts[1:]):
            a,b,c,d=(x,base,z),(u,base,v),(u,top,v),(x,top,z)
            faces.extend([[a,d,c],[a,c,b]])
    for triangle in sh.get_parts(sh.constrained_delaunay_triangles(p)):
        pts=sh.get_coordinates(sh.orient_polygons(triangle,exterior_cw=True))[:3]
        faces.append([(x,top,z) for x,z in pts])
    x,z=np.round(np.mean(np.array(p.bounds).reshape(2,2),axis=0)/200).astype(int)*200
    pts=np.round((np.asarray(faces)-[x,0,z])*50)
    assert abs(pts).max()<32768
    return (x,z),struct.pack('<HhHH',len(faces),round(base*50),0,seed)+pts.astype('<i2').tobytes()

if __name__=='__main__':
    av=[json.dumps(f['geometry']) for f in json.loads(Path('data/sg-LCSF.json').read_text()) if f['properties']['Art']=='Gebaeude']
    plans=sh.transform(sh.from_geojson(av),to_local)
    roofs=np.array(list(existing()))
    tree=sh.STRtree(roofs)
    print(len(roofs),'3D solids',flush=True)
    tiles=defaultdict(bytes)
    extras=0
    for poly in plans:
        hits=roofs[tree.query(poly,predicate='intersects')]
        if len(hits) and sum(sh.area(sh.intersection(poly,hits)))>.05*poly.area:
            continue
        # No overlapping walls where an older roof extends into a new outline.
        remainder=poly.difference(sh.union_all(hits).buffer(.08)) if len(hits) else poly
        for part in sh.get_parts(remainder):
            if part.area<.5: continue
            key,data=solid(part,20000+extras)
            tiles[key]+=data
            extras+=1
    output=struct.pack('<I',len(tiles))+b''.join(struct.pack('<hhI',*k,len(v))+v for k,v in sorted(tiles.items()))
    Path('assets/infill.bin').write_bytes(zlib.compress(output,9))
    print(len(plans),'AV footprints',extras,'new solids')
