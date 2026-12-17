import numpy as np, json, re, os, glob
from scipy.io import wavfile
from scipy.signal import fftconvolve, butter, sosfilt
import sys; sys.path.insert(0,'/tmp/muz')
from kur import yukle, SR, V, C
NOTA={'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
H=json.load(open('/tmp/muz/harita.json'))
DP='/tmp/duduk-zip/Darro2017Duduk/Darro2017_duduk Samples/'
DUDUK=[('Duduk0_G3.wav',55.00,7000),('Duduk1_A3.wav',56.95,10000),('Duduk2_Bb3.wav',57.84,10000),('Duduk3_C4.wav',59.96,10000),('Duduk4_D4.wav',62.02,5000),('Duduk5_Eb4.wav',62.97,5000),('Duduk6_F4.wav',64.90,12500),('Duduk7_G4.wav',66.92,10000),('Duduk8_A4.wav',68.87,6500),('Duduk9_Bb4.wav',69.93,5500)]
def etiket(f):
    m=re.search(r'_([A-G]#?)(-?\d)_',os.path.basename(f)); return 12*(int(m.group(2))+1)+NOTA[m.group(1)]+12
CACHE={}
def ornek(ins,midi):
    if ins=='vokal_uu':
        f='/tmp/vokal/uuuhh.wav'
        if f not in CACHE: CACHE[f]=yukle(f)
        return CACHE[f],65.72
    if ins in ('vokal','vokal_he'):
        f='/tmp/vokal/laa.wav' if ins=='vokal' else '/tmp/vokal/ahohe.wav'
        if f not in CACHE:
            y=yukle(f)
            if ins=='vokal_he': y=y[int(2.28*SR):int(6.2*SR)]   # yalnız uzun "he" hecesi (Si bemol 4)
            CACHE[f]=y
        return CACHE[f],(67.6 if ins=='vokal' else 70.0)
    if ins=='duduk':
        f,m,o=min(DUDUK,key=lambda t:abs(t[1]-midi)); f=DP+f
        if f not in CACHE: CACHE[f]=yukle(f)
        return CACHE[f],m
    L=[(f,etiket(f)) for f,_,_ in H[ins]]
    f,m=min(L,key=lambda t:abs(t[1]-midi))
    if f not in CACHE: CACHE[f]=yukle(f)
    return CACHE[f],m
T=40.0; N=int(T*SR); mix={k:np.zeros((N,2),np.float32) for k in ['yay','obua','kor','davul','vokal']}
def nota(bus,ins,t,dur,midi,vel=0.5,att=0.4,rel=1.2,pan=0.0,glide_from=None,glide=0.12,ofs=0.25):
    x,m0=ornek(ins,midi)
    n=int((dur+rel)*SR)
    if ins=='vokal': st=int(0.42*SR) if glide_from is not None else 0
    elif ins=='vokal_uu': st=int(0.5*SR) if glide_from is not None else 0
    elif ins=='vokal_he': st=int(0.22*SR) if glide_from is not None else 0
    elif ins=='duduk': st=(dict((DP+a,c) for a,b,c in DUDUK)[[k for k,v in CACHE.items() if v is x][0]] if glide_from is not None else 0)
    else: st=int(ofs*SR) if len(x)>int((ofs+dur+rel)*SR) else 0
    tt=np.arange(n)/SR
    semi=np.full(n,midi-m0,np.float64)
    if glide_from is not None:
        g=np.clip(tt/glide,0,1); g=g*g*(3-2*g)
        semi=(glide_from-m0)+(midi-glide_from)*g
    r=2**(semi/12); pos=st+np.cumsum(r)
    # örnek yetmezse çapraz geçişli döngü
    Lx=len(x); loopA=int(Lx*0.45); loopB=int(Lx*0.9) if ins not in ('vokal','vokal_he','vokal_uu') else Lx*10
    pos=np.where(pos<loopB,pos,loopA+np.mod(pos-loopA,loopB-loopA))
    i=np.clip(pos.astype(int),0,Lx-2); fr=(pos-i)[:,None]
    y=x[i]*(1-fr)+x[i+1]*fr
    env=np.ones(n); a=int(att*SR); env[:a]=np.linspace(0,1,a)**1.5
    d=int(dur*SR); env[d:]=np.exp(-np.arange(n-d)/SR/(rel/3.5))
    y=y*env[:,None]*vel
    l=np.cos((pan+1)*np.pi/4); rr=np.sin((pan+1)*np.pi/4); y=y*np.array([l,rr])*1.41
    s=int(t*SR); e=min(N,s+n); mix[bus][s:e]+=y[:e-s]
def vur(bus,f,t,vel=0.6,pan=0.0,rate=1.0):
    if f not in CACHE: CACHE[f]=yukle(f)
    x=CACHE[f]
    if rate!=1.0:
        idx=np.arange(0,len(x)-1,rate); i=idx.astype(int); fr=(idx-i)[:,None]; x=x[i]*(1-fr)+x[i+1]*fr
    l=np.cos((pan+1)*np.pi/4); rr=np.sin((pan+1)*np.pi/4)
    s=int(t*SR); e=min(N,s+len(x)); mix[bus][s:e]+=(x[:e-s]*vel*np.array([l,rr])*1.41)
B=4.0  # ölçü = 4 sn (60 vuruş/dk, 4/4)
D=lambda n:{'D':62,'E':64,'F':65,'G':67,'A':69,'B':71,'C':72}[n]
# akorlar (Re Dor): Dm Dm C G Dm F C G Dm
AK=[('D',[50,57,62,65]),('D',[50,57,62,65]),('C',[48,55,64,67]),('G',[43,50,59,62]),('D',[50,57,62,65]),('F',[53,60,65,69]),('C',[48,55,64,67]),('G',[43,55,59,62]),('D',[50,57,62,69])]
KOK={'D':38,'C':36,'G':31,'F':29}
for b,(k,ch) in enumerate(AK):
    t=b*B; last=(b==len(AK)-1); dur=B*(2 if last else 1)+0.3
    v=0.55 if b<2 else 0.7
    nota('yay','bass',t,dur,KOK[k]+(12 if KOK[k]<33 else 0),vel=0.55*v,att=0.9,rel=2.5,pan=0.1)
    nota('yay','cello',t,dur,ch[0],vel=0.45*v,att=1.0,rel=2.5,pan=-0.25)
    nota('yay','cello',t,dur,ch[1],vel=0.32*v,att=1.2,rel=2.5,pan=-0.35)
    if b>=2:
        nota('yay','viola',t,dur,ch[2],vel=0.30*v,att=1.2,rel=2.5,pan=0.25)
        nota('yay','viola',t,dur,ch[3],vel=0.24*v,att=1.4,rel=2.5,pan=0.35)
    if b>=5:
        nota('yay','violin',t,dur,ch[3]+12,vel=0.16+0.04*(b-5),att=1.6,rel=3,pan=0.45)
    if b>=6:
        nota('kor','horn',t,dur,ch[0]+(12 if ch[0]<48 else 0),vel=0.22,att=1.2,rel=2.5,pan=-0.1)
        nota('kor','horn',t,dur,ch[1]+(12 if ch[1]<50 else 0),vel=0.16,att=1.4,rel=2.5,pan=0.1)
# duduk yerine obua: özgün ezgi (vuruş, süre, nota)
MEL=[(8,3,'A',None),(11,1,'G',None),(12,1.5,'F',None),(13.5,0.5,'G',None),(14,2,'A',None),(16,4,'D','E'),
     (20,1,'F',None),(21,1,'G',None),(22,2,'A',None),(24,2,'C',None),(26,1,'B',None),(27,1,'A',None),(28,2,'G',None),(30,2,'E',None),(32,5,'D','E')]
prev=None
for t,d,n,gl in MEL:
    m=D(n); gf=(D(gl)) if gl else (prev if prev is not None and abs(prev-m)<=3 else None)
    nota('obua','duduk',t,d+0.05,m,vel=0.07,att=(0.06 if gf is not None else 0.03),rel=0.9,pan=-0.05,glide_from=gf,glide=0.16)
    prev=m
    if t>=20: nota('obua','violin',t,d+0.05,m+12,vel=0.06,att=0.5,rel=1.2,pan=0.4,glide_from=(gf+12 if gf else None))
# sözsüz kadın sesi: duduğa uzun notalarla karşılık (La, Sol, Fa-Mi, Fa)
# (zaman, süre, nota, kayıt, önceki nota (aynı kayıtta süzülme), ses)
VOK=[(16,4,65,'vokal_uu',None,0.045),(20,3.5,69,'vokal_he',None,0.10),(24,3.5,67,'vokal',None,0.12),(28,2,65,'vokal_uu',None,0.075),(30,2,64,'vokal_uu',65,0.075),(32,4.5,69,'vokal_he',None,0.10)]
for t,d,m,ins_,g,v in VOK:
    nota('vokal',ins_,t,d,m,vel=v,att=0.35,rel=1.4,pan=0.2,glide_from=g,glide=0.35)
# davul: kalp atışı (yumuşak), timpani dolgusu, gong
FD=C+'Membranophones/Struck Membranophones/Frame Drum/'; G=C+'Idiophones/Struck Idiophones/Gong 1/'
TP=V+'Percussion/Timpani/'
vur('davul',G+'gong_p.wav',0.0,vel=0.35,pan=0.0,rate=0.94)
for b in range(1,9):
    t=b*B
    vur('davul',FD+'HDrumL_HitMuted_v2_rr%d_Sum.wav'%(1+b%2),t,vel=0.30+0.03*b,pan=-0.15)
    vur('davul',FD+'HDrumL_HitMuted_v2_rr%d_Sum.wav'%(2-b%2),t+0.42,vel=0.18+0.02*b,pan=-0.15)
for i,tt in enumerate([30.0,31.0,31.5,31.75]):
    vur('davul',TP+'Timpani2_Hit_v%d_rr%d_Sum.wav'%(1 if i<2 else 3,1+i%2),tt,vel=0.30+0.08*i,pan=0.15)
vur('davul',TP+'Timpani1_Hit_v3_rr1_Sum.wav',32.0,vel=0.6,pan=0.0)
vur('davul',G+'gong_mf.wav',32.0,vel=0.40,pan=0.0,rate=0.94)
# yankı (salon)
rng=np.random.default_rng(3); n=int(3.8*SR); t=np.arange(n)/SR
ir=rng.standard_normal((n,2))*np.exp(-t/0.62)[:,None]
sos=butter(2,5200,'low',fs=SR,output='sos'); ir=sosfilt(sos,ir,axis=0); ir[:int(0.02*SR)]*=np.linspace(0,1,int(0.02*SR))[:,None]
ir/=np.sqrt((ir**2).sum(0)).max()
islak={'yay':0.30,'obua':0.38,'kor':0.36,'davul':0.30,'vokal':0.55}
out=np.zeros((N,2))
for k,x in mix.items():
    w=fftconvolve(x,ir,axes=0)[:N]
    out+=x*(1-islak[k]*0.5)+w*islak[k]*1.6
sos=butter(1,35,'high',fs=SR,output='sos'); out=sosfilt(sos,out,axis=0)
fade=int(3*SR); out[-fade:]*=np.linspace(1,0,fade)[:,None]
pk=np.abs(out).max(); out=out/pk*0.89
wavfile.write('/tmp/muz/taslak5.wav',SR,(out*32767).astype(np.int16))
print('tepe',pk)
