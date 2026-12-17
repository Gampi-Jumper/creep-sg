"""Run from work/ with Shapely 2 and NumPy. Indices refer to the archived SOLI export."""
import json,shapely as sh,numpy as np
def layer(items):
 return sh.transform(sh.from_geojson([json.dumps(f['geometry']) for f in items]),lambda a:(a-[2746200,1254400])*[1,-1])
tracks=layer(json.load(open('rail/sg.json'))['features'])
objects=json.load(open('data/sg-SOSF.json'))
decks=[sh.Polygon([(x,z) for x,y,z in deck]) for deck in json.load(open('assets/decks.json'))]


# Entire features already represented by the two running lines in rail/extract.py.
ab={1042,1041,1039,1104,1099,1100,1101,1102,1103,1030,1028,441,440,443,438,411,409,435,431,436,434,430,444,447,1166,1169,1164,448,803,423,422,442,439,412,410,437,433,432,445,446,429,1165,1167,1168,1163,802,421,420,419,418,417,416,415,414,413,428,427,426,425,424,392,391,390,389,388,1097,1096,1092,1095,1094,1093,1156,1155,1162,1160,1161,1158,1159,1157}

assert len(tracks)==1171
tunnels=layer([f for f in objects if f['properties']['Art']=='Tunnel_Unterfuehrung_Galerie'])
# Rosenberg, Galgentobel, Mühlegg and the short eastern covered section.
mask=sh.union_all(tunnels[[3,9,12,18]])
# Only spans followed by the railway, not roads that cross above it.
spans=sh.union_all([decks[i] for i in [12,27,33,37,38,39]])
out=[]
for i,line in enumerate(tracks):
    if i in ab: continue
    if i in [50,977]:
        assert line.hausdorff_distance(tracks[0 if i==50 else 875]) < .15
        continue
    narrow=i in (449,450,801,1031,1032,1040,1170)
    surface=line.difference(mask)
    for kind,geom in enumerate([surface.difference(spans),surface.intersection(spans),line.intersection(mask)]):
        for part in sh.get_parts(geom):
            if part.length < .015: continue
            points=np.rint(sh.get_coordinates(part)*100).astype(int)
            out.append([i,kind,int(narrow),*points.flatten().tolist()])
with open('assets/tracks.json','w') as f:
    json.dump(out,f,separators=(',',':'))
print(len(out),'sections')
