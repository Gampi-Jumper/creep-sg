from pathlib import Path
import json,sys,zlib,struct,math
import numpy as np
import rasterio as rio
from rasterio.enums import Resampling
import shapely
from shapely.geometry import shape
from scipy import ndimage
from gdb import *
root=Path("data").resolve()
assets=Path("assets")
assets.mkdir(exist_ok=True)
city=shape(json.loads((root/'city.json').read_text()))
border=city.buffer(240)
shapely.prepare(border)
ref=[2746200.,1254400.,650.]
west,north=2739000,1259000
def jpeg(name,img,quality):
    with rio.open(assets/(name+'.jpg'),'w',width=img.shape[-1],height=img.shape[-2],driver='JPEG',count=3,dtype='uint8',quality=quality) as jpg:
        jpg.write(img)
def pack(name,data):
    packed=zlib.compress(data,7)
    (assets/(name+".bin")).write_bytes(packed)
    print(name,len(data),len(packed))
def terrain():
    world=np.zeros((4500,6500),np.float32)
    photo=np.zeros((3,4500,6500),np.uint8)
    for f in root.glob('swiss*.tif'):
        with rio.open(f) as ds:
            z=int((north-ds.bounds.top)/2)
            x=int((ds.bounds.left-west)/2)
            if ds.count==1:
                world[z:z+500,x:x+500]=ds.read(1)
            else:
                photo[:,z:z+500,x:x+500]=ds.read()
    # Fill the far scenery, outside downloaded tiles, with the adjacent hillside colours and heights.
    tiles=world[250::500,250::500]
    missing=tiles<=0
    zi,xi=ndimage.distance_transform_edt(missing,return_distances=False,return_indices=True)
    for z,x in zip(*np.nonzero(missing)):
        a,b=zi[z,x],xi[z,x]
        rows=slice(a*500,a*500+500)
        cols=slice(b*500,b*500+500)
        h=world[rows,cols]
        p=photo[:,rows,cols]
        if (z-a)%2: h=h[::-1];p=p[:,::-1]
        if (x-b)%2: h=h[:,::-1];p=p[:,:,::-1]
        world[z*500:(z+1)*500,x*500:(x+1)*500]=h
        photo[:,z*500:(z+1)*500,x*500:(x+1)*500]=p
    def encode(grid):
        vals=np.round((grid-650)*25).astype('<i2')
        return np.diff(vals,axis=1,prepend=np.zeros((len(vals),1),'<i2')).tobytes()
    h=ndimage.uniform_filter(world,size=3)[2::4,2::4]
    pack('height',encode(h)+encode(world[1900:2700,3200:4000]))
    jpeg('hill',photo[:,::2,::2],80)
    with rio.open(root/'abbey.tif') as ds:
        jpeg('court',ds.read(out_shape=(3,3072,3072),resampling=Resampling.average),83)
    print(world.min(),world.max(),h.shape,flush=True)
    np.save('world.npy',world)
    # Tree canopy sites, sampled from green orthophoto pixels above a local contrast threshold.
    rng=np.random.default_rng(1177)
    xx=rng.integers(0,6500,1800000)
    zz=rng.integers(0,4500,1800000)
    r,g,b=photo[:,zz,xx].astype('f')
    veg=(g>r*1.09)&(g>b*1.2)&(g<114)&(g>32)
    xx=xx[veg]
    zz=zz[veg]
    x=xx*2-7200
    z=zz*2-4600
    inside=shapely.contains_xy(city.buffer(440),x+ref[0],ref[1]-z)
    court=(x>-43)&(x<168)&(z>-14)&(z<169)
    keep=inside&(~court)
    indices=np.unique((xx[keep]//4)*2048+zz[keep]//4,return_index=True)[1]
    tree=np.stack([x[keep][indices],z[keep][indices]],axis=1).astype('<i2')
    print(len(tree),'trees')
    pack("trees",tree.tobytes())
def houses():
    from collections import defaultdict
    cells=defaultdict(list)
    count=0
    inside=0
    nfaces=0
    heights=[]
    markers=[]
    for path in sorted(root.glob('*.gdb.zip')):
        for name,layer in gdb(path):
            if name!='Building_solid': continue
            for i in range(NumFeatures(layer,0)):
                f=Next(layer)
                if not Geom(f):
                    Destroy(f)
                    continue
                data=raw(Geom(f))
                Destroy(f)
                assert (len(data)-9)%109==0 and int.from_bytes(data[5:9],'little')==(len(data)-9)//109
                t=np.ndarray(((len(data)-9)//109,3,3),dtype='<f8',buffer=data,offset=22,strides=(109,24,8)).copy()
                if not len(t):continue
                v=t.reshape(-1,3)
                mid=(v.min(axis=0)+v.max(axis=0))*.5
                if not shapely.contains_xy(border,mid[0],mid[1]): continue
                inside+=int(shapely.contains_xy(city,mid[0],mid[1]))
                v-=ref
                v[:,1]*=-1
                x,z,y=v[v[:,2].argmax()]
                low=v[:,2].min()
                kind=0
                if abs(x-74)<9 and abs(z-95)<13 and abs(y-86.65)<1:kind=1
                if abs(x-25)<4 and abs(z-117)<4 and y>59:kind=2
                if abs(x-62)<5 and abs(z+41)<5 and y>89:kind=3
                if -45<x<175 and 15<z<193 and kind==0:kind=4
                # Winding in the source is inwards. Store coordinates in metres, Y up, Z south.
                t=t[:,[0,2,1],:][:,:,[0,2,1]]
                cx=int(np.round((mid[0]-ref[0])/200))*200
                cz=int(np.round((ref[1]-mid[1])/200))*200
                points=(t-[cx,0,cz])*50
                assert np.max(abs(points))<32768
                points=np.round(points).astype('<i2')
                miny=round(low*50)
                block=struct.pack('<HhHH',len(t),miny,kind,count)+points.tobytes()
                cells[cx,cz].append(block)
                nfaces+=len(t)
                if abs(x)<950 and abs(z)<900:heights.append([x,y,z,y-low,len(t),kind])
                if kind in [1,2,3]:
                    np.save('landmark'+str(kind)+'_'+str(count)+'.npy',t)
                    print('Landmark',kind,x,y,z,low,len(t))
                if abs(x)<240 and abs(z)<220:markers.append(t)
                count+=1
    file=struct.pack('<I',len(cells))
    for (x,z),buildings in sorted(cells.items()):
        cell=b''.join(buildings)
        file+=struct.pack('<hhI',x,z,len(cell))+cell
    pack('houses',file)
    np.save('center.npy',np.concatenate(markers))
    np.save('tall.npy',np.array(heights))
    print('Buildings',count,'in city',inside,'triangles',nfaces,'cells',len(cells))
    coords=shapely.get_coordinates(city.simplify(7))-ref[:2]
    coords[:,1]*=-1
    (assets/'edge.json').write_text(json.dumps(coords.round().astype(int).tolist(),separators=(',',':')))
if __name__=='__main__':
    if not sys.argv[1:] or 'terrain' in sys.argv:terrain()
    if not sys.argv[1:] or 'houses' in sys.argv:houses()
