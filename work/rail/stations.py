import json,subprocess,urllib.parse
names=["Lustmühle","St. Gallen Riethüsli","St. Gallen Güterbahnhof","St. Gallen","St. Gallen Marktplatz","St. Gallen Spisertor","St. Gallen Schülerhaus","St. Gallen Birnbäumen","St. Gallen Notkersegg","Schwarzer Bären","Rank bei Speicher","Vögelinsegg"]
out={}
for name in names:
 url='https://api3.geo.admin.ch/rest/services/api/SearchServer?type=locations&origins=haltestellen&sr=2056&searchText='+urllib.parse.quote(name)
 data=subprocess.check_output(['curl','-fsSL','--max-time','15',url])
 for it in json.loads(data)['results']:
  a=it['attrs']
  if 'zug' in a['detail'].lower() or 'tram' in a['detail'].lower():
   p=[round(a['y']-2746200,2),round(1254400-a['x'],2)]
   print(name,a['detail'],p)
   out[name]=p
   break
 else: print(name,'?')
 json.dump(out,open('rail/stops.json','w'))
