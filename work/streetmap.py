from PIL import Image,ImageDraw
import numpy as np,struct,zlib
buf=zlib.decompress(open('assets/houses.bin','rb').read())
def houses(radius=510):
 off=4
 for k in range(struct.unpack_from('<I',buf)[0]):
    x,z,size=struct.unpack_from('<hhI',buf,off);off+=8
    end=off+size
    if abs(x)<radius and abs(z)<radius:
        while off<end:
            count,base,kind,seed=struct.unpack_from('<HhHH',buf,off)
            off+=8
            t=np.frombuffer(buf,dtype='<i2',count=count*9,offset=off).reshape(-1,3,3)/50+[x,0,z]
            off+=count*18
            yield seed,kind,t
    off=end
if __name__=='__main__':
 im=Image.new('RGB',(1400,1150),'#e4e4e4');d=ImageDraw.Draw(im)
 for seed,kind,t in houses():
    n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])
    for tri in t[n[:,1]>.01]:
        d.polygon([(int(800+x*4),int(600+z*4)) for x,y,z in tri], fill=(69+seed%22,80+seed%20,99+seed%28) if not kind else '#293b23')
 for i in range(0,1400,40):
    for j in range(0,1150,40):
        d.point((i,j),'orange')
        if i%80==0 and j%80==40:d.text((i,j),str(i//4-200)+','+str(j//4-150),'#d08452')
 im.save('streetplan.png')
