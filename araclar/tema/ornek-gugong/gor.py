import sys;sys.path.insert(0,'/home/claude/lawris/araclar/tema/heykel')
import cv2,numpy as np,gor2
from gor2 import iust,mag
gor2.KUTU=();kl=cv2.imread('/home/claude/lawris/img/menu-tapinak.webp');P=[]
K=lambda i:cv2.GaussianBlur(cv2.Canny(cv2.cvtColor(i,6),60,150).astype(np.float32),(0,0),1.5)
g=cv2.imread('gun-temiz.png');e1=K(kl);best=None
for sx in np.arange(1.334,1.350,.002):
  for sy in np.arange(1.324,1.346,.002):
    w=K(cv2.warpAffine(g,np.float32([[1/sx,0,10],[0,1/sy,20]]),(1100,1975),flags=cv2.INTER_AREA));v=0;p=None
    r=cv2.matchTemplate(w[1380:1640,40:1070],e1[1400:1590,60:1020],cv2.TM_CCOEFF_NORMED);_,v,_,p=cv2.minMaxLoc(r)
    if best is None or v>best[0]: best=(v,sx,sy,10+60-p[0]-40,20+1400-p[1]-1380)
print(best);_,sx,sy,tx,ty=best
for ad in('gun','gece'):
    i=cv2.imread('gun-temiz.png' if ad=='gun' else 'gece-ham.jpg')
    m=cv2.warpAffine(cv2.GaussianBlur(i,(0,0),.5),np.float32([[1/sx,0,tx],[0,1/sy,ty]]),(1080,1935),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT_101);cv2.imwrite(f'{ad}-h.png',m)
    m=mag(iust(m,ad=='gece'),ad=='gece');cv2.imwrite(f'{ad}-s.png',m)
    for x in(15,815): P.append(cv2.resize(m[1130:1430,x:x+250],None,fx=4,fy=4,interpolation=2))
cv2.imwrite('a.jpg',np.vstack([np.hstack(P[:2]),np.hstack(P[2:])]),[1,90])
