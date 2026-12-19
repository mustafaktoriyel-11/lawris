import sys;sys.path.insert(0,'/home/claude/lawris/araclar/tema/heykel')
import cv2,numpy as np,gor2
from gor2 import iust,tasi
gor2.KUTU=();orj=gor2.doldur;TEMIZ=None
def dd(r,z,a):
    f=orj(r,z,a)
    if TEMIZ is not None: f[:TEMIZ]=r[:TEMIZ]
    return f
gor2.doldur=dd
def kay(m,x0,x1,y0,y1,aral):   # korkuluk deseni periyodik: temiz komşudan tam periyot kaydırılmış parça
    en=None
    for dx in aral:
        # bağlam: yamanın iki yanındaki 10'ar sütun
        e=np.abs(m[y0:y1,x0-11:x0-1].astype(int)-m[y0:y1,x0-11+dx:x0-1+dx]).mean() if x0-11+dx>=0 else 99
        s=slice(x1+1,min(x1+11,1080-max(dx,0)));
        if s.stop-s.start>4: e=(e+np.abs(m[y0:y1,s].astype(int)-m[y0:y1,s.start+dx:s.stop+dx]).mean())/2
        if en is None or e<en[0]: en=(e,dx)
    e,dx=en;p=m[y0:y1,x0+dx:x1+dx].copy();w=np.zeros((y1-y0,x1-x0),np.float32);w[:,3:-3]=1;w=cv2.GaussianBlur(w,(0,0),1.2)[...,None];w[-1:]*=1
    m[y0:y1,x0:x1]=(m[y0:y1,x0:x1]*(1-w)+p*w).astype(np.uint8);print('kayma',en)
    return dx
P=[]
for ad in('gun','gece'):
    g=ad=='gece';m=cv2.imread(f'{ad}-h.png')
    h=m.copy();kay(m,84,208,1143,1187,[*range(120,142)]);kay(m,84,143,1186,1247,[*range(128,132)]);kay(m,140,206,1186,1247,[*range(84,88)]);kay(m,150,200,1246,1257,[*range(58,70)])
    TEMIZ=1256-(gor2.Y-20);m=iust(m,g,10);TEMIZ=None
    # benim başım: eski baş + boyun bandı
    b=m.copy();kay(b,920,990,1143,1206,[*range(-100,-80),*range(-56,-38),*range(80,90)])
    k=np.zeros(m.shape[:2],np.float32);k[1143:1198,922:988]=1
    cv2.fillPoly(k,[np.array([(922,1198),(988,1198),(973,1206),(934,1206)])],1);k=cv2.GaussianBlur(k,(0,0),.8)[...,None]
    # omuz çizgisi altı dokunulmaz
    m=(m*(1-k)+b*k).astype(np.uint8);m=tasi(m,g,None);cv2.imwrite(f'{ad}-s.png',m)
    for x in(15,815): P.append(cv2.resize(m[1120:1280,x:x+250],None,fx=4,fy=4,interpolation=2))
cv2.imwrite('a.jpg',np.vstack([np.hstack(P[:2]),np.hstack(P[2:])]),[1,92])
