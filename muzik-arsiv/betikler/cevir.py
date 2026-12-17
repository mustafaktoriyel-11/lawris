import numpy as np, json, glob, os, re, subprocess, sys
sys.path.insert(0,'/tmp/muz'); from kur import yukle, SR
exec(open('/tmp/muz/render6.py').read().split('def ornek')[0].split('DP=')[0])
H=json.load(open('/tmp/muz/harita.json'))
def etk(f):
    m=re.search(r'_([A-G]#?)(-?\d)_',os.path.basename(f)); return 12*(int(m.group(2))+1)+NOTA[m.group(1)]+12
NN=['C','Cs','D','Ds','E','F','Fs','G','Gs','A','As','B']; nn=lambda m:NN[m%12]+str(m//12-1)
SEC={'horn':('yh',[43,46,50,53,57,60]),'cello':('yc',[36,40,43,47,50,53,57,60]),'bass':('yb',[31,34,38,42,45]),
     'viola':('yv',[55,59,62,65,69,72]),'violin':('yk',[62,66,69,72,76,79,83])}
OUT='/home/claude/lawris/audio/'; K={}
def yaz(y,ad,uz,hedef):
    y=y.mean(1) if y.ndim>1 else y
    th=np.abs(y).max()*0.03; i0=max(0,int(np.argmax(np.abs(y)>th))-int(0.003*SR)); y=y[i0:i0+int(uz*SR)].copy()
    f=int(0.45*SR) if uz>1.5 else int(uz*0.4*SR); y[-f:]*=np.linspace(1,0,f)**2
    a=y[int(0.15*SR):int(1.1*SR)] if uz>1.5 else y[:int(0.4*SR)]
    r=np.sqrt((a**2).mean()); k=10**(hedef/20)/r; y=y*k
    if np.abs(y).max()>0.97: y*=0.97/np.abs(y).max()
    raw=(y*32767).astype(np.int16).tobytes()
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-af','highpass=f=45','-ar','32000','-ac','1','-b:a','64k',OUT+ad+'.mp3'],input=raw,check=True)
    return k
for ins,(on,notes) in SEC.items():
    L={etk(f):f for f,_,_ in H[ins]}; ks=[]
    for m in notes:
        ks.append(yaz(yukle(L[m]),on+'_'+nn(m),2.8,-20))
    K[ins]=float(np.median(ks))
FD=C+'Membranophones/Struck Membranophones/Frame Drum/'; TP=V+'Percussion/Timpani/'
DR={'ydav_a1':FD+'HDrumL_Hit_v3_rr1_Sum.wav','ydav_a2':FD+'HDrumL_Hit_v3_rr2_Sum.wav','ydav_b1':FD+'HDrumL_Hit_v2_rr1_Sum.wav','ydav_b2':FD+'HDrumL_Hit_v2_rr2_Sum.wav',
    'ydav_m1':FD+'HDrumL_HitMuted_v2_rr1_Sum.wav','ydav_m2':FD+'HDrumL_HitMuted_v2_rr2_Sum.wav','ydav_s1':FD+'HDrumS_HitMuted_v2_rr1_Sum.wav','ydav_s2':FD+'HDrumS_HitMuted_v2_rr2_Sum.wav',
    'ytimp1':TP+'Timpani1_Hit_v3_rr1_Sum.wav','ytimp2':TP+'Timpani1_Hit_v3_rr2_Sum.wav','ytimp3':TP+'Timpani2_Hit_v3_rr1_Sum.wav'}
for ad,f in DR.items():
    uz=2.2 if 'timp' in ad else (1.3 if '_a' in ad or '_b' in ad else 0.7)
    K[ad]=float(yaz(yukle(f),ad,uz,-16))
json.dump(K,open('/tmp/yeni/k.json','w'),indent=1); print(K)
