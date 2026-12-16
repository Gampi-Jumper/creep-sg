import ctypes as c
import pyogrio,sys
from pathlib import Path
lib=c.CDLL(str(next((Path(pyogrio.__file__).parent/'.dylibs').glob('libgdal*.dylib'))))
ptr=c.c_void_p
num=c.c_int
def bind(name,result,*args):
    f=getattr(lib,name)
    f.argtypes=args
    f.restype=result
    return f
lib.GDALAllRegister()
Open=bind('GDALOpenEx',ptr,c.c_char_p,num,ptr,ptr,ptr)
Count=bind('GDALDatasetGetLayerCount',num,ptr)
GetLayer=bind('GDALDatasetGetLayer',ptr,ptr,num)
Name=bind('OGR_L_GetName',c.c_char_p,ptr)
Next=bind('OGR_L_GetNextFeature',ptr,ptr)
NumFeatures=bind('OGR_L_GetFeatureCount',c.c_longlong,ptr,num)
Geom=bind('OGR_F_GetGeometryRef',ptr,ptr)
Destroy=bind('OGR_F_Destroy',None,ptr)
Close=bind('GDALClose',num,ptr)
Text=bind('OGR_G_ExportToIsoWkt',num,ptr,ptr)
GetSize=bind('OGR_G_WkbSize',num,ptr)
Export=bind('OGR_G_ExportToIsoWkb',num,ptr,num,ptr)
def raw(g):
    data=c.create_string_buffer(GetSize(g))
    Export(g,1,data)
    return data.raw
def gdb(path):
    ds=Open(('/vsizip/'+str(path)).encode(),4,None,None,None)
    assert ds
    for i in range(Count(ds)):
        layer=GetLayer(ds,i)
        yield Name(layer).decode(),layer
    Close(ds)
if __name__=='__main__':
    path=next(Path('data').resolve().glob('*1075-33*.zip'))
    for name,layer in gdb(path):
        feature=Next(layer)
        if not feature: continue
        geom=Geom(feature)
        if geom:
            wkt=c.c_char_p()
            Text(geom,c.byref(wkt))
            print(name,NumFeatures(layer,0),wkt.value[:275],raw(geom)[:25])
        Destroy(feature)

