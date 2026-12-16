"""Supplement swissBUILDINGS3D only where the cadastral footprint is absent."""
import json, zlib, struct
from collections import defaultdict
from pathlib import Path
import numpy as np
import shapely as sh
from shapely.ops import split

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
    # Keep sheds and complex buildings flat. Split both end walls at the same
    # ridge intersections as the roof so the gable has no cracks or overhang.
    box=p.minimum_rotated_rectangle
    corners=sh.get_coordinates(box)
    edges=np.diff(corners,axis=0)
    direction=edges[np.argmax(np.linalg.norm(edges,axis=1))]
    direction/=np.linalg.norm(direction)
    normal=direction[::-1]*[1,-1]
    width=np.ptp(coords@normal)
    center=sh.get_coordinates(box.centroid)[0]
    parts=[p]
    if (25<p.area<330 and p.area>box.area*.84 and 3.4<width<16
            and not p.interiors and seed%5):
        line=sh.LineString([center-direction*150,center+direction*150])
        halves=list(split(p,line).geoms)
        if len(halves)==2 and min(t.area for t in halves)>p.area*.27:
            parts=halves
    def height(q):
        return top if len(parts)==1 else top+max(0,width*.5-abs((q-center)@normal))*.51
    faces=[]
    for part in parts:
        for ring in sh.get_rings(sh.orient_polygons(part)):
            pts=sh.get_coordinates(ring)
            for v1,v2 in zip(pts,pts[1:]):
                if len(parts)>1 and max(abs((v1-center)@normal),abs((v2-center)@normal))<1e-5: continue
                x,z=v1
                u,v=v2
                a,b,c,d=(x,base,z),(u,base,v),(u,height(v2),v),(x,height(v1),z)
                faces.extend([[a,d,c],[a,c,b]])
        for triangle in sh.get_parts(sh.constrained_delaunay_triangles(part)):
            pts=sh.get_coordinates(sh.orient_polygons(triangle,exterior_cw=True))[:3]
            faces.append([(v[0],height(v),v[1]) for v in pts])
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
