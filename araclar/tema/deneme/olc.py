import cv2,numpy as np,json
AD=['Forum','Bazilika','Rostra','Tabularium','Senato','Vesta','Palatin','Pantheon','Concilium']
(bx,by,bw,bh,cell),_=json.load(open('b.json'))
i=cv2.imread('01.png');print(i.shape)
# oyun alanı: çerçevenin içi (10x20 hücre)
W=cell*9 if bw<380 else cell*10
def alan(m,a):
    g=cv2.imread(f'{m}{a}.png');return g[150:772*1,90:732] if 0 else g[140:1546//2*2-774+0+0,90:732]
g=cv2.imread('01.png');cv2.imwrite('k.jpg',g[130:780,60:762]);R={}
def lab(g): return cv2.cvtColor(g.astype(np.float32)/255,cv2.COLOR_BGR2LAB)
V=[];H=[]
for m in range(9):
  for a in range(3):
    g=cv2.imread(f'{m}{a}.png')[150:1520,100:722];L=lab(g);l,A,B=L[...,0],L[...,1],L[...,2];c=np.hypot(A,B)
    ss=cv2.cvtColor(g,6);e=cv2.Laplacian(cv2.GaussianBlur(ss,(0,0),1.2).astype(np.float32),5);
    V.append([l.mean(),np.percentile(l,95)-np.percentile(l,5),c.mean(),B.mean(),np.abs(e).mean()])
    h=cv2.calcHist([L],[0,1,2],None,[10,12,12],[0,100.01,-60,60,-60,60]).ravel();H.append(h/h.sum())
V=np.array(V);H=np.array(H);n=['parlaklık','kontrast','renk','sıcaklık','ayrıntı']
print('        '+' '.join(f'{x:>10}' for x in n))
for k,v in enumerate(V): print(f'{AD[k//3][:10]:>10} {"I"*(k%3+1):>3}',' '.join(f'{x:10.1f}' for x in v))
bc=lambda p,q:float(np.sqrt(p*q).sum())
print('renk örtüşmesi (1=aynı)  aynı mekân I-II, II-III, I-III; farklı mekân aynı aşama ort')
print([round(np.mean([bc(H[m*3+x],H[m*3+y]) for m in range(9)]),2) for x,y in((0,1),(1,2),(0,2))])
for a in range(3): 
    M=np.array([[bc(H[p*3+a],H[q*3+a]) for q in range(9)] for p in range(9)]);print('aşama',a+1,'mekânlar arası',round((M.sum()-9)/72,2),'| her mekânın ötekilerle ort:',{AD[p]:round((M[p].sum()-1)/8,2) for p in range(9)});np.fill_diagonal(M,0);k=np.dstack(np.unravel_index(np.argsort(-M.ravel())[:6:2],(9,9)))[0];print([(AD[x],AD[y],round(M[x,y],2)) for x,y in k])
print('mekân geçişi adımı (önceki III -> yeni I) parlaklık/renk/sıcaklık',[(AD[m],np.round(V[m*3]-V[m*3-1],0)[[0,2,3]].tolist()) for m in range(1,9)])
json.dump(V.tolist(),open('v.json','w'))
# renk şeridi
s=[cv2.imread(f'{m}{a}.png')[150:1520,100:722].reshape(-1,3).mean(0).round().astype(int)[::-1].tolist() for m in range(9) for a in range(3)];json.dump(s,open('renk.json','w'));print(s)
