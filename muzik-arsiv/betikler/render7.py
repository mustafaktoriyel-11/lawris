# Oyun müziği denemesi: 104 BPM, ağır/epik. Yalnız CC0 kayıtlar (VSCO-2 CE, VCSL, oyunun arpı)
import numpy as np
src=open('/tmp/muz/render6.py').read()
exec(src.split('T=46.0')[0])
BEAT=60/104; BAR=4*BEAT; P=2*BAR; ST=P/16     # kanca "ölçüsü" = 2 ölçü (ezgi geniş, davul 104'te akar)
T=9*P+4.5; N=int(T*SR); mix={k:np.zeros((N,2),np.float32) for k in ['yay','obua','kor','davul','vokal','arp']}
exec('def nota'+src.split('def nota')[1].split('B=4.0')[0])
AK=[('D',[50,57]),('D',[50,57,62,65]),('C',[48,55,64,67]),('G',[43,50,58,62]),('D',[50,57,62,65]),
    ('D',[50,57,62,65]),('C',[48,55,64,67]),('A',[45,52,61,64]),('D',[50,57,62,69])]
KOK={'D':38,'C':36,'G':31,'A':33}
for p,(k,ch) in enumerate(AK):
    t=p*P; last=p==8; dur=P*(1.5 if last else 1)+0.2
    nota('yay','bass',t,dur,KOK[k],vel=0.55,att=0.6,rel=2.0,pan=0.1)
    nota('yay','cello',t,dur,ch[0],vel=0.30,att=0.8,rel=2.0,pan=-0.3)
    nota('yay','cello',t,dur,ch[1],vel=0.22,att=0.9,rel=2.0,pan=-0.35)
    if p>=3:
        nota('yay','viola',t,dur,ch[2],vel=0.16,att=1.0,rel=2.0,pan=0.3)
    if p>=5:
        nota('yay','violin',t,dur,ch[3]+(12 if ch[3]<72 else 0),vel=0.11,att=1.2,rel=2.0,pan=0.35)
        nota('kor','horn',t,dur,ch[1],vel=0.12,att=1.0,rel=2.0,pan=0.15)
def satir(p,notalar,ins,bus,trans,vel,pan,ses=1.0):
    for i,(stp,m,ln) in enumerate(notalar):
        t=p*P+stp*ST
        nxt=notalar[i+1][0] if i+1<len(notalar) else 16
        d=(nxt-stp)*ST
        if ins=='harp': nota(bus,'harp',t,min(d,1.6),m+trans,vel=vel,att=0.005,rel=1.4,pan=pan)
        else: nota(bus,ins,t,d+0.06,m+trans,vel=vel,att=0.07,rel=0.5,pan=pan)
HA0=[[0,74,1],[2,74,1],[3,77,1],[4,81,2],[8,79,1],[10,77,1],[11,76,1],[12,74,3]]
HA1=[[0,72,1],[2,72,1],[3,76,1],[4,79,2],[8,77,1],[10,76,1],[11,74,1],[12,72,3]]
HA2=[[0,82,1],[1,81,1],[2,79,1],[4,81,1],[6,79,1],[8,74,2],[12,70,2]]   # Si -> Si bemol (karanlık)
HA3=[[0,69,1],[2,74,1],[4,77,1],[6,81,2],[10,77,1],[12,74,3]]
HA4=[[0,74,1],[2,74,1],[3,77,1],[4,81,2],[8,84,1],[10,81,1],[11,77,1],[12,74,3]]
HA5=[[0,72,1],[2,72,1],[3,76,1],[4,79,2],[8,84,2],[12,79,2]]
HA7=[[0,73,1],[2,76,1],[4,81,2],[8,79,1],[10,76,1],[12,73,1],[14,70,1]]
# soru: korno + çello birlikte, oyunun iki oktav altı
for p,h in ((1,HA0),(2,HA1)):
    satir(p,h,'horn','kor',-24,0.85,-0.1); satir(p,h,'cello','yay',-24,0.30,-0.2)
# cevap: arp (oyunun lir ezgisi), bir oktav aşağıda
satir(3,HA2,'harp','arp',-12,0.17,0.25); satir(4,HA3,'harp','arp',-12,0.17,0.25)
# tam bölüm: korno+çello, viyola bir oktav üstte
for p,h in ((5,HA4),(6,HA5),(7,HA7)):
    satir(p,h,'horn','kor',-24,0.9,-0.1); satir(p,h,'cello','yay',-24,0.30,-0.2); satir(p,h,'viola','yay',-12,0.18,0.25)
