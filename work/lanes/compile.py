"""Rasterise the LV95 land cover in metre-space. Input extracts from geodienste.ch, AV 24."""
from dataset import *
from rasterio.features import rasterize
from affine import Affine
import scipy.ndimage as ndi,zlib,shapely
from collections import defaultdict
features=defaultdict(list)
for k,g in read('LCSF'):features[k].append(g)
def combine(keys):
 return ops.unary_union([make_valid(g) for k in keys for g in features[k]]).intersection(ge.box(-714,-394,330,394))
street=combine(['Strasse_Weg'])
sidewalk=combine(['Trottoir','Verkehrsinsel'])
greens=combine(['Gartenanlage','uebrige_humusierte','Acker_Wiese_Weide','geschlossener_Wald','uebrige_bestockte'])
# Paved pedestrian zone inside the ring. Class boundaries are a design estimate.
zone=ge.Polygon([(-145,-140),(-103,-174),(-71,-193),(-20,-201),(58,-208),(129,-150),(235,-46),(236,8),(160,112),(86,170),(29,213),(-54,236),(-103,171),(-151,81),(-159,30),(-160,-59)])
wide=ge.Polygon([(-173,-255),(-75,-275),(136,-260),(86,-206),(-116,-152)])
zone=zone.difference(wide.buffer(-6))
outside=street.difference(zone)
origin=(-704,-384)
scale=4
w,h=4096,3072
base=Affine.translation(*origin)*Affine.scale(.25,.25)
# 0 green, 80 courtyard, 160 lanes, 240 vehicle road. Driveway detail is in the two SDFs.
field=np.zeros((h,w,4),np.uint8)
field[:,:,2]=rasterize([(greens,0),(zone,160),(outside,240)],out_shape=(h,w),transform=base,fill=80,dtype=np.uint8)
# Capture both sides of the road edge and curb, supersampled before filtering.
for ch,shape,scaleDist in [(0,street,24),(1,sidewalk,60)]:
 polygons=[p for p in shapely.get_parts(shape) if p.area>.003]
 tree=shapely.STRtree(polygons)
 aa=3
 for j in range(0,h,192):
  for i in range(0,w,512):
   pad=28
   ref=base*Affine.translation(i-pad,j-pad)*Affine.scale(1/aa,1/aa)
   win=ge.box(*(ref*(0,0)),*(ref*((512+pad*2)*aa,(192+pad*2)*aa)))
   local=[polygons[k] for k in tree.query(win)]
   if not local:continue
   t=rasterize(local,out_shape=((192+pad*2)*aa,(512+pad*2)*aa),transform=ref,dtype=np.uint8)
   def distance(k):
    d=ndi.distance_transform_edt(k)
    return np.maximum(0,d-.5)
   d=(distance(t)-distance(1-t))/(aa*4)
   d=d[pad*aa:-pad*aa,pad*aa:-pad*aa].reshape(192,aa,512,aa).mean(axis=(1,3))
   field[j:j+192,i:i+512,ch]=(128.5+d*scaleDist).clip(0,255).astype('uint8')
 print('field',ch,flush=True)

# Guide lines sampled on the cadastral plan. The street polygons, not these guides,
# set the actual widths, footpaths and intersections.
paths={
'Schmiedgasse':[[-76,48],[-55,31],[-42,16],[-32,8.3],[-19,.3],[-2,-11.5],[24,-30]],
'Toggenburggässlein':[[-31,7],[-37,-7],[-41,-22],[-48,-34]],
'Multergasse':[[-151,47],[-118,33],[-92,8],[-49,-30],[-11,-67],[1,-80]],
'Gallusstrasse':[[-18,181],[-28,121],[-24,88],[-6,59],[11,21],[28,3]],
'Rosengasse':[[-49,37],[-40,55],[-29,83]],
'Bankgasse':[[-68,48],[-79,66],[-68,85],[-44,119]],
'Webergasse':[[-119,40],[-106,84],[-94,129],[-61,168]],
'Marktgasse':[[-19,-224],[-16,-197],[-10,-174],[-10,-151],[2,-91],[21,-43],[36,-1],[58,45]],
'Spisergasse':[[4,-80],[36,-83],[66,-82],[110,-74],[142,-60],[161,-46],[233,-36]],
'Turmgasse':[[23,-35],[41,-45],[72,-53]],
'Kugelgasse':[[62,-203],[75,-159],[68,-81],[71,-48],[80,-19]],
'Neugasse':[[-12,-173],[-78,-143],[-96,-118],[-123,-72],[-143,-14],[-139,0],[-117,32]],
'Hinterlauben':[[-100,-47],[-55,-69],[2,-92]],
'Zeughausgasse':[[32,5],[113,-23],[150,-18],[206,-6]],
'Poststrasse':[[-454,90],[-343,31],[-250,-22],[-178,-57]],
'Oberer Graben':[[-179,-194],[-158,-161],[-151,-136],[-162,-100],[-173,-62],[-180,-27],[-183,-7],[-183,7],[-180,27],[-176,55],[-166,96],[-156,127],[-143,170],[-122,230]],
'St. Leonhard-Strasse':[[-475,256],[-341,141],[-264,77],[-214,42],[-191,18],[-182,3]],
'Burggraben':[[81,-240],[109,-226],[165,-187],[206,-137],[229,-103],[248,-31]],
'Moosbruggstrasse':[[247,-36],[235,9],[208,67],[163,129],[126,164],[91,195],[65,216]],
'Marktplatz':[[-155,-194],[-108,-201],[-69,-223],[-36,-245],[62,-254]],
}
# Distance to a drainage course, following the visible bend of each pedestrian lane.
drain=[]
for name,points in list(paths.items())[:14]:
 l=ge.LineString(points)
 drain.append(l.intersection(street.buffer(-.36)))
roads=[d for d in drain if not d.is_empty]
field[:,:,3]=255
ix,iz=2020,680
g=base*Affine.translation(ix,iz)*Affine.scale(1/3,1/3)
u=rasterize(roads,out_shape=(5700,5400),transform=g,dtype=np.uint8)
field[iz:iz+1900,ix:ix+1800,3]=np.minimum(255,ndi.distance_transform_edt(1-u)[1::3,1::3]*5.3333+.5).astype(np.uint8)
# Low-frequency colour layer uses the actual lawn polygons, including in the centre.
field[:,:,2][rasterize([greens],out_shape=(h,w),transform=base,dtype=np.uint8)==1]=0
asset=here.parent/'assets'
(asset/'roads.bin').write_bytes(zlib.compress(field.tobytes(),7))
# Preserve the survey's vector edges for vertical kerbs.
def runs(g,minlength):
 for a in shapely.get_parts(g):
  if a.geom_type=='LineString' and a.length>minlength:
   yield [[round(x,2),round(y,2)] for x,y in a.simplify(.025).coords]
curbs=sidewalk.boundary.intersection(street.buffer(.046))
edges=list(runs(ops.linemerge(curbs),.45))
rails=[]
for k,l in read('SOLI',['Bahngeleise']):
 rails.extend(runs(l.intersection(ge.box(-669,-340,308,265)),1.5))
avnames=set(k for k,g in read('LOCPOS'))
print('kerbs, rails, names',len(edges),len(rails),set(paths)-avnames)
d={'curbs':edges,'rails':rails,'paths':paths}
(asset/'streetplan.json').write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')))
