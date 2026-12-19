import cv2,numpy as np,glob
i=cv2.imread(glob.glob('/tmp/claude-tool-results/*/mcp-remote-browser-blob-*yrn4eb*.png')[0]);H,W=i.shape[:2];print(i.shape)
# teras üstündeki insanlar: kapı hizasının üst sırası aşağı uzatılır
for x in range(60,1478):
    if 455<x<545 or 985<x<1072: b=556
    else: b=529
    i[503:b,x]=(i[499,x]*.55+np.array([30,30,60])*.45).astype(np.uint8)
def merd(p):   # yan merdivenler: düz basamak
    m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.array(p)],1);y=np.arange(H);k=np.where((y//3)%3==0,78,128);c=np.repeat(k[:,None],W,1)[...,None]+np.array([0,2,6]);i[m>0]=c[m>0].astype(np.uint8)
sol=[(446,556),(516,556),(500,716),(372,716)];merd(sol);merd([(W-1-x+1,y) for x,y in sol])
# korkuluk: sol merdivenin iki yanı
for s in(1,-1):
    X=lambda x:x if s>0 else W-x
    for a,b in(((450,530),(384,716)),((530,530),(512,716))): cv2.line(i,(X(a[0]),a[1]),(X(b[0]),b[1]),(196,206,214),9,cv2.LINE_AA);cv2.line(i,(X(a[0]+6),a[1]),(X(b[0]+6),b[1]),(96,100,108),2,cv2.LINE_AA)
o=i[:712].copy();z=np.full((60,W,3),(118,120,122),np.uint8);o=np.vstack([o,z]);cv2.imwrite('yasak-sehir.jpg',o,[1,94]);print(o.shape)
