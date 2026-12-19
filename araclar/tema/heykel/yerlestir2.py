# Öteki temalar: eski heykel örnek-tabanlı dolguyla silinir (Criminisi), yeni heykel üstüne konur
import cv2,numpy as np,sys
import yerlestir as Y0
from yerlestir import A,E,pre,lab,s,X,Y,h,w,D
def dolgu(r,delik,yasak,ps=4):
    r=r.astype(np.float32).copy();d=delik.copy().astype(np.uint8);N=2*ps+1
    gecerli=1-cv2.dilate((yasak|delik).astype(np.uint8),np.ones((N,N),np.uint8));gecerli=gecerli[ps:-ps,ps:-ps]
    BI=(1-(yasak>0)).astype(np.uint8);C=BI.astype(np.float32);H,W=d.shape
    yy,xx=np.mgrid[0:H-N+1,0:W-N+1]
    L=cv2.cvtColor(r/255,cv2.COLOR_BGR2LAB)
    while d.any():
        ic=d&cv2.dilate(BI,np.ones((3,3),np.uint8))
        if not ic.any(): break
        g=cv2.cvtColor(r/255,cv2.COLOR_BGR2GRAY);
        u=cv2.erode(BI,np.ones((3,3),np.uint8)).astype(np.float32)
        gx=cv2.Sobel(g,5,1,0)*u;gy=cv2.Sobel(g,5,0,1)*u;mag=cv2.dilate(cv2.magnitude(gx,gy),np.ones((5,5)))
        gv=cv2.boxFilter(C*BI,-1,(N,N))
        ys,xs=np.where(ic>0);p=(gv*(.05+mag))[ys,xs];j=p.argmax();cy=int(np.clip(ys[j],ps,H-1-ps));cx=int(np.clip(xs[j],ps,W-1-ps))
        sl=(slice(cy-ps,cy+ps+1),slice(cx-ps,cx+ps+1));t=r[sl];mk=BI[sl].astype(np.float32)
        if mk.sum()==0: mk[:]=1
        e=cv2.matchTemplate(r,t,cv2.TM_SQDIFF,mask=np.dstack([mk]*3))/(3*mk.sum())
        e=e+.9*((yy-cy+ps)**2*3+(xx-cx+ps)**2); e[gecerli==0]=1e12
        by,bx=np.unravel_index(e.argmin(),e.shape);k=r[by:by+N,bx:bx+N]
        dl=d[sl]>0
        fark=np.clip((t[mk>0].mean(0)-k[mk>0].mean(0)),-14,14) if mk.sum() else 0
        t[dl]=np.clip(k+fark,0,255)[dl];C[sl][dl]=gv[cy,cx]*.97;BI[sl][dl]=1;d[sl]=0
    return r
def cizgi():
    z=np.zeros((1935,1080),np.uint8);p=lambda q:(int(round(120+q[0])),int(round(1130+q[1])))
    for a,u in(((27,73),((14,121),(43,121),(31,121))),((74,74),((60.5,121),(89,121),(74,121)))):
        for q in u: cv2.line(z,p(a),p(q),1,5)
    for c,yy in((29,124),(74.5,124)): cv2.ellipse(z,p((c,yy-4)),(17,9),0,0,180,1,-1);cv2.ellipse(z,p((c,yy-4)),(17,4),0,0,360,1,-1)
    cv2.line(z,p((24,72)),p((78,73)),1,12);cv2.line(z,p((48.5,20)),p((48.5,78)),1,7);cv2.circle(z,p((75,81)),6,1,-1);cv2.circle(z,p((28,87)),6,1,-1)
    cv2.fillPoly(z,[np.array([p(q) for q in((22,80),(40,102),(34,108),(20,113))])],1)
    return z
