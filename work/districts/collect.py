"""Cache St.Gallen's municipal survey. Run from work/."""
import json
import re
import subprocess
from pathlib import Path

for layer in ['LCSF', 'LOCPOS', 'SOPT', 'SOSF']:
    base = ['curl', '-fsSG', '--retry', '2', '--max-time', '120',
            'https://geodienste.ch/db/av_0/deu',
            '--data', 'SERVICE=WFS&REQUEST=GetFeature&VERSION=2.0.0&TYPENAMES='+layer,
            '--data-urlencode', 'FILTER=<Filter><PropertyIsEqualTo><ValueReference>BFSNr</ValueReference><Literal>3203</Literal></PropertyIsEqualTo></Filter>']
    hits = subprocess.check_output(base+['--data','RESULTTYPE=hits'])
    count = int(re.search(rb'numberMatched="(\d+)"',hits)[1])
    print(layer, count, flush=True)
    features = []
    while len(features)<count:
        raw = subprocess.check_output(base+['--data', 'OUTPUTFORMAT=geojson&COUNT=8500&STARTINDEX='+str(len(features))])
        part = json.loads(raw)['features']
        assert part and all(str(f['properties']['BFSNr'])=='3203' for f in part)
        features.extend(part)
    assert len(features)==count
    Path('data/sg-'+layer+'.json').write_text(json.dumps(features,separators=(',',':')))
