import sys;sys.path.insert(0,'/home/claude/lawris/araclar/tema/heykel');sys.path.insert(0,'/home/claude/lawris/araclar/tema/heykel')
import cv2,numpy as np
from yerlestir2 import dolgu
from bas5 import tasi,A as BA,HAT;from yerlestir import A,E,pre,lab,s,X,Y,h,w
KUTU=((134,1192,216,1264),(86,1180,104,1216))
el=lambda n:cv2.getStructuringElement(2,(n,n))
def doldur(r,z,a):
    """görünecek ince bandı örnek-tabanlı doldurur (çizgiler sürer), kalan dikişi hafif yumuşatır"""
    gor=(z>0)&(a<.97);tem=cv2.inpaint(r,z*255,3,cv2.INPAINT_TELEA);t=r.copy();t[z>0]=tem[z>0]
    f=dolgu(r,gor.astype(np.uint8),((z>0)|(a>.03)).astype(np.uint8),ps=3)
    f=np.where(gor[...,None],np.clip(f,0,255),t);return f.astype(np.uint8)
def iust(m,gece,rr=7):
    o=m.copy();K=20;Y1,X1=Y-K,max(0,X-21);hh,ww=h+2*K,w+60;r=m[Y1:Y1+hh,X1:X1+ww].copy();ox=X-X1
    a=np.zeros((hh,ww),np.float32);a[K:K+h,ox:ox+w]=A
    sk=(a>.35).astype(np.uint8);z=cv2.dilate(sk,el(rr));kai=K+int(1712*s);z[kai:]=cv2.dilate(sk,el(3))[kai:]
    # delik: yeni heykel + çevresindeki eski heykel artığı
    f=doldur(r,z,a);te=cv2.inpaint(r,z*255,3,cv2.INPAINT_TELEA)
    for x0,y0,x1,y1 in KUTU: b=(slice(y0-Y1,y1-Y1),slice(x0-X1,x1-X1));f[b]=te[b]
    r0=o[Y:Y+h,X:X+w];g=((A>.95)&(cv2.erode(E,np.ones((5,5)))>127));src=lab(pre/np.maximum(A,1e-3)[...,None]);ref=lab(r0.astype(np.float32))
    P=[2,10,25,50,75,90,98];sx=np.percentile(src[...,0][g],P);rx=np.percentile(ref[...,0][g],P);y=src.copy()
    y[...,0]=np.interp(src[...,0],np.r_[0,sx,100],np.r_[0,rx,min(100,rx[-1]+4)])
    q=g&(src[...,0]>45);q2=g&(ref[...,0]>rx[2])
    for c in(1,2):
        hed=np.median(ref[...,c][q2]);y[...,c]=(src[...,c]-np.median(src[...,c][q]))*np.clip(ref[...,c][q2].std()/src[...,c][q].std(),.5,1.1)
        if gece: y[...,c]=y[...,c]*.45+hed*np.clip(y[...,0]/25,.15,1)
        else: y[...,c]+=np.median(src[...,c][q])+(hed-np.median(src[...,c][q]))*np.clip(y[...,0]/40,0,1)
    n=cv2.cvtColor(y.astype(np.float32),cv2.COLOR_LAB2BGR)*255;f=f.astype(np.float32)
    f[K:K+h,ox:ox+w]=f[K:K+h,ox:ox+w]*(1-A[...,None])+np.clip(n,0,255)*A[...,None]
    m[Y1:Y1+hh,X1:X1+ww]=np.clip(f,0,255);return m
def mag(m,gece):
    X0,Y0,X1,Y1=905,1130,1005,1235;r=m[Y0:Y1,X0:X1]
    es=np.zeros(BA.shape,np.uint8);pl=np.array([[932,1166],[934,1159],[939,1156],[946,1154],[957,1154],[966,1156],[972,1162],[975,1172],[976,1186],[973,1200],[966,1203],[940,1203],[933,1198],[929,1186],[930,1175]])
    cv2.fillPoly(es,[pl-[X0,Y0]],1);es=cv2.dilate(es,el(5));M=np.float32([[1,0,0],[0,1,-1]]);t=cv2.warpAffine(np.maximum(BA,HAT),M,(100,105));es|=(t>.3).astype(np.uint8);es[1203-Y0:]=0
    f=doldur(r,es,t)
    for y in range(0,1170-Y0):   # kornişin yatay çizgileri: satır boyunca iki uçtan sürdür
        q=np.where(es[y])[0]
        if len(q): a,b=q[0]-1,q[-1]+1;u=((np.arange(a,b+1)-a)/(b-a))[:,None];f[y,a:b+1]=r[y,a-1:a+1].mean(0)*(1-u)+r[y,b:b+2].mean(0)*u
    m[Y0:Y1,X0:X1]=f;return tasi(m,gece,None)
if __name__=='__main__':
    P=[]
    for ad in('gun','gece'):
        m=cv2.imread(f'{ad}-h.png');m=mag(iust(m,ad=='gece'),ad=='gece');cv2.imwrite(f'{ad}-s.png',m)
        for x in(15,815): P.append(cv2.resize(m[1130:1430,x:x+250],None,fx=4,fy=4,interpolation=2))
    cv2.imwrite('z.jpg',np.vstack([np.hstack(P[:2]),np.hstack(P[2:])]),[1,90])
