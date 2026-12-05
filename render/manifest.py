import os,re,json
from names import ROOT,eps,info
man=[]
for ep in eps():
    title_full,fname,book,seq,out=info(ep)
    if not os.path.exists(f'{ROOT}/{out}'): continue
    title=re.sub(r'\s*\([^)]*Episode \d+\)\s*$','',title_full).replace(' - ',' — ')
    scripture=title.split(' — ')[0]
    lines=open(f'{ROOT}/scripts/{ep}.txt').read().splitlines(); verse=''
    for i,l in enumerate(lines):
        if 'memory verse' in l.lower() and l.startswith('T:'):
            for k in lines[i+1:i+4]:
                if k.startswith('T:'): verse=k[2:].strip(); break
            break
    body=(f"An audio Bible study from the Bowo Bible Project. Press play, open your Bible to {scripture}, and listen slowly. "
          f"Each study reads the passage, explains the original Hebrew or Greek words, the context and cross-references, "
          f"then closes with a conversation, practical lessons and prayer.")
    if verse: body+=f"\n\nMemory verse: {verse}"
    man.append(dict(title=title,scripture=scripture,body=body,book=book,seq=seq,file=out))
json.dump(man,open(f'{ROOT}/manifest.json','w'),indent=1); print(len(man),'episodes in manifest')