# çello sekizlik itiş (4/4, son bölümde)
for p in (5,6,7):
    r=AK[p][1][0]-12 if AK[p][1][0]>=48 else AK[p][1][0]
    for e in range(16):
        m=[r,r,r+7,r][e%4]
        nota('yay','cello',p*P+e*BEAT/2,BEAT/2*0.7,m,vel=0.20 if e%2==0 else 0.13,att=0.01,rel=0.12,pan=-0.4)
FD=C+'Membranophones/Struck Membranophones/Frame Drum/'; G=C+'Idiophones/Struck Idiophones/Gong 1/'; TP=V+'Percussion/Timpani/'
vur('davul',G+'gong_p.wav',0.0,vel=0.30,rate=0.9)
nb=int(8*P/BAR)
for b in range(nb):
    t=b*BAR; p=int(t//P)
    vur('davul',FD+'HDrumL_Hit_v3_rr%d_Sum.wav'%(1+b%2),t,vel=0.42,pan=-0.1,rate=0.72)          # 1
    vur('davul',FD+'HDrumL_Hit_v2_rr%d_Sum.wav'%(2-b%2),t+2*BEAT,vel=0.30,pan=-0.1,rate=0.72)   # 3
    if p>=3:
        vur('davul',FD+'HDrumL_HitMuted_v2_rr1_Sum.wav',t+1.5*BEAT,vel=0.20,pan=0.1,rate=0.8)
        vur('davul',FD+'HDrumL_HitMuted_v2_rr2_Sum.wav',t+3*BEAT,vel=0.24,pan=0.1,rate=0.8)
    if p>=5:
        for e in range(8):
            if e in (1,3,5,7): vur('davul',FD+'HDrumS_HitMuted_v2_rr%d_Sum.wav'%(1+e//2%2),t+e*BEAT/2,vel=0.10,pan=0.3)
        if b%2==0: vur('davul',TP+'Timpani1_Hit_v3_rr%d_Sum.wav'%(1+b//2%2),t,vel=0.34,pan=0.0)
for i,tt in enumerate([8*P-BEAT,8*P-BEAT/2,8*P-BEAT/4]):
    vur('davul',TP+'Timpani2_Hit_v3_rr%d_Sum.wav'%(1+i%2),tt,vel=0.30+0.08*i,pan=0.15)
vur('davul',TP+'Timpani1_Hit_v3_rr1_Sum.wav',8*P,vel=0.6); vur('davul',G+'gong_mf.wav',8*P,vel=0.34,rate=0.9)
rng=np.random.default_rng(3); n=int(3.2*SR); t=np.arange(n)/SR
ir=rng.standard_normal((n,2))*np.exp(-t/0.42)[:,None]
sos=butter(2,5000,'low',fs=SR,output='sos'); ir=sosfilt(sos,ir,axis=0); ir[:int(0.02*SR)]*=np.linspace(0,1,int(0.02*SR))[:,None]
ir/=np.sqrt((ir**2).sum(0)).max()
islak={'yay':0.22,'obua':0.25,'kor':0.26,'davul':0.18,'vokal':0.4,'arp':0.24}
out=np.zeros((N,2))
for k,x in mix.items():
    out+=x*(1-islak[k]*0.5)+fftconvolve(x,ir,axes=0)[:N]*islak[k]*1.6
out=sosfilt(butter(1,35,'high',fs=SR,output='sos'),out,axis=0)
fade=int(3*SR); out[-fade:]*=np.linspace(1,0,fade)[:,None]
pk=np.abs(out).max(); out=out/pk*0.89
wavfile.write('/tmp/muz/oyun7.wav',SR,(out*32767).astype(np.int16))
rms=lambda x,a,b:20*np.log10(np.sqrt((x[int(a*SR):int(b*SR)]**2).mean())/pk+1e-9)
print('tepe %.3f'%pk,'| kanca korno %.1f, çello-yay %.1f, arp %.1f, davul %.1f'%(rms(mix['kor'],P,3*P),rms(mix['yay'],P,3*P),rms(mix['arp'],3*P,5*P),rms(mix['davul'],0,8*P)))
