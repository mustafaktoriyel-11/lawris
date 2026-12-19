import cv2,numpy as np
i=cv2.imread('6-vesta.png');H,W=i.shape[:2];f=i.astype(np.float32)/255
# ---- gök maskesi
g=np.full((H,W),cv2.GC_PR_BGD,np.uint8);b,gg,r=[f[...,k] for k in range(3)]
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
g[:650]=cv2.GC_FGD;g[950:]=cv2.GC_BGD
P=lambda p,v:cv2.fillPoly(g,[np.array(p)],v)
mav=(b-r>.06)&(yy<900);g[(yy>=650)&mav]=cv2.GC_PR_FGD
P([(250,950),(250,850),(330,800),(480,745),(490,725),(595,725),(600,745),(760,800),(830,850),(830,950)],cv2.GC_BGD)   # tapınak çatısı
P([(833,950),(833,735),(905,700),(975,725),(1000,765),(1080,775),(1080,950)],cv2.GC_BGD);P([(700,775),(830,770),(830,800),(770,800)],cv2.GC_BGD)
P([(0,950),(0,810),(165,785),(205,782),(225,810),(225,950)],cv2.GC_BGD)
P([(0,650),(150,650),(150,745),(120,755),(0,765)],cv2.GC_FGD)
m1,m2=np.zeros((1,65)),np.zeros((1,65));cv2.grabCut(i[600:1000],g[600:1000],None,m1,m2,6,cv2.GC_INIT_WITH_MASK)
m=((g==1)|(g==3)).astype(np.uint8)
n,l,st,_=cv2.connectedComponentsWithStats(m,connectivity=4)
for k in range(1,n):
    if st[k,4]<60 or (k!=l[10,10] and st[k,4]<20000 and (f[l==k][:,0]-f[l==k][:,2]).mean()<.08): m[l==k]=0
koyu=(f.max(2)<.45)&(yy>640)&(yy<960);m[koyu]=0
kk=((xx>588)&(xx<604)&(yy>718)&(yy<742))|((xx>310)&(xx<350)&(yy>785)&(yy<805));m[(b-r>.03)&(b>.62)&kk]=1;
[cv2.fillPoly(m,[np.array(q)],1) for q in([(216,828),(219,828),(219,880),(216,879)],[(227,831),(231,832),(231,883),(227,882)],[(238,836),(239,862),(248,888),(238,885)])];m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8));M=cv2.GaussianBlur(m.astype(np.float32),(0,0),.8)[...,None]
cv2.imwrite('maske.png',m*255)
lab=cv2.cvtColor(f,cv2.COLOR_BGR2LAB);L=lab[...,0]
# ---- alacakaranlık göğü
Y=np.array([0,300,560,720,860,960],np.float32);GL=[42,50,60,70,79,82];GA=[6,8,10,11,10,9];GB=[-29,-26,-18,-3,14,18]
y=np.arange(H,dtype=np.float32);gl,ga,gb=[np.interp(y,Y,v).astype(np.float32)[:,None]*np.ones((1,W),np.float32) for v in(GL,GA,GB)]
e=cv2.GaussianBlur(xx*0+1,(0,0),1);yan=((xx-W*.5)/(W*.5))
gl+= -2.5*yan;gb+= -4*yan*(yy/900).clip(0,1);ga+=0   # sol ufuk daha ılık
mav=(lab[...,2]);bulut=np.clip((lab[...,2]-cv2.GaussianBlur(np.where(yy[...]<640,lab[...,2],lab[...,2]),(0,0),1)*0-np.interp(y,[0,700,900],[-38,-22,-14]).astype(np.float32)[:,None])/22,0,1)
taban=np.array([np.percentile(L[k][m[k]>0],35) if (m[k]>0).sum()>50 else np.nan for k in range(H)]);ok=~np.isnan(taban);taban=np.interp(y,y[ok],taban[ok]);taban=cv2.GaussianBlur(taban.astype(np.float32)[:,None],(1,0),0,sigmaY=30)
dL=(L-taban);nl=gl+dL*.75;na=ga+bulut*4;nb=gb+bulut*13
sky=cv2.cvtColor(np.dstack([nl.clip(0,96),na,nb]).astype(np.float32),cv2.COLOR_LAB2BGR).clip(0,1)
# ---- yapılar: mor ortam ışığı + ateşin ışığı
amb=np.dstack([.83-.01*yan,.79+0*yan,.83-.02*yan]).astype(np.float32)   # BGR
zem=np.clip((yy-1250)/650,0,1)[...,None];amb=amb*(1-.16*zem)
def hale(cx,cy,rx,ry): return np.exp(-(((xx-cx)/rx)**2+((yy-cy)/ry)**2))
kol=((yy<1345)&(yy>885)).astype(np.float32)
gl1=hale(540,1120,150,170)*.62+hale(540,1130,300,260)*.16
ust=1/(1+np.exp((895-yy)/8));gl1*=ust
gl2=hale(540,1290,190,150)*.20*(yy>1195)+hale(540,1420,300,240)*.10*(yy>1345)
G=cv2.GaussianBlur((gl1+gl2).astype(np.float32),(0,0),3)[...,None]*np.array([.22,.62,1.15],np.float32)
gri=f.mean(2,keepdims=True);alb=f*.92+gri*.08
yapi=alb*(amb+G);yapi=yapi/(1+np.maximum(yapi-.85,0)*.9)
# alevin kendisi
al=(hale(540,1135,26,34)[...,None]*(f[...,2:3]>.55))
yapi=yapi*(1-al)+np.clip(f*1.12,0,1)*al
o=sky*M+yapi*(1-M)
# tapınağın kenarına ufuktan ince ılık ışık yok; hafif ortak pus ufukta
pus=(np.exp(-((yy-800)/150)**2)*.10*(1-((yy>700)&(np.abs(xx-540)<300)).astype(np.float32)))[...,None];pus=cv2.GaussianBlur(pus,(0,0),8)[...,None]
o=o*(1-pus*(1-M))+np.array([.72,.72,.88],np.float32)*pus*(1-M)
cv2.imwrite('6-vesta-sakin.png',(o.clip(0,1)*255).round().astype(np.uint8))
