import cv2,numpy as np
from PIL import Image
D='/home/claude/lawris/img/'
y0,y1=1330,1430;X=[246,348,463,580,869,985,1099,1202]
yy,xx=np.mgrid[y0:y1,0:1438].astype(np.float32);R=np.zeros_like(xx);B=np.zeros_like(xx)
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
for i,x in enumerate(X):
    x*=.9922;w=sm((29-np.abs(xx-x))/11)*np.clip((yy-1345)/52,0,1)*sm((1413-yy)/13);R=np.maximum(R,w);B[np.abs(xx-x)<40]=(i*.37)%1
G=np.clip(R/.02,0,1);M=np.dstack([R,G,B])
Image.fromarray((M*255+.5).astype(np.uint8)).save(D+'menu-gug-fener.png')
for ad,c in(('gun',''),('gece','-gece')):
    i=cv2.imread(f'{ad}-s.png');Image.fromarray(i[...,::-1]).save(D+f'menu-gug{c}.webp','WEBP',quality=81,method=6)
    u=cv2.GaussianBlur(cv2.resize(i,(180,322),interpolation=3),(0,0),2.2);Image.fromarray(u[...,::-1]).save(D+f'menu-gug{c}-uzak.webp','WEBP',quality=80)
    if ad=='gun': Image.fromarray(cv2.resize(i,(400,717),interpolation=3)[...,::-1]).save(D+'kucuk/gug.webp','WEBP',quality=82)
