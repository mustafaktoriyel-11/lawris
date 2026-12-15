# v238: Efes pencere kenarındaki Yunanca yazıyı yol (path) olarak üretir; style.css'e bir kez uygulandı, yeniden ÇALIŞTIRMA (harf biçimleri ve aralıklar için örnek).
import re
p='style.css'; s=open(p,encoding='utf-8').read()
H={'Ν':(.8,'M0 1V0L1 1V0'),'Ο':(.95,'O'),'Θ':(.95,'O-'),'Μ':(1,'M0 1L.12 0L.5 .7L.88 0L1 1'),'Σ':(.74,'M1 0H0L.6 .5L0 1H1'),'Τ':(.84,'M0 0H1M.5 0V1'),'Ε':(.64,'M1 0H0V1H1M0 .5H.8'),'Λ':(.88,'M0 1L.5 0L1 1'),
 'Ω':(.95,'M0 1H.32C-.12 .72 -.08 0 .5 0C1.08 0 1.12 .72 .68 1H1'),'Ι':(.08,'M.5 0V1'),'Υ':(.82,'M0 0L.5 .5L1 0M.5 .5V1'),'Α':(.88,'M0 1L.5 0L1 1M.2 .66H.8'),
 'Γ':(.66,'M0 1V0H1'),'Ξ':(.74,'M0 0H1M.18 .5H.82M0 1H1'),'Η':(.78,'M0 0V1M1 0V1M0 .5H1'),'Κ':(.74,'M0 0V1M1 0L0 .55M.3 .4L1 1')}
B=7.2
def yol(pt,x0,w):
    if pt[0]=='O':
        r=f'M{x0+w/2:.1f} 2a{w/2:.1f} {B/2:.1f} 0 1 0 .01 0z'
        return r+(f'M{x0+w*.28:.1f} {2+B/2:.1f}h{w*.44:.1f}' if len(pt)>1 else '')
    out='';ax='';k=0
    for t in re.findall(r'[A-Z]|-?\d*\.?\d+',pt):
        if t.isalpha(): ax=t;k=0;out+=t;continue
        v=float(t); X=ax=='H' or (ax!='V' and k%2==0); out+=(' ' if k else '')+(f'{x0+v*w:.1f}' if X else f'{2+v*B:.1f}'); k+=1
    return out
def satir(m,ar,bos):
    x=1.5;d=''
    for ch in m:
        if ch==' ': x+=bos; continue
        w=H[ch][0]*B; d+=yol(H[ch][1],x,w); x+=w+ar
    W=round(x-ar+1.5)
    return W,f"<g fill='none' stroke-linecap='round' stroke-linejoin='round'><path d='{d}' transform='translate(0 1)' stroke='#021416' stroke-opacity='.75' stroke-width='1.2'/><path d='{d}' stroke='#c9a95e' stroke-opacity='.82' stroke-width='1'/></g>"
def svg(w,h,ic): return "url(\"data:image/svg+xml,"+(f"<svg xmlns='http://www.w3.org/2000/svg' width='{w}' height='{h}'>"+ic+"</svg>").replace('#','%23').replace('<','%3C').replace('>','%3E')+"\")"
w1,g1=satir('ΝΟΜΟΣ ΤΕΛΟΥΣ ΑΣΙΑΣ',4.6,10); w2,g2=satir('ΕΙΣΑΓΩΓΗΣ',5.4,8); w3,g3=satir('ΕΞΑΓΩΓΗΣ',5.4,8); w4,g4=satir('ΚΑΤΑ ΓΗΝ ΚΑΙ ΚΑΤΑ ΘΑΛΑΣΣΑΝ',2.9,7); HH=12
print(w1,w2,w3,w4)
SOL=svg(HH,w2,f"<g transform='translate(0 {w2}) rotate(-90)'>{g2}</g>"); SAG=svg(HH,w3,f"<g transform='translate(12 0) rotate(90)'>{g3}</g>")
Y=lambda _: f"""
    {svg(w1,HH,g1)} center top 7px no-repeat, {svg(w4,HH,g4)} center bottom 6px no-repeat,
    var(--ysol) left 4px center no-repeat, var(--ysag) right 4px center no-repeat,"""
i=s.index("html.vip-ephesus.ui-mix .overlay:not(#menu) {"); j=s.index("html.vip-ephesus.ui-mix #azat.overlay"); b=s[i:j]
k1=b.index("    var(--kb)"); k2=b.index("    radial-gradient(120%"); b=b[:k1].rstrip()+Y(0)+"\n"+b[k2:]
b=b.replace("  background:","  --ysol: "+SOL+"; --ysag: "+SAG+";\n  background:",1).replace("inset 0 0 0 4px rgba(2,18,20,.6), inset 0 0 0 5px rgba(217,176,74,.7), inset 0 1px 0 6px rgba(200,245,240,.05)","inset 0 1px 0 rgba(200,245,240,.18)")
b=b.replace("background:","background-blend-mode: normal, normal, normal, normal, normal, multiply, normal;\n  background:",1) if False else b.replace("  box-shadow:","  background-blend-mode: normal, normal, normal, normal, normal, multiply, normal;\n  box-shadow:",1)
s=s[:i]+"/* v238: bütün temalarda aynı olan çift altın şerit ve köşebentler yerine gümrük kanununun başlığı, her kenarda BİR kez: üst kanunun adı, sol giriş, sağ çıkış, alt karadan ve denizden. Turkuaz aynı. */\n"+b+s[j:]
s=s.replace("inset 0 0 0 4px rgba(2,18,20,.6), inset 0 0 0 5px rgba(217,176,74,.7);\n}\nhtml.vip-ephesus","inset 0 1px 0 rgba(200,245,240,.18);\n}\nhtml.vip-ephesus",1)
k="html.vip-ephesus.ui-mix #azat.overlay"
s=s.replace(k,"html.vip-ephesus.ui-mix #vestiarium.overlay, html.vip-ephesus.ui-mix #magaza.overlay { padding-top: 26px; padding-bottom: 24px; }\nhtml.vip-ephesus.ui-mix .overlay:not(#menu):not(#vestiarium):not(#magaza) { padding-bottom: 34px; }\nhtml.vip-ephesus.ui-mix #rehber.overlay { --ysol: none; --ysag: none; padding-top: 30px; }   /* kutular kenara kadar: yan yazı yok */\nhtml.vip-ephesus.ui-mix #rehber .rh-lang, html.vip-ephesus.ui-mix #rehber .rh-x { margin-top: 14px; }\nhtml.vip-ephesus.ui-mix #azat.overlay, html.vip-ephesus.ui-mix #album.overlay { padding-top: 30px; }\n"+k,1)
open(p,'w',encoding='utf-8').write(s)
