import numpy as np, glob, os, re, json
from scipy.io import wavfile
from scipy.signal import resample_poly
SR=44100
V='/home/claude/sgossner/vsco-2-ce/'; C='/home/claude/sgossner/vcsl/'
def yukle(f):
    sr,x=wavfile.read(f)
    if x.dtype==np.int16: x=x/32768.0
    elif x.dtype==np.int32: x=x/2147483648.0
    else: x=x.astype(np.float64)
    if x.ndim==1: x=np.stack([x,x],1)
    x=x[:,:2]
    if sr!=SR: x=resample_poly(x,SR,sr,axis=0)
    return x.astype(np.float32)
def f0(x):
    m=x.mean(1); n=len(m); seg=m[int(n*.25):int(n*.25)+16384]
    seg=seg-seg.mean(); w=np.hanning(len(seg)); s=np.fft.rfft(seg*w,4*len(seg))
    ac=np.fft.irfft(np.abs(s)**2)[:len(seg)]
    lo,hi=int(SR/1400),int(SR/30)
    k=lo+np.argmax(ac[lo:hi]); 
    # alt oktav hatası: yarı gecikmede güçlü tepe varsa onu al
    for d in (2,3):
        kk=int(round(k/d))
        if kk>lo and ac[kk]>0.85*ac[k]: k=kk
    return SR/k
inst={'cello':V+'Strings/Cello Section/susvib/*_v1_1.wav','bass':V+'Strings/Solo Contrabass/SusNV/*_v1_rr1.wav',
 'viola':V+'Strings/Viola Section/susvib/*_v1_1.wav','violin':V+'Strings/Violin Section/susVib/*_v1.wav',
 'horn':V+'Brass/F Horn/sus/*_v1_1.wav','oboe':V+'Woodwinds/Oboe/Vib/*_v3_Main.wav','oboep':V+'Woodwinds/Oboe/Vib/*_v1_Main.wav'}
out={}
for k,p in inst.items():
    L=[]
    for f in sorted(glob.glob(p)):
        x=yukle(f); hz=f0(x); midi=69+12*np.log2(hz/440)
        L.append((f,round(float(midi),2),round(len(x)/SR,2)))
    out[k]=L
    print(k,[(os.path.basename(a)[:26],b,c) for a,b,c in L])
json.dump(out,open('/tmp/muz/harita.json','w'))
