import requests, json, time
from pathlib import Path
import sys
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlparse
ROOT=Path(__file__).resolve().parent/'data'
ROOT.mkdir(exist_ok=True)
headers={'User-Agent': 'StGallenSwingPrototype/0.1 (https://openai.com/codex/)'}
def get(url):
    if urlparse(url).hostname != "data.geo.admin.ch":
        raise ValueError(url)
    for retry in range(4):
        resp = requests.get(url,headers=headers,timeout=50)
        if resp.status_code == 429 or resp.status_code >= 500:
            time.sleep(2**(retry+1))
            continue
        resp.raise_for_status()
        return resp
    resp.raise_for_status()
def catalog(code):
    path=ROOT/(code+'.json')
    if not path.exists():
        url='https://data.geo.admin.ch/api/stac/v1/collections/ch.swisstopo.'+code+'/items?bbox=9.28,47.37,9.47,47.47&limit=100'
        items=[]
        while url:
            d=get(url).json()
            items+=d['features']
            url=next((link['href'] for link in d['links'] if link['rel']=='next'),None)
        path.write_text(json.dumps(items))
    return json.loads(path.read_text())
def download(asset):
    target=ROOT/asset['href'].split('/')[-1]
    if not target.exists():
        data=get(asset["href"]).content
        target.write_bytes(data)
        print('Download',target.name,round(len(data)*1e-6,1),flush=True)
    return str(target)
def check(code):
    try:
        d=catalog(code)
        print(code,len(d),d[-1]['id'],list(d[-1]['assets'])[:12],flush=True)
    except Exception as ex:
        print(str(ex),flush=True)
if __name__=='__main__':
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(check,sys.argv[1:]))
