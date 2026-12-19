import cv2,numpy as np
AD=['Forum','Bazilika','Rostra','Tabularium','Senato','Vesta','Palatin','Pantheon','Concilium']
def ol(f):
    g=cv2.imread(f)[150:1520,100:722];L=cv2.cvtColor(g.astype(np.float32)/255,cv2.COLOR_BGR2LAB);h=cv2.calcHist([L],[0,1,2],None,[10,12,12],[0,100.01,-60,60,-60,60]).ravel();return h/h.sum(),L.reshape(-1,3).mean(0),L[900:].reshape(-1,3).mean(0)
for ad,q in(('ESKİ',''),('YENİ','s/')):
  for a in range(3):
    R=[ol(f'{q}{m}{a}.png') for m in range(9)]
    M=np.array([[np.sqrt(x[0]*y[0]).sum() for y in R] for x in R]);o=(M.sum(1)-1)/8
    C=np.array([x[1] for x in R]);uz=[np.linalg.norm(C[m]-np.delete(C,m,0).mean(0)) for m in range(9)]
    print(ad,'aşama',a+1,'örtüşme',{AD[m][:5]:round(float(o[m]),2) for m in range(9)},'\n   ortalama renkten uzaklık',{AD[m][:5]:round(float(uz[m]),1) for m in range(9)},'\n   a*(mor-yeşil)',[round(float(c[0+1]),1) for c in C])
I=lambda m,a:cv2.resize(cv2.imread(f's/{m}{a}.png')[130:1600],(220,393),interpolation=3)
cv2.imwrite('a.jpg',np.vstack([np.hstack([I(m,a) for m in range(9)]) for a in range(3)]),[1,90])
