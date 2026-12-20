"""Pack the verified offline build and the current project notes from this workspace."""
from pathlib import Path
import shutil
from zipfile import ZipFile, ZIP_DEFLATED

here = Path(__file__).resolve().parent
root = here.parent
out = root / 'outputs'
out.mkdir(exist_ok=True)
html = here / 'Nachtfall.html'
source = sorted((here / 'src').rglob('*'))
assets = sorted(f for f in (here / 'assets').iterdir() if f.name != 'shadow.bin')
files = [here / f for f in ('build.mjs','portraitAtlas.mjs','voices.mjs','check.mjs','cityObjects.mjs','package.json','package-lock.json','wrangler.jsonc','waffen.json')]
files += [f for f in source + assets if f.is_file() and not f.name.startswith('.')]
if any(f.stat().st_mtime > html.stat().st_mtime for f in files if f.name not in ('check.mjs', 'cityObjects.mjs')):
    raise SystemExit('Bitte zuerst die aktuelle Offline-Datei bauen und prüfen.')

# Resolve links for the separately downloadable archive.
notes = (root / 'README.md').read_text().replace('work/README.md','TECHNIK.md')
notes = notes.replace('work/waffen.json', 'waffen.json').replace('work/src/', 'src/').replace('work/assets/', 'assets/')
notes = '\n'.join(line for line in notes.splitlines() if '(outputs/' not in line and '(HANDOVER.md)' not in line)
notes = notes.replace('## Neu in dieser Ausgabe',
    'Zum Bauen im entpackten Ordner `npm ci` und `npm run build` ausführen. Danach `Nachtfall.html` öffnen. [Technik und Quellen](TECHNIK.md)\n\n## Neu in dieser Ausgabe')
notes = notes.replace(' Ältere Dateien mit dem Namen Skyhook gehören zu einem früheren Prototyp.', '')
folder = 'creep-sg/'
archive = out / 'Nachtfall-Quellcode.zip'
temp = archive.with_suffix('.zip.part')
with ZipFile(temp, 'w', ZIP_DEFLATED, compresslevel=6) as bundle:
    bundle.writestr(folder + 'README.md', notes + '\n')
    bundle.write(here / 'README.md', folder + 'TECHNIK.md')
    for f in files:
        bundle.write(f, folder + f.relative_to(here).as_posix())
with ZipFile(temp) as bundle:
    if bundle.testzip() is not None:
        raise SystemExit('ZIP-Prüfung fehlgeschlagen.')
temp.replace(archive)
shutil.copyfile(html, out / 'Nachtfall-St-Gallen.html')
for name, title in [('Marktplatz','Marktplatz'), ('Bahnhof','Bahnhof'), ('Ost','Unterfuehrung'),
                    ('West','Westpassage'), ('Perrons','Perrons'), ('Rondelle','Rondelle'), ('Treppe','Treppe')]:
    pic = here / 'transit' / (name + '.jpg')
    if pic.is_file() and pic.stat().st_mtime >= html.stat().st_mtime:
        shutil.copyfile(pic, out / ('Nachtfall-' + title + '.jpg'))
for name, title in [('Bohl','Marktplatz'), ('AB','Bahnhof-AB'), ('Notkersegg','Notkersegg'),
                    ('Gasse','Gasse'), ('Salon','Innenraum'), ('Einstieg','Einstieg'), ('Dach','Dachlinie'), ('Turm','Bahnhof-Turm'), ('StLaurenzen','St-Laurenzen'), ('Tram','Tram'), ('Bus','Bus'),
                    ('Bahnhof','Bahnhof'), ('Ost','Unterfuehrung'), ('West','Westpassage')]:
    pic = here / 'rail' / (name + '.jpg')
    if pic.is_file() and pic.stat().st_mtime >= html.stat().st_mtime:
        shutil.copyfile(pic, out / ('Nachtfall-' + title + '.jpg'))
print('Offline-Spiel und Quellcode inklusive Projektstand aktualisiert.')
