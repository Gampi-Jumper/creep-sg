from pathlib import Path
import numpy as np,rasterio as geo,zlib,struct
buf=zlib.decompress(Path('assets/houses.bin').read_bytes())
data=np.zeros((65536,4),np.uint8)
with geo.open('assets/court.jpg') as f: rgb=f.read()
off=4
for k in range(struct.unpack_from('<I',buf)[0]):
    x,z,size=struct.unpack_from('<hhI',buf,off)
    off+=8
    end=off+size
    if x>=-1100 and x<=700 and z>=-600 and z<=800:
        while off<end:
            count,base,kind,seed=struct.unpack_from('<HhHH',buf,off)
            off+=8
            t=np.frombuffer(buf,dtype='<i2',count=count*9,offset=off).reshape(-1,3,3)/50+[x,0,z]
            off+=count*18
            normals=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])
            area=normals[:,1]
            poly=t[area>1.5]
            if len(poly)==0:continue
            poly=poly[np.argsort(-area[area>1.5])[:12]]
            a,b,c=poly.transpose(1,0,2)
            probes=np.concatenate([(a+b+c)/3,.6*a+.2*(b+c),.6*b+.2*(a+c),.6*c+.2*(a+b)])
            u=((probes[:,0]+1000)*3.84).astype(int)
            v=((probes[:,2]+500)*3.84).astype(int)
            if u.min()<3 or v.min()<3 or u.max()>6140 or v.max()>4604:continue
            vals=np.concatenate([rgb[:,v+dz,u+dx] for dx in (-2,0,2) for dz in (-2,0,2)],axis=1).astype(float)
            data[seed,:3]=np.percentile(vals,63,axis=1).round().astype('u1')
            data[seed,3]=255
    off=end
print('Roof colours',np.count_nonzero(data[:,3]),np.percentile(data[data[:,3]!=0,:3],[10,25,50,75,90],axis=0))
Path('assets/tint.bin').write_bytes(zlib.compress(data.tobytes()))
