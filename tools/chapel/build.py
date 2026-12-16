# Builds the Chapel study data: two translations, cross-references and every public-domain
# commentary from the CrossWire library, one JSON file per chapter, into /tmp/out/data.
import urllib.request, zipfile, io, os, re, json, html, sys
from pysword.modules import SwordModules

SW = "/tmp/sw"; OUT = "/tmp/out/data"
os.makedirs(SW, exist_ok=True); os.makedirs(OUT, exist_ok=True)

COMMENTARIES = [
  ("MHC", "Matthew Henry's Complete Commentary", "Matthew Henry", 1706),
  ("MHCC", "Matthew Henry's Concise Commentary", "Matthew Henry", 1706),
  ("Barnes", "Barnes' Notes on the Bible", "Albert Barnes", 1834),
  ("Clarke", "Adam Clarke's Commentary", "Adam Clarke", 1831),
  ("JFB", "Jamieson, Fausset and Brown", "Robert Jamieson, A. R. Fausset, David Brown", 1871),
  ("KD", "Keil and Delitzsch (Old Testament)", "C. F. Keil and F. Delitzsch", 1866),
  ("CalvinCommentaries", "Calvin's Commentaries", "John Calvin", 1555),
  ("Wesley", "John Wesley's Notes", "John Wesley", 1765),
  ("TDavid", "The Treasury of David (Psalms)", "C. H. Spurgeon", 1885),
  ("Catena", "Catena Aurea (Gospels)", "Thomas Aquinas, from the Church Fathers", 1264),
  ("Burkitt", "Burkitt's Expository Notes", "William Burkitt", 1700),
  ("PNT", "The People's New Testament", "B. W. Johnson", 1891),
  ("TFG", "The Fourfold Gospel", "J. W. McGarvey and P. Y. Pendleton", 1914),
  ("Lightfoot", "Lightfoot's Commentary", "John Lightfoot", 1658),
  ("Luther", "Luther's Commentary", "Martin Luther", 1535),
  ("Scofield", "Scofield Reference Notes (1917)", "C. I. Scofield", 1917),
  ("Geneva", "Geneva Bible Notes (1599)", "The Geneva translators", 1599),
  ("Family", "Family Bible Notes", "American Tract Society", 1851),
  ("Abbott", "Abbott's Illustrated New Testament", "John S. C. Abbott and Jacob Abbott", 1878),
  ("DTN", "Darby Translation Notes", "J. N. Darby", 1890),
]

def fetch(mod):
    for name in (mod, mod.lower(), mod.upper()):
        try:
            d = urllib.request.urlopen(f"https://www.crosswire.org/ftpmirror/pub/sword/packages/rawzip/{name}.zip", timeout=300).read()
            zipfile.ZipFile(io.BytesIO(d)).extractall(SW); return True
        except Exception:
            pass
    print("could not download", mod); return False

ok = [c for c in COMMENTARIES if fetch(c[0])]
fetch("KJV"); fetch("TSK")
for f in os.listdir(SW + "/mods.d"):
    p = SW + "/mods.d/" + f; t = open(p, errors="replace").read()
    t = re.sub(r"ModDrv=zCom4", "ModDrv=zText4", t); t = re.sub(r"ModDrv=zCom\b", "ModDrv=zText", t)
    t = re.sub(r"ModDrv=RawCom4", "ModDrv=RawText4", t); t = re.sub(r"ModDrv=RawCom\b", "ModDrv=RawText", t)
    open(p, "w").write(t)
mods = SwordModules(SW); found = mods.parse_modules()
lower = {k.lower(): k for k in found}

# --- markup cleaning: OSIS / ThML / GBF to a small safe HTML set ---
REF = re.compile(r'<(?:reference|scripRef)[^>]*?(?:osisRef|passage)="([^"]+)"[^>]*>(.*?)</(?:reference|scripRef)>', re.S)
def clean(s):
    if not s: return ""
    s = REF.sub(lambda m: f'<a data-ref="{html.escape(m.group(1))}">{m.group(2)}</a>', s)
    s = re.sub(r'<hi type="italic">(.*?)</hi>', r"<i>\1</i>", s, flags=re.S)
    s = re.sub(r'<hi type="bold">(.*?)</hi>', r"<b>\1</b>", s, flags=re.S)
    s = re.sub(r'<hi type="super">(.*?)</hi>', r"<sup>\1</sup>", s, flags=re.S)
    s = re.sub(r"<title[^>]*>(.*?)</title>", r"<h4>\1</h4>", s, flags=re.S)
    s = re.sub(r'<(div|p)[^>]*type="x-p"[^>]*/>|<lb[^>]*/>|<br\s*/?>|</?p[^>]*>', "<br>", s)
    s = re.sub(r"<foreign[^>]*>(.*?)</foreign>", r"<i>\1</i>", s, flags=re.S)
    s = re.sub(r"<(?!/?(?:i|b|sup|h4|br|a)\b)[^>]+>", "", s)   # drop everything else
    s = re.sub(r"<a(?![^>]*data-ref)[^>]*>", "", s)
    s = re.sub(r"(<br>\s*){3,}", "<br><br>", s).strip()
    s = re.sub(r"^(<br>\s*)+|(<br>\s*)+$", "", s)
    return s

