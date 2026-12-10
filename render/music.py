import numpy as np, sys
def ma(x,w):
    c=np.cumsum(np.insert(x,0,0.0)); y=(c[w:]-c[:-w])/w; p=(len(x)-len(y)); return np.pad(y,(p//2,p-p//2),'edge')
from scipy.signal import butter, sosfilt
SR=44100
def bed(sec, seed=7):
    rng=np.random.default_rng(seed); n=int(sec*SR); t=np.arange(n)/SR
    # chord progression (Hz), each 10s, crossfaded: Dmaj9, Bm9, Gmaj9, Asus2
    D=[146.83,220.0,277.18,329.63,440.0]; Bm=[123.47,185.0,293.66,277.18,369.99]
    G=[98.0,196.0,246.94,293.66,369.99]; A=[110.0,164.81,246.94,329.63,493.88]
    prog=[D,Bm,G,A]; seg=10.0
    L=np.zeros(n); R=np.zeros(n)
    for ci in range(int(sec/seg)+2):
        ch=prog[ci%4]; st=ci*seg-2.5; en=st+seg+5
        a=max(0,int(st*SR)); b=min(n,int(en*SR))
        if b<=a: continue
        tt=t[a:b]; ph=(tt-st)/(en-st); env=np.sin(np.pi*np.clip(ph,0,1))**1.5
        for j,f in enumerate(ch):
            amp=0.11/(1+j*0.35)
            for det,pan in ((0.997,0.25),(1.003,0.75)):
                s=amp*env*np.sin(2*np.pi*f*det*tt+rng.uniform(0,6))*(1+0.15*np.sin(2*np.pi*0.13*tt+j))
                s+=0.25*amp*env*np.sin(2*np.pi*2*f*det*tt)
                L[a:b]+=s*(1-pan); R[a:b]+=s*pan
    sos=butter(2,1800,'low',fs=SR,output='sos'); L=sosfilt(sos,L); R=sosfilt(sos,R)
    # ocean waves: brown-ish noise with slow swells
    def waves(sd):
        r=np.random.default_rng(sd); w=np.cumsum(r.standard_normal(n)); w-=ma(w,4410); w/=np.abs(w).max()+1e-9
        w=sosfilt(butter(2,[100,650],'band',fs=SR,output='sos'),w)
        swell=np.zeros(n); pos=0.0
        while pos<sec:
            per=r.uniform(7,12); a=int(pos*SR); b=min(n,int((pos+per)*SR)); x=np.linspace(0,1,b-a)
            swell[a:b]=(x**1.2*np.exp(-4*x))*9*r.uniform(.6,1); pos+=per
        swell=ma(swell,2205)
        return w*(0.15+swell)
    wl=waves(seed+1); wr=waves(seed+2)
    L+=0.16*wl/np.abs(wl).max(); R+=0.16*wr/np.abs(wr).max()
    st=np.stack([L,R],1); st/=np.abs(st).max(); return st.astype(np.float32)
