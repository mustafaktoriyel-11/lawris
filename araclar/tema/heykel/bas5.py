# magistratın başı: klasik KIŞ görselinden (arka plan bulaşmamış tek temiz kaynak). Hat: kaynağın kendi açık saç pikselleri + ~1 px mürekkep çizgisi
import sys,cv2,numpy as np
sys.path.insert(0,'/home/claude/lawris/araclar/tema/heykel');from yerlestir2 import dolgu
X0,Y0,X1,Y1=905,1130,1005,1235
lab=lambda x:cv2.cvtColor((np.clip(x,0,255)/255).astype(np.float32),cv2.COLOR_BGR2LAB);bgr=lambda y:cv2.cvtColor(y.astype(np.float32),cv2.COLOR_LAB2BGR)*255
def kay(g): return cv2.imread('/home/claude/lawris/araclar/tema/heykel/kis'+('-gece' if g else '')+'.png')
def hat():
    k=kay(0)[Y0:Y1,X0:X1];L=lab(k.astype(np.float32))[...,0];U=6
    b=cv2.resize(L,None,fx=U,fy=U,interpolation=cv2.INTER_CUBIC);q=(b>43).astype(np.uint8)
    # bölge: başın kaba çevresi; omuz altı alınmaz
    kb=np.zeros_like(q);C=[(16.8,19),(19.5,15.5),(22.6,12.4),(26.5,11),(31,10.2),(35,10.2),(39,11.2),(42,12.6),(45,14.8),(48.3,18.6),(51,24.5),(53.4,32),(55,41),(55.4,50),(55,58),(50,61.2),(47.5,62.5),(35.5,68.5),(20.5,64.5),(17.5,61.5),(14.2,60.4),(13.4,50),(13.2,40),(12.8,32),(14.6,26)]
    cv2.fillPoly(kb,[np.array([[(920+x+.5-X0)*U,(1146+y+.5-Y0)*U] for x,y in C]).astype(int)],1);q&=kb
    IC=[(380,250),(420,290),(436,340),(450,400),(448,460),(452,525),(440,545),(395,535),(350,530),(350,400)]   # kulak-boyun ile bukleler arasındaki koyu saç
    cv2.fillPoly(q,[np.array([[(922+x/9-X0)*U,(1145+y/9-Y0)*U] for x,y in IC]).astype(int)],1)
    q=cv2.morphologyEx(q,cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(13,13)));n,l,s,_=cv2.connectedComponentsWithStats(q);q=(l==1+s[1:,4].argmax()).astype(np.uint8)
    c,_=cv2.findContours(q,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);q[:]=0;cv2.drawContours(q,c,-1,1,-1);q=cv2.morphologyEx(q,cv2.MORPH_OPEN,cv2.getStructuringElement(2,(7,7)))
    d=cv2.dilate(q,cv2.getStructuringElement(2,(11,11)))   # mürekkep hattı payı (~0,9 px)
    kc=lambda i:cv2.GaussianBlur(cv2.resize(i.astype(np.float32),(X1-X0,Y1-Y0),interpolation=cv2.INTER_AREA),(0,0),.32)
    A,H=kc(q),kc(d);H[1205-Y0:]=0;return A,H
A,HAT=hat()
def tasi(m,gece,sil,dx=0,dy=-1):
    """dx,dy: kaynağın hedefe kayması (kış görseli 1 px aşağıda)"""
    k=kay(gece);w=lambda i:cv2.warpAffine(i,np.float32([[1,0,dx],[0,1,dy]]),(X1-X0,Y1-Y0),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    a,h=np.clip(w(A),0,1),np.clip(w(HAT),0,1);r=m[Y0:Y1,X0:X1].copy();f=r.astype(np.float32)
    if sil:
        es=np.zeros(a.shape,np.uint8);cv2.fillPoly(es,[np.array(sil)-[X0,Y0]],1);ya=(es|(h>.02).astype(np.uint8));ya[1200-Y0:]=1;f=dolgu(r,es&(np.maximum(a,h)<.98).astype(np.uint8),ya)
    gv=(slice(1225,1300),slice(925,985));sa,sb=lab(k[gv].astype(np.float32)),lab(m[gv].astype(np.float32));P=[5,25,50,75,95]
    y=lab(w(k[Y0:Y1,X0:X1].astype(np.float32)));y[...,0]=np.interp(y[...,0],np.r_[0,np.percentile(sa[...,0],P),100],np.r_[0,np.percentile(sb[...,0],P),100])
    for c in(1,2): y[...,c]+=(np.median(sb[...,c])-np.median(sa[...,c]))*np.clip(y[...,0]/40,0,1)
    y=bgr(y);hk=np.percentile(m[1225:1300,915:990].reshape(-1,3),2,axis=0)
    f=f*(1-h[...,None])+hk*h[...,None];m[Y0:Y1,X0:X1]=np.clip(f*(1-a[...,None])+y*a[...,None],0,255);return m
GEM=[[930,1148],[980,1148],[983,1172],[978,1190],[974,1199],[970,1203],[938,1203],[934,1192],[928,1172]]        # Gemini'nin kendi başı
ESKI=[[931,1152],[945,1148],[968,1148],[978,1155],[985,1172],[986,1206],[970,1207],[940,1207],[930,1200],[928,1175]]   # eski taşınmış baş
