from PIL import Image,ImageDraw,ImageFont
import glob
f=lambda n:ImageFont.truetype(glob.glob('/usr/share/fonts/**/LiberationSerif-Bold.ttf',recursive=True)[0],n)
AD=['Forum','Bazilika','Rostra','Tabularium','Senato','Vesta','Palatin','Pantheon','Concilium']
w,h=330,594;a=8;G=56;C=3*w+2*a;B=170;H=h+82
K=Image.new('RGB',(3*C+4*G,B+3*(H+G)),'#160C10');d=ImageDraw.Draw(K)
d.text((K.width/2,B/2+10),'LEX STACK: 9 mekân, 27 aşama',font=f(84),fill='#F2CF74',anchor='mm')
for m in range(9):
  x=G+(m%3)*(C+G);y=B+(m//3)*(H+G);d.text((x+C/2,y+34),f'{m+1}. {AD[m]}',font=f(56),fill='#F6EAD0',anchor='mm')
  for s in range(3): K.paste(Image.open(f'g/{m}{s}.png').convert('RGB').crop((8,140,814,1590)).resize((w,h),Image.LANCZOS),(x+s*(w+a),y+78))
K.save('lex-stack-27-asama.jpg',quality=90);print(K.size)
