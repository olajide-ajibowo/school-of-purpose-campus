import urllib.request, json
L=json.load(urllib.request.urlopen("https://api.github.com/repos/scrollmapper/bible_databases/contents/formats/json",timeout=60))
print([x["name"] for x in L])
u=[x["download_url"] for x in L if x["name"].upper().startswith("WEB")]
print(u)
if u:
    d=json.load(urllib.request.urlopen(u[0],timeout=120)); print(type(d), list(d)[:5] if isinstance(d,dict) else len(d))
    s=json.dumps(d)[:800]; print(s)
