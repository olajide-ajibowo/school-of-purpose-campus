import numpy as np,soundfile as sf,music,sys
from scipy.signal import resample_poly
P=sys.argv[2]; V=np.load(P+'_voice.npy'); L=np.load(P+'_lvl.npy')
V=resample_poly(V,147,80).astype(np.float32); L=np.repeat(L,2)[:0] if False else np.interp(np.linspace(0,len(L)-1,len(V)),np.arange(len(L)),L)
SR=44100; V=V/np.abs(V).max()*0.89
lead=int(0*SR); n=len(V)
b=music.bed(125); xf=int(5*SR); core=b[:-xf].copy(); core[:xf]=core[:xf]*np.linspace(0,1,xf)[:,None]+b[-xf:]*np.linspace(1,0,xf)[:,None]
reps=n//len(core)+1; B=np.tile(core,(reps,1))[:n]; del b
k=int(1.8*SR); env=music.ma(L.astype(np.float64),2*k).astype(np.float32)
g=0.075+(0.30-0.075)*env   # under voice ~ -22dB vs voice peak, music sections ~ -10dB
fi=int(4*SR); fo=int(8*SR); fade=np.ones(n); fade[:fi]=np.linspace(0,1,fi); fade[-fo:]=np.linspace(1,0,fo)
M=(B*(g*fade).astype(np.float32)[:,None]+V[:,None]).astype(np.float32)
M/=np.abs(M).max()/0.95
sf.write(sys.argv[1],M,SR); print(n/SR/60,'min')
