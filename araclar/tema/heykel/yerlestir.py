import cv2,numpy as np,sys
D='/home/claude/lawris/araclar/tema/heykel/'
KW,X,Y=218.5,21,1097;s=KW/1189
def kucult(i): return cv2.resize(i,(219,int(round(2576*s))),interpolation=cv2.INTER_AREA)
AD=kucult(cv2.imread(D+'145dfa9b-image.jpg').astype(np.float32))
R=cv2.imread(D+'heykel.png',-1).astype(np.float32);al=R[...,3:]/255;pre=kucult(R[...,:3]*al);A=kucult(al[...,0]);E=kucult(cv2.imread(D+'eski.png',0))
h,w=A.shape
def lab(x): return cv2.cvtColor((np.clip(x,0,255)/255).astype(np.float32),cv2.COLOR_BGR2LAB)
def uygula(yol,cik,pay=13,klasik=True):
    m=cv2.imread(yol);r=m[Y:Y+h,X:X+w].copy()
    eski=((E>127)|(A>.5)).astype(np.uint8)
    kefe=np.zeros_like(eski);cv2.fillPoly(kefe,[(np.array([[600,640],[690,640],[860,600],[1060,600],[1060,812],[600,812]])*s).astype(int)],1);kefe&=(A<.5).astype(np.uint8)
    b=cv2.dilate(eski,cv2.getStructuringElement(2,(2*pay+1,)*2)); b[kefe>0]=0
    ust=(slice(0,int(400*s)),slice(int(425*s),int(645*s))); b[ust]=cv2.dilate(eski,np.ones((5,5),np.uint8))[ust]
    taban=int(1715*s); b[taban:]=cv2.dilate(eski,np.ones((3,3),np.uint8))[taban:]
    zem=cv2.inpaint(r,b*255,4,cv2.INPAINT_TELEA)
    if klasik:   # aynı meydan: taş çizgileri gönderilen görselin zemininden, ışığı menünün kendisinden
        w0=(1-b).astype(np.float32)*(1-cv2.dilate((A>.02).astype(np.uint8),np.ones((5,5),np.uint8))); w0[:int(400*s),int(430*s):int(610*s)]=0
        B=lambda i:cv2.GaussianBlur(i*w0[...,None],(0,0),15)/np.maximum(cv2.GaussianBlur(w0,(0,0),15),1e-4)[...,None]
        yz=AD*np.clip(B(r.astype(np.float32))/np.maximum(B(AD),4),.1,2.2)
        yz=np.clip(yz,0,255); u=b.astype(np.float32); u[:int(400*s),int(425*s):int(612*s)]=0; u=cv2.GaussianBlur(u,(0,0),1.5)*(b>0)
        zem=zem*(1-u[...,None])+yz*u[...,None]
    g=((A>.95)&(E>127));src=lab(pre/np.maximum(A,1e-3)[...,None]);ref=lab(r.astype(np.float32))
    # ışık: eski heykelin ton dağılımı (çizgi karası hariç) yeniye taşınır
    q=g&(src[...,0]>45);q2=g&(ref[...,0]>np.percentile(ref[...,0][g],25))
    y=src.copy()
    P=[2,10,25,50,75,90,98];sx=np.percentile(src[...,0][g],P);rx=np.percentile(ref[...,0][g],P)
    y[...,0]=np.interp(src[...,0],np.r_[0,sx,100],np.r_[0,rx,min(100,rx[-1]+4)])
    for c in(1,2): y[...,c]=(src[...,c]-src[...,c][q].mean())*np.clip(ref[...,c][q2].std()/src[...,c][q].std(),.6,1.3)+src[...,c][q].mean()+(ref[...,c][q2].mean()-src[...,c][q].mean())*np.clip(y[...,0]/40,0,1)
    n=cv2.cvtColor(y.astype(np.float32),cv2.COLOR_LAB2BGR)*255
    m[Y:Y+h,X:X+w]=np.clip(zem*(1-A[...,None])+n*A[...,None],0,255);cv2.imwrite(cik,m);return m
if __name__=='__main__':
    P=[]
    for ad in sys.argv[1:]:
        e=cv2.imread(f'/home/claude/lawris/img/menu-{ad}.webp');y=uygula(f'/home/claude/lawris/img/menu-{ad}.webp',f'/tmp/perf/yeni-{ad}.png')
        c=lambda i:cv2.resize(i[1110:1470,15:245],None,fx=2.6,fy=2.6,interpolation=cv2.INTER_CUBIC);P+=[c(e),c(y)]
    cv2.imwrite('/tmp/perf/hy.jpg',np.hstack(P),[1,92])
