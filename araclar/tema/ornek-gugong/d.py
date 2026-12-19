import re
def d(f,*P):
    s=open(f).read()
    for a,b in P:
        assert s.count(a)==1,(f,s.count(a),a[:70]);s=s.replace(a,b)
    open(f,'w').write(s)
