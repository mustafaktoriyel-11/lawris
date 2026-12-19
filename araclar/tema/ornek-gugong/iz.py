import cv2,numpy as np,sys
i=cv2.imread('/mnt/user-data/uploads/4788be1d-image.jpg',0);print(i.shape);k=i.shape[1]/2576
# yıldızlar (görselden okunan yerler) ve bağlar
S=[(277,474),(383,546),(507,549),(651,462),(788,473),(902,605),(1032,661),(1143,633),(1254,497),(1404,442),(1550,502),(1681,666),(1807,737),(1942,661),(1880,443),(1990,350),(2108,373),(1935,209),(2178,351),(2394,480),(953,727),(857,723),(793,805),(1152,763),(1253,805),(1663,776),(1625,877),(2018,776),(2127,750)]
B=[(0,1),(1,2),(2,3),(3,4),(4,5),(5,6),(6,7),(7,8),(8,9),(9,10),(10,11),(11,12),(12,13),(13,14),(14,15),(15,16),(6,20),(20,21),(21,22),(7,23),(23,24),(12,25),(25,26),(13,27),(27,28)]
b=(i>90).astype(np.uint8)
# merkezleri düzelt
q=cv2.morphologyEx(b,cv2.MORPH_OPEN,cv2.getStructuringElement(2,(11,11)));n,_,st,ce=cv2.connectedComponentsWithStats(q)
SS=[]
for x,y in S:
    d=np.hypot(ce[1:,0]-x*k,ce[1:,1]-y*k);j=d.argmin();SS.append(tuple(ce[1+j]) if d[j]<14 else (x*k,y*k));
    if d[j]>=14: print('uzak',x,y,d[j])
m=b.copy()
for a,c in B: cv2.line(m,tuple(int(round(v)) for v in SS[a]),tuple(int(round(v)) for v in SS[c]),0,9)
for j,(x,y) in enumerate(SS): cv2.circle(m,(int(round(x)),int(round(y))),15 if j!=18 else 12,0,-1)
# kesilen dış çizgileri köprüle: bağ maskesi içinde, orijinalde çizgi dışında genişleyen
h=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(3,3)))
h=cv2.resize(h*255,(1288,552),interpolation=cv2.INTER_AREA);h=(h>70).astype(np.uint8)
def thin(a):
    a=np.pad(a,1).astype(bool)
    while 1:
        ch=0
        for s in(0,1):
            P=[np.roll(a,v,(0,1)) for v in((1,0),(1,-1),(0,-1),(-1,-1),(-1,0),(-1,1),(0,1),(1,1))]
            N=sum(p.astype(int) for p in P);A=sum((~P[j]&P[(j+1)%8]).astype(int) for j in range(8))
            c1=~(P[0]&P[2]&P[4]) if s==0 else ~(P[0]&P[2]&P[6]);c2=~(P[2]&P[4]&P[6]) if s==0 else ~(P[0]&P[4]&P[6])
            r=a&(N>=2)&(N<=6)&(A==1)&c1&c2;ch+=r.sum();a=a&~r
        if not ch: return a[1:-1,1:-1]
t=thin(h);pts={(x,y) for y,x in zip(*np.nonzero(t))}
def nb(p):
    x,y=p;r=[(x+dx,y+dy) for dx,dy in((1,0),(-1,0),(0,1),(0,-1)) if (x+dx,y+dy) in pts]
    for dx,dy in((1,1),(1,-1),(-1,1),(-1,-1)):
        if (x+dx,y+dy) in pts and (x+dx,y) not in pts and (x,y+dy) not in pts: r.append((x+dx,y+dy))
    return r
deg={p:len(nb(p)) for p in pts};kul=set();L=[]
def yuru(p,q):
    l=[p,q];kul.add((p,q));kul.add((q,p))
    while deg[q]==2:
        r=[z for z in nb(q) if z!=p and (q,z) not in kul]
        if not r: break
        p,q=q,r[0];kul.add((p,q));kul.add((q,p));l.append(q)
    return l
for p in sorted(pts):
    if deg[p]!=2:
        for q in nb(p):
            if (p,q) not in kul: L.append(yuru(p,q))
for p in sorted(pts):
    for q in nb(p):
        if (p,q) not in kul and deg[p]==2: L.append(yuru(p,q))
O=[]
for l in L:
    if len(l)<4: 
        if len(l)<3 and not(deg[l[0]]>2 and deg[l[-1]]>2): continue
    if len(l)<7 and (deg[l[0]]==1 or deg[l[-1]]==1): continue
    a=np.array(l,np.float32);
    if len(a)>8:
        s=a.copy();
        for _ in range(6): s[1:-1]=(s[:-2]+2*s[1:-1]+s[2:])/4
        a=s
    c=cv2.approxPolyDP(a.reshape(-1,1,2),.6,False)[:,0];O.append(np.round(c).astype(int))
print('çizgi',len(O),'nokta',sum(map(len,O)))
AB='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
e=lambda v:AB[v>>6]+AB[v&63]
txt='.'.join(''.join(e(x)+e(y) for x,y in o) for o in O);print(len(txt))
yl=[[round(x/k/2),round(y/k/2)] for x,y in SS]
open('ejder.txt','w').write(txt);open('yildiz.txt','w').write(repr(yl).replace(' ','')+'\n'+repr([list(z) for z in B]).replace(' ',''))
v=np.zeros((1104,2576,3),np.uint8)
for o in O: cv2.polylines(v,[o.reshape(-1,1,2)*2],False,(230,210,170),3,cv2.LINE_AA)
for a,c in B: cv2.line(v,tuple(2*np.array(yl[a])),tuple(2*np.array(yl[c])),(120,160,220),2,cv2.LINE_AA)
for p in yl: cv2.circle(v,tuple(2*np.array(p)),9,(255,255,255),-1)
cv2.imwrite('a.jpg',cv2.resize(v,(1600,686),interpolation=3))
