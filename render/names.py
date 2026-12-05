import os,re,glob,json,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def info(ep):
    t,f=open(f'{ROOT}/scripts/{ep}.meta').read().strip().split('|')
    book=f.split(' ')[0]; seq=int(re.search(r'Episode (\d+)$',f).group(1))
    return t,f,book,seq,f'{book.lower()}-{seq:02d}.mp3'
def eps(): return sorted(os.path.basename(p)[:-5] for p in glob.glob(f'{ROOT}/scripts/*.meta'))
if __name__=='__main__':
    cmd=sys.argv[1]
    if cmd=='missing': print(json.dumps([e for e in eps() if not os.path.exists(f'{ROOT}/{info(e)[4]}')]))
    elif cmd=='file': print(info(sys.argv[2])[4])
