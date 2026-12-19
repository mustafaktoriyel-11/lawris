import sys;sys.path.insert(0,'/home/claude/lawris/araclar/tema/heykel')
import cv2,numpy as np
sys.path.insert(0,'/home/claude/lawris/araclar/tema/heykel');from bas5 import A as BA,HAT
from yerlestir import A,X,Y,h as hh,w as ww
i=cv2.imread('/home/claude/lawris/img/menu-tapinak.webp');H,W=i.shape[:2]
P=np.array([(73,366),(82,360),(176,360),(181,364),(214,345),(866,345),(902,361),(1004,361),(1006,382),(1023,384),(1020,398),(1013,402),(1013,488),(1026,494),(1026,519),(945,519),(945,538),(133,538),(133,519),(51,519),(51,494),(66,488),(66,402),(57,396),(57,384),(73,382)])+[0,1050]
M=np.array([(935,112),(950,104),(966,112),(974,140),(976,162),(998,175),(1005,205),(1004,262),(994,318),(985,360),(992,371),(915,371),(918,355),(926,345),(922,300),(930,280),(904,262),(902,245),(912,235),(908,190),(922,165),(932,160),(930,130)])+[0,1050]
g=np.full((H,W),2,np.uint8);g[:]=0
z=np.zeros((H,W),np.uint8);cv2.fillPoly(z,[M],1);el=lambda n:cv2.getStructuringElement(2,(n,n))
g[cv2.dilate(z,el(21))>0]=2;g[z>0]=3;g[cv2.erode(z,el(19))>0]=1
b,f=np.zeros((1,65)),np.zeros((1,65));s=(slice(1130,1440),slice(860,1050));r=g[s].copy();cv2.grabCut(i[s],r,None,b,f,8,cv2.GC_INIT_WITH_MASK)
m=np.zeros((H,W),np.uint8);q=((r==1)|(r==3)).astype(np.uint8);n,l,st,_=cv2.connectedComponentsWithStats(q);q=(l==1+st[1:,4].argmax()).astype(np.uint8);c,_=cv2.findContours(q,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);cv2.drawContours(q,c,-1,1,-1);q=cv2.dilate(cv2.morphologyEx(q,cv2.MORPH_OPEN,el(3)),el(3));m[s]=q
cv2.fillPoly(m,[P],1);a=cv2.GaussianBlur(m.astype(np.float32),(0,0),.6);I=np.zeros((H,W),np.float32);I[Y:Y+hh,X:X+ww]=A;a=np.maximum(a,I)
b=np.zeros((H,W),np.float32);b[1129:1234,905:1005]=np.clip(np.maximum(BA,HAT),0,1);a[1130:1206,925:985]=b[1130:1206,925:985];a[1206:]=np.maximum(a,b)[1206:]
# yeni zemin: sıvalı beyaz tören yolu (sacbe), iki yanında alçak taş bordür, dışı çimen
V,hw=1107,.5
yy,xx=np.mgrid[0:H*2,0:W*2].astype(np.float32)/2;t=np.maximum(yy-V,1);sx=(xx-540)/t;wx=np.abs(sx);wz=1400/t
rs=np.random.RandomState(7);n=lambda q:cv2.resize(rs.rand(H//q+2,W//q+2).astype(np.float32),(W*2,H*2),interpolation=cv2.INTER_CUBIC)-.5
def kaplama(wd,dz,renk,fark,kay):   # enine dizili tuğla / levha
    r=np.floor(wz/dz);fz=wz/dz-r;u=sx/wd+(np.mod(r,2)*.5 if kay else .5);q=np.floor(u);fu=u-q
    T=rs.rand(512,512).astype(np.float32)[np.mod(r,512).astype(int),np.mod(q,512).astype(int)]-.5
    return np.array(renk,np.float32)+T[...,None]*fark,np.minimum(np.minimum(fz,1-fz)*dz*t*t/1400,np.minimum(fu,1-fu)*wd*t)
tu,jt=kaplama(.34,.16,(138,130,122),34,1);yo,jy=kaplama(1.0,.42,(212,220,224),16,0);ke,jk=kaplama(9.,.42,(176,180,182),14,0)
tu=tu+(n(70)*14)[...,None];yo=yo+(n(90)*14)[...,None]
m1=(wx<hw)[...,None];m2=(wx<hw+.1)[...,None];R=np.where(m1,yo,np.where(m2,ke,tu));kal=np.clip(t/300,.3,1.8)
jj=np.where(m1[...,0],jy,np.where(m2[...,0],jk,jt));uz=np.clip((t-30)/90,.15,1)
j=np.maximum(np.clip(kal-jj+.5,0,1)*.62*uz,np.clip(kal-np.minimum(np.abs(wx-hw),np.abs(wx-hw-.1))*t+.5,0,1)*.75)
R=R*(1-j[...,None]);zem=cv2.resize(R,(W,H),interpolation=cv2.INTER_AREA)
u=np.linspace(0,1,1236)[:,None,None];o=np.zeros((H,W,3),np.float32);o[:1236]=np.array([176,116,58])*(1-u)+np.array([214,178,128])*u;o[1236:]=zem[1236:]
# kürsünün yumuşak gölgesi
g2=cv2.GaussianBlur(np.roll(np.roll(m,10,0),16,1).astype(np.float32),(0,0),9)[...,None];o[1236:]*=(1-.28*g2)[1236:]
o=o*(1-a[...,None])+i*a[...,None];cv2.imwrite('bos-sahne.jpg',np.clip(o,0,255).astype(np.uint8),[1,96])
