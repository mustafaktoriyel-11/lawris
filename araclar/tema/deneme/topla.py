from PIL import Image,ImageDraw,ImageFont
T=[('klasik','Klasik'),('constantinopolis','Constantinopolis'),('ephesus','Ephesus'),('atlantis','Atlantis'),('petra','Petra'),('segovia','Segovia'),('stonehenge','Stonehenge'),('alexandria','Alexandria'),('colosseum','Colosseum'),('babylon','Babylon'),('chichen','Chichen Itza'),('gugong','Yasak Şehir')]
import glob
F=glob.glob('/usr/share/fonts/**/LiberationSerif-Bold.ttf',recursive=True)[0];f=lambda n:ImageFont.truetype(F,n)
w,h=400,690;G=44;bas=170;C=2*w+6;S=3;H=h+86
W=S*C+(S+1)*G;K=Image.new('RGB',(W,bas+4*(H+G)),'#1d1013');d=ImageDraw.Draw(K)
d.text((W/2,bas/2+8),'LEX STACK',font=f(92),fill='#e8c25a',anchor='mm')
for i,(t,ad) in enumerate(T):
    x=G+(i%S)*(C+G);y=bas+(i//S)*(H+G);d.text((x+C/2,y+38),ad,font=f(54),fill='#f3dfa6',anchor='mm')
    for j,s in enumerate(('gun','gece')):
        m=Image.open(f'top/{t}_{s}.png').convert('RGB');k=w/m.width;m=m.resize((w,round(m.height*k)),Image.LANCZOS);o=70;K.paste(m.crop((0,o,w,o+h)),(x+j*(w+6),y+80))
    d.rectangle([x-3,y+77,x+C+2,y+80+h+2],outline='#c9a348',width=3)
K.save('lex-stack-12-tema.jpg',quality=90);print(K.size)
