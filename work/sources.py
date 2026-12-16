import requests,re,html,pathlib,urllib.parse,sys,concurrent.futures
directory=pathlib.Path(__file__).resolve().parent/'data'
def fetch(url,file):
    fp=directory/file
    if fp.exists():return fp.read_bytes()
    r=requests.get(url,headers={'User-Agent':'SkyhookStGallen/0.2 (non-commercial 3D geodata prototype; https://openai.com/codex/)'},timeout=60)
    r.raise_for_status()
    fp.write_bytes(r.content)
    return r.content
def task(name):
    if name=='commons':
        r=fetch('https://commons.wikimedia.org/wiki/Category:Exterior_of_Stiftskirche_St._Gallus_und_Otmar_(St._Gallen)','commons.html').decode()
        a=re.findall(r'<img[^>]*src="(https://thumb.wikimedia.org/wikipedia/commons/thumb/[^"]+)"',r)
        print('images',len(a))
        (directory/'thumbs.txt').write_text('\n'.join(a))
        for i,u in enumerate(a):print(i,urllib.parse.unquote(u.split('/')[-2])[:65])
    elif name.startswith('ref'):
        i=int(name[3:])
        url=(directory/'thumbs.txt').read_text().splitlines()[i]
        data=fetch(url,'ref%d.jpg'%i)
        print(i,len(data))
    elif name.startswith('large'):
        i=int(name[5:])
        url=(directory/'thumbs.txt').read_text().splitlines()[i]
        url=url.rsplit('/',1)[0].replace('/thumb/','/').replace('thumb.wikimedia','upload.wikimedia')
        print(i, url, len(fetch(url,'full%d.jpg'%i)))
        fetch('https://commons.wikimedia.org/wiki/File:'+url.split('/')[-1],'license%d.html'%i)
    elif 'puresky' in name:
        for res in ['4k','2k']:
            try:
                f=name+'_'+res+'.hdr'
                print(name,len(fetch('https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/'+res+'/'+f,f)))
                return
            except Exception as e: print(e)
    else:
        for part in ['diff','nor_gl']:
            f=name+'_'+part+'_1k.jpg'
            print(f,len(fetch('https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/'+name+'/'+f,f)))
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        for res in [pool.submit(task,a) for a in sys.argv[1:]]:
            try: res.result()
            except Exception as e:print(str(e))

