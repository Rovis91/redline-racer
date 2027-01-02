# Makes assets/samples/effects/rexRoar1.ogg, the roar of the tyrannosaur of "extinction": no recording in it, all computed. Then run tools/effects.py.
# A voice from a source (folds that beat unevenly) and a throat (formants of a long tract), in three layers. Needs numpy, scipy and soundfile.
# Usage: python tools/rex-roar.py
import numpy as np, soundfile
from pathlib import Path
from scipy.signal import butter, sosfilt, lfilter, fftconvolve, resample_poly
SR=48000; rng=np.random.default_rng(7)
def cur(pts,n): t=np.linspace(0,1,n); x,y=zip(*pts); return np.interp(t,x,y)
def smooth(x,ms): k=max(3,int(SR*ms/1000)|1); w=np.hanning(k); return np.convolve(x,w/w.sum(),'same')
def slow(n,hz): m=int(n/SR*hz)+4; return np.interp(np.linspace(0,m-1.01,n),np.arange(m),rng.standard_normal(m))
def folds(f,jit=.05,sub=.35,open_=.5,shim=.25): # glottal pulses one by one: every other one weaker (period doubling), uneven in time and strength
    n=len(f); y=np.zeros(n); i=0.; k=0; drift=0
    while i<n-2:
        drift=.8*drift+.2*rng.standard_normal(); T=SR/max(8,f[int(i)])*(1+jit*drift*2+jit*.6*rng.standard_normal()+(sub*.12 if k%2 else -sub*.12)); T=max(T,24)
        a=(1-sub*(k%2))*(1+shim*rng.standard_normal()); m=int(T*open_); j=int(i); m=min(m,n-j)
        if m>2: u=np.arange(m)/m; p=np.where(u<.72,.5*(1-np.cos(np.pi*u/.72)),np.cos(np.pi/2*(u-.72)/.28)); y[j:j+m]+=a*np.diff(p,prepend=0)*SR/2500
        i+=T; k+=1
    return y
def form(x,F,hold=256): # formants in parallel, moving: F=[(curve Hz, width Hz, gain)]
    n=len(x); out=np.zeros(n)
    for f,b,g in F:
        f=np.broadcast_to(f,n); zi=np.zeros(2)
        for a in range(0,n,hold):
            w=2*np.pi*f[a]/SR; r=np.exp(-np.pi*b/SR); A=[1,-2*r*np.cos(w),r*r]; G=(1-r)*np.sqrt(1-2*r*np.cos(2*w)+r*r); o,zi=lfilter([G],A,x[a:a+hold],zi=zi); out[a:a+hold]+=g*o
    return out
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def nz(n): return rng.standard_normal(n)
def norm(x): return x/(np.sqrt(np.mean(x**2))+1e-9)
def drive(x,g): u=resample_poly(x,4,1); u=np.tanh(g*u)+.15*np.tanh(g*u)**2; return resample_poly(u,1,4)[:len(x)]
def room(x,wet=.22,T=1.6): # a forest edge: a few hard returns then a dark tail
    n=int(SR*T); t=np.arange(n)/SR; ir=nz(n)*np.exp(-t*4.5/T*1.5)*(t>.03); ir=lp(ir,2200)*.5+lp(ir,700); ir/=np.sqrt((ir**2).sum())
    for d,g in((.061,.35),(.097,.28),(.163,.2),(.31,.12)): ir[int(d*SR)]+=g
    y=fftconvolve(np.r_[x,np.zeros(n)],ir)[:len(x)+n]; return np.r_[x,np.zeros(n)]+wet*y
def N(s): return int(SR*s)
def voice(f,F,**k): n=len(f); flut=k.pop('breath',.5); s=folds(f,**k); s=norm(s); e=smooth(np.abs(s),12); return form(s+flut*norm(nz(n)*(e/e.max()+.15)),F)
def rough(x,hz,d): n=len(x); ph=2*np.pi*np.cumsum(hz*(1+.25*slow(n,18)))/SR; return x*(1-d+d*(.5+.5*np.sin(ph))**1.6)
def chest(n,f0,f1): f=np.linspace(f0,f1,n)*(1+.05*slow(n,6)); return norm(lp(folds(f,jit=.08,sub=.5,open_=.6),170,3))

def roar(): # a great cat of eight tonnes: a deep roar, mouth opening then closing
    n=N(2.7); f=cur([(0,52),(.12,88),(.3,112),(.55,98),(.8,66),(1,42)],n)*(1+.05*slow(n,9)); o=cur([(0,0),(.16,1),(.6,.9),(1,.1)],n)
    F=[(190+190*o,90,1),(480+420*o,150,.8),(1150+450*o,260,.42),(2300+300*o,420,.2),(3300,600,.1)]
    v=rough(norm(voice(f,F,jit=.09,sub=.55,breath=.7)),38,.55); v2=rough(norm(voice(f*1.48,F,jit=.12,sub=.3,breath=.9)),55,.6); e=smooth(cur([(0,0),(.05,.5),(.14,1),(.5,.95),(.78,.5),(1,0)],n),30)
    return room(drive(norm(v+.45*v2+.5*chest(n,40,30))*.5,1.9)*e)
x=hp(roar(),28); x=np.tanh(1.5*x/np.abs(x).max()); x=x/np.abs(x).max()*.89; k=int(.02*SR); x[-k:]*=np.linspace(1,0,k)
soundfile.write(Path(__file__).resolve().parent.parent/'assets/samples/effects/rexRoar1.ogg',resample_poly(x,2,3)*.95,32000,format='OGG',subtype='VORBIS')
