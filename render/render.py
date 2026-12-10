import re,sys,os,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
from fix import fix
SR=24000
k=Kokoro('kokoro.onnx','voices.bin')
VO={'T':('af_heart',0.86),'F':('am_michael',0.92)}
src=sys.argv[1]; out=sys.argv[2]; CD='cache_'+out
segs=[]  # (kind, data)
for ln in open(src):
    ln=ln.strip()
    if not ln or ln.startswith('#'): continue
    m=re.match(r'\[(MUSIC|PAUSE) ([\d.]+)\]',ln)
    if m: segs.append((m.group(1),float(m.group(2)))); continue
    sp,txt=ln.split(':',1); segs.append(('SAY',(sp.strip(),txt.strip())))
os.makedirs(CD,exist_ok=True)
voice=[];bedlvl=[]  # per-sample bed level marker: 1 = music up, 0 = under voice
def add(a,up): voice.append(a); bedlvl.append(np.full(len(a),up,np.float32))
prev=None
for i,(kind,d) in enumerate(segs):
    if kind=='MUSIC': add(np.zeros(int(d*SR),np.float32),1); prev=None; continue
    if kind=='PAUSE': add(np.zeros(int(d*SR),np.float32),0); continue
    sp,txt=d; v,spd=VO[sp]
    cf=f'{CD}/{i}_{sp}.npy'
    if os.path.exists(cf): a=np.load(cf)
    else:
        a,_=k.create(fix(txt),voice=v,speed=spd,lang='en-us'); a=a.astype(np.float32); np.save(cf,a)
    gap=0.55 if prev==sp else 0.8
    if prev is not None: add(np.zeros(int(gap*SR),np.float32),0)
    add(a,0); prev=sp
    print(i,len(segs),flush=True)
V=np.concatenate(voice); L=np.concatenate(bedlvl)
np.save(out+'_voice.npy',V); np.save(out+'_lvl.npy',L); print('VOICE SECONDS',len(V)/SR)