def uygula2(ad,pay=4,yol=None,cik=None):
    m=cv2.imread(yol or f'/home/claude/lawris/img/menu-{ad}.webp');o=m.copy();K=20
    Y1,X1=Y-K,max(0,X-21);hh,ww=h+K,w+110
    r=m[Y1:Y1+hh,X1:X1+ww].copy();ox=X-X1
    a=np.zeros((hh,ww),np.float32);a[K:K+h,ox:ox+w]=A;e=np.zeros((hh,ww),np.uint8);e[K:K+h,ox:ox+w]=E
    cz=cizgi()[Y1:Y1+hh,X1:X1+ww]
    z=cv2.dilate((e>127).astype(np.uint8),cv2.getStructuringElement(2,(2*pay+1,)*2))|cv2.dilate(cz,np.ones((3,3),np.uint8))
    taban=K+int(1712*s)
    z[taban:]=cv2.dilate((e>127).astype(np.uint8),np.ones((3,3),np.uint8))[taban:]
    z[K+int(1752*s):]=0
    if ad.startswith(('sgv','tapinak-kis')):   # ince ipler: yumuşak dolgu yeter (örnek dolgusu tuğlada kırıntı bırakıyor)
        ip=cv2.dilate(cz,np.ones((3,3),np.uint8));ip[:, :120+57-X1]=0; tem=r.copy()
        kutu=(slice(1196-Y1,1262-Y1),slice(120+57-X1,120+94-X1));iz=np.zeros_like(ip);iz[kutu]=ip[kutu]
        r=cv2.inpaint(tem,iz*255,5,cv2.INPAINT_NS if ad.startswith('sgv') else cv2.INPAINT_TELEA);z[kutu]=0
    # kaide üstü ile meydan ayrı doldurulur
    kaide=np.zeros((hh,ww),np.uint8);kaide[taban:]=1
    gor=(a<.98).astype(np.uint8)
    d=z&gor; dy=d&(1-kaide)
    f=dolgu(r,dy,(z|(a>.02)).astype(np.uint8)|kaide)
    f2=cv2.inpaint(np.clip(f,0,255).astype(np.uint8),((z&kaide)*255),3,cv2.INPAINT_TELEA)
    f=np.where(kaide[...,None]>0,f2,f)
    r0=o[Y:Y+h,X:X+w];g=((A>.95)&(cv2.erode(E,np.ones((5,5)))>127));src=lab(pre/np.maximum(A,1e-3)[...,None]);ref=lab(r0.astype(np.float32))
    P=[2,10,25,50,75,90,98];sx=np.percentile(src[...,0][g],P);rx=np.percentile(ref[...,0][g],P);y=src.copy()
    y[...,0]=np.interp(src[...,0],np.r_[0,sx,100],np.r_[0,rx,min(100,rx[-1]+4)])
    q=g&(src[...,0]>45);q2=g&(ref[...,0]>rx[2])
    for c in(1,2): y[...,c]=(src[...,c]-np.median(src[...,c][q]))*np.clip(ref[...,c][q2].std()/src[...,c][q].std(),.5,1.1)+np.median(src[...,c][q])+(np.median(ref[...,c][q2])-np.median(src[...,c][q]))*np.clip(y[...,0]/40,0,1)
    n=cv2.cvtColor(y.astype(np.float32),cv2.COLOR_LAB2BGR)*255
    f[K:K+h,ox:ox+w]=f[K:K+h,ox:ox+w]*(1-A[...,None])+n*A[...,None]
    m[Y1:Y1+hh,X1:X1+ww]=np.clip(f,0,255);cv2.imwrite(cik or f'/tmp/perf/yeni-{ad}.png',m)
    return o,m
if __name__=='__main__':
    P=[]
    for ad in sys.argv[1:]:
        o,m=uygula2(ad);c=lambda i:cv2.resize(i[1110:1440,15:260],None,fx=2.4,fy=2.4,interpolation=cv2.INTER_CUBIC);P+=[c(o),c(m)]
    n=4;cv2.imwrite('/tmp/perf/h2.jpg',np.vstack([np.hstack(P[i:i+n]) for i in range(0,len(P),n)]),[1,90])
