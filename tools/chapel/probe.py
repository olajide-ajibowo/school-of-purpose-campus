import urllib.request, zipfile, io, os, re
os.makedirs("/tmp/sw", exist_ok=True)
for mod in ["MHCC", "Barnes", "KD", "KJV", "WEB", "TSK", "TDavid"]:
    try:
        d = urllib.request.urlopen(f"https://www.crosswire.org/ftpmirror/pub/sword/packages/rawzip/{mod}.zip", timeout=120).read()
        zipfile.ZipFile(io.BytesIO(d)).extractall("/tmp/sw")
        print(mod, "downloaded", len(d))
    except Exception as e:
        print(mod, "FAILED", e)
for f in sorted(os.listdir("/tmp/sw/mods.d")):
    t = open("/tmp/sw/mods.d/" + f, errors="replace").read()
    print(f, re.search(r"ModDrv=(.*)", t).group(1), re.search(r"SourceType=(.*)", t).group(1) if "SourceType" in t else "", re.search(r"Versification=(.*)", t).group(1) if "Versification" in t else "KJV")
from pysword.modules import SwordModules
m = SwordModules("/tmp/sw"); found = m.parse_modules()
print(list(found))
for k in found:
    try:
        b = m.get_bible_from_module(k)
        print("==", k, repr(b.get(books=["john"], chapters=[3], verses=[16], clean=False)[:500]))
        print("   clean:", repr(b.get(books=["john"], chapters=[3], verses=[16], clean=True)[:200]))
    except Exception as e:
        print("==", k, "ERR", e)
