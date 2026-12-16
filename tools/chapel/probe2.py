import urllib.request, zipfile, io, re, os
os.makedirs("/tmp/sw", exist_ok=True)
for mod in ["TSK", "Luther"]:
    d = urllib.request.urlopen(f"https://www.crosswire.org/ftpmirror/pub/sword/packages/rawzip/{mod}.zip", timeout=300).read()
    zipfile.ZipFile(io.BytesIO(d)).extractall("/tmp/sw")
for f in os.listdir("/tmp/sw/mods.d"):
    p="/tmp/sw/mods.d/"+f; t=open(p,errors="replace").read(); print(f, re.findall(r"(ModDrv|SourceType|Versification)=(.*)",t))
    t=re.sub(r"ModDrv=zCom4","ModDrv=zText4",t); t=re.sub(r"ModDrv=zCom\b","ModDrv=zText",t); open(p,"w").write(t)
from pysword.modules import SwordModules
m=SwordModules("/tmp/sw"); f=m.parse_modules()
t=m.get_bible_from_module("TSK"); print(repr(t.get(books=["john"],chapters=[3],verses=[16],clean=False)[:600]))
l=m.get_bible_from_module("Luther")
for v in [1,2,16]: print(v, repr(l.get(books=["john"],chapters=[3],verses=[v],clean=False)[:200]))
for u in ["https://raw.githubusercontent.com/scrollmapper/bible_databases/master/csv/t_web.csv","https://raw.githubusercontent.com/scrollmapper/bible_databases/2024/formats/json/WEB.json","https://api.github.com/repos/scrollmapper/bible_databases/contents/formats/json"]:
    try:
        r=urllib.request.urlopen(u,timeout=60).read(); print(u, len(r), r[:300])
    except Exception as e: print(u, e)