def refs(s):
    return [m.group(1) for m in re.finditer(r'(?:osisRef|passage)="([^"]+)"', s or "")]

kjv = mods.get_bible_from_module(lower["kjv"])
books = kjv.get_structure().get_books()
allbooks = books["ot"] + books["nt"]

TSK_ABBR = "Ge Ex Le Nu De Jos Jud Ru 1Sa 2Sa 1Ki 2Ki 1Ch 2Ch Ezr Ne Es Job Ps Pr Ec So Isa Jer La Eze Da Ho Joe Am Ob Jon Mic Na Hab Zep Hag Zec Mal Mt Mr Lu Joh Ac Ro 1Co 2Co Ga Eph Php Col 1Th 2Th 1Ti 2Ti Tit Phm Heb Jas 1Pe 2Pe 1Jo 2Jo 3Jo Jude Re".split()
def tsk_refs(raw, book_index, chapter):
    """TSK writes refs like 'Lu 2:14; Ro 5:8; 2Co 5:19-21; 1:14,18; 15' (later ones relative to the current verse)."""
    out = []
    for block in re.findall(r"<scripRef[^>]*>(.*?)</scripRef>", raw or "", re.S):
        b, c = book_index, chapter
        for part in re.split(r";", block):
            part = part.strip()
            m = re.match(r"^([1-3]?[A-Za-z]+)\s+(.*)$", part)
            if m and m.group(1) in TSK_ABBR:
                b = TSK_ABBR.index(m.group(1)); part = m.group(2)
            for piece in part.split(","):
                piece = piece.strip()
                mm = re.match(r"^(\d+):(\d+)", piece)
                if mm:
                    c = int(mm.group(1)); v = int(mm.group(2))
                else:
                    mm = re.match(r"^(\d+)", piece)
                    if not mm: continue
                    v = int(mm.group(1))
                if b < len(allbooks):
                    out.append(f"{allbooks[b].osis_name}.{c}.{v}")
    seen = set(); res = []
    for r in out:
        if r not in seen: seen.add(r); res.append(r)
    return res
catalogue_books = []
avail = {c[0]: mods.get_bible_from_module(lower[c[0].lower()]) for c in ok if c[0].lower() in lower}
tsk = mods.get_bible_from_module(lower["tsk"]) if "tsk" in lower else None

# Berean Standard Bible (public domain since 2023), from the scrollmapper bible_databases project.
bsb = {}
try:
    d = json.load(urllib.request.urlopen("https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/BSB.json", timeout=300))
    for bi_, bk_ in enumerate(d["books"]):
        for c_ in bk_["chapters"]:
            for v_ in c_["verses"]:
                bsb[(bi_, c_["chapter"], v_["verse"])] = v_["text"].strip()
    print("BSB verses", len(bsb))
except Exception as e:
    print("BSB failed", e)
USFM = {}  # pysword osis name -> USFM book code used by eBible
codes = "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV".split()
coverage = {c[0]: 0 for c in ok}
for bi, bk in enumerate(allbooks):
    os.makedirs(f"{OUT}/{bk.osis_name}", exist_ok=True)
    for ch in range(1, bk.num_chapters + 1):
        nv = bk.chapter_lengths[ch - 1]
        out = {"book": bk.name, "osis": bk.osis_name, "chapter": ch, "verses": nv, "kjv": [], "bsb": [], "xref": {}, "c": {}}
        for v in range(1, nv + 1):
            out["kjv"].append(kjv.get(books=[bk.osis_name.lower()], chapters=[ch], verses=[v], clean=True).strip())
            out["bsb"].append(bsb.get((bi, ch, v), ""))
            if tsk:
                r = tsk_refs(tsk.get(books=[bk.osis_name.lower()], chapters=[ch], verses=[v], clean=False), bi, ch)
                if r: out["xref"][v] = r[:40]
        for mid, mod in avail.items():
            entries = []
            for v in range(0, nv + 1):
                try:
                    raw = mod.get(books=[bk.osis_name.lower()], chapters=[ch], verses=[v], clean=False) if v else ""
                except Exception:
                    raw = ""
                h = clean(raw)
                if "No Commentary on these verses is yet included" in h: h = ""
                if h and (not entries or entries[-1]["h"] != h):
                    entries.append({"v": v, "h": h})
            if entries:
                out["c"][mid] = entries; coverage[mid] += 1
        with open(f"{OUT}/{bk.osis_name}/{ch}.json", "w") as f:
            json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    catalogue_books.append({"osis": bk.osis_name, "name": bk.name, "chapters": bk.num_chapters, "testament": "ot" if bi < 39 else "nt"})
    print("done", bk.name, flush=True)

json.dump({
  "books": catalogue_books,
  "translations": [{"id": "bsb", "name": "Berean Standard Bible"}, {"id": "kjv", "name": "King James Version"}],
  "commentaries": [{"id": c[0], "name": c[1], "author": c[2], "year": c[3], "chapters": coverage[c[0]]} for c in ok if coverage.get(c[0])],
}, open(f"{OUT}/index.json", "w"), ensure_ascii=False, indent=1)
print("coverage", coverage)
