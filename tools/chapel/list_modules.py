# Lists every commentary in the CrossWire SWORD repository with its licence.
import io, tarfile, urllib.request, configparser, re
data = urllib.request.urlopen("https://www.crosswire.org/ftpmirror/pub/sword/raw/mods.d.tar.gz", timeout=60).read()
t = tarfile.open(fileobj=io.BytesIO(data))
for m in t.getmembers():
    if not m.name.endswith(".conf"): continue
    txt = t.extractfile(m).read().decode("utf-8", "replace")
    def g(k):
        r = re.search(rf"^{k}=(.*)$", txt, re.M); return r.group(1).strip() if r else ""
    if "Commentaries" in g("ModDrv") or g("ModDrv") in ("zCom", "RawCom", "RawCom4", "zCom4", "HREFCom", "RawFiles"):
        if g("Lang") not in ("en", ""): continue
        print(f"{m.name.split('/')[-1][:-5]:14} | {g('Description')[:70]:70} | {g('DistributionLicense')[:40]} | {g('InstallSize')}")
