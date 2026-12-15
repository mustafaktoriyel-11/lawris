# v234: Gemini gündüz/gece menü görselini işler (yüz taşıma, küçük silmeler, ton, gece pencere ışığı, webp + uzak). Klasikle 0 px hizalı görsel içindir. Kaynak yollarını ve dosya sonundaki yaz() adlarını temaya göre değiştir.
import cv2,numpy as np
U='/mnt/user-data/uploads/'; R='/home/claude/lawris/img/'
kl=cv2.imread('/home/claude/lawris/img/menu-tapinak.webp'); S=1438/1080
kb=cv2.resize(kl,(1438,2576),interpolation=cv2.INTER_CUBIC)
def maske(img,poly,esik):
    L=cv2.cvtColor(img,6); m=np.zeros(L.shape,np.uint8); cv2.fillPoly(m,[np.array(poly,np.int32)],255)
    a=((L>esik)*255).astype(np.uint8); a=cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); a=cv2.dilate(a,np.ones((5,5),np.uint8))
    r=cv2.bitwise_and(m,a); n,lb,st,_=cv2.connectedComponentsWithStats(r); r=((lb==1+np.argmax(st[1:,4]))*255).astype(np.uint8)
    cs,_=cv2.findContours(r,0,2); f=np.zeros_like(r); cv2.drawContours(f,cs,-1,255,-1); return f
pk=[(931,1150),(980,1150),(988,1185),(982,1206),(970,1212),(940,1212),(926,1200),(922,1178)]
mb=maske(kb,[(x*S,y*S) for x,y in pk],118)
def isle(src,tepe=False):
    y=cv2.imread(src)
    # soldaki küçük kulenin ucundaki minik haç: gökle kapat
    x0,x1,y0,y1=133,148,1148,1168
    a=y[y0:y1,x0-4:x0].mean(1);b=y[y0:y1,x1:x1+4].mean(1)
    for r in range(y0,y1):
        k=min(r,1162); t=np.linspace(0,1,x1-x0)[:,None]; y[r,x0:x1]=(a[k-y0]*(1-t)+b[k-y0]*t)
    cv2.line(y,(133,1168),(147,1168),tuple(int(v) for v in y[1170,128]*0+30),1,cv2.LINE_AA)
    x0,y0,x1,y1=1250,1625,1320,1700
    lk=cv2.cvtColor(kb,cv2.COLOR_BGR2LAB).astype('f4'); ly=cv2.cvtColor(y,cv2.COLOR_BGR2LAB).astype('f4'); o=lk.copy(); q=np.linspace(0,1,256)
    for c in range(3): o[...,c]=np.interp(lk[...,c],np.quantile(lk[y0:y1,x0:x1,c],q),np.quantile(ly[y0:y1,x0:x1,c],q))
    r=cv2.cvtColor(np.clip(o,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR); r=cv2.addWeighted(r,1.4,cv2.GaussianBlur(r,(0,0),1),-.4,0)
    a=cv2.GaussianBlur(mb.astype('f4')/255,(0,0),.9)[...,None]
    return (r*a+y*(1-a)).astype(np.uint8)
def yaz(im,ad,ton=None):
    k=cv2.resize(im,(1080,1935),interpolation=cv2.INTER_AREA)
    if ton:
        p,kn,d=ton; f=k.astype('f4')*p; f=(f-128*p)*kn+128*p; g=f.mean(2,keepdims=True); k=np.clip(g+(f-g)*d,0,255).astype(np.uint8)
    cv2.imwrite(R+f'menu-{ad}.webp',k,[cv2.IMWRITE_WEBP_QUALITY,82])
    cv2.imwrite(R+f'menu-{ad}-uzak.webp',cv2.GaussianBlur(cv2.resize(k,(180,322),interpolation=cv2.INTER_AREA),(0,0),3),[cv2.IMWRITE_WEBP_QUALITY,82])
g=isle(U+'12b1016f-image.jpg'); n=isle(U+'cdbba586-image.jpg',True)
H=cv2.cvtColor(n,cv2.COLOR_BGR2HSV); w=((H[...,0]>8)&(H[...,0]<32)&(H[...,1]>85)&(H[...,2]>125)).astype('f4'); w[:880]=0   # yanan pencereler ve yansımaları
w=cv2.GaussianBlur(cv2.morphologyEx(w,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)),(0,0),1.2)[...,None]; hale=cv2.GaussianBlur(w,(0,0),16)[...,None]
n2=np.clip(n.astype('f4')*1.06*(1+w*0.42)+hale*np.array([14,62,96],'f4'),0,255).astype(np.uint8)
yaz(g,'ays',(.9,1.08,1.18)); yaz(n2,'ays-gece')
cv2.imwrite('/tmp/g/yuz.jpg',np.hstack([cv2.resize(x[1510:1720,1180:1370],None,fx=3,fy=3,interpolation=3) for x in (g,n)]+[cv2.resize(np.hstack([g[1130:1210,100:180],n[1130:1210,100:180]]),(1260,630),interpolation=3) ]))
# yanan pencereler
h=cv2.cvtColor(n,cv2.COLOR_BGR2HSV); m=((h[...,0]>10)&(h[...,0]<30)&(h[...,1]>110)&(h[...,2]>190)).astype(np.uint8); m[1710:]=0
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); N,lb,st,ce=cv2.connectedComponentsWithStats(m)
print([[int(ce[i][0]),int(ce[i][1]),int(st[i][2]),int(st[i][3])] for i in range(1,N) if st[i][4]>180])
