import urllib.request, zipfile, io, os, re
os.makedirs("/tmp/sw", exist_ok=True)
for mod in ["MHCC", "Barnes", "KD", "TDavid", "WEB", "Webster", "engwebp", "eng-web", "World"]:
    try:
        d = urllib.request.urlopen(f"https://www.crosswire.org/ftpmirror/pub/sword/packages/rawzip/{mod}.zip", timeout=120).read()
        zipfile.ZipFile(io.BytesIO(d)).extractall("/tmp/sw"); print(mod, "downloaded", len(d))
    except Exception as e:
        print(mod, "FAILED", e)
# Treat commentaries as Bibles: same block format.
for f in os.listdir("/tmp/sw/mods.d"):
    p = "/tmp/sw/mods.d/" + f; t = open(p, errors="replace").read()
    t = re.sub(r"ModDrv=zCom4", "ModDrv=zText4", t); t = re.sub(r"ModDrv=zCom\b", "ModDrv=zText", t)
    open(p, "w").write(t)
from pysword.modules import SwordModules
m = SwordModules("/tmp/sw"); found = m.parse_modules(); print(list(found))
for k in found:
    try:
        b = m.get_bible_from_module(k)
        for ref in [("john",3,16),("ps",23,1),("gen",1,1)]:
            r = b.get(books=[ref[0]], chapters=[ref[1]], verses=[ref[2]], clean=False)
            print("==", k, ref, len(r), repr(r[:300]))
    except Exception as e:
        print("==", k, "ERR", e)
