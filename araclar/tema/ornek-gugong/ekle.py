import re,os
os.chdir('/home/claude/lawris')
exec(open('/home/claude/lawris/araclar/tema/ornek-gugong/d.py').read())
Y='/home/claude/lawris/araclar/tema/ornek-gugong/';EJ=open(Y+'ejder.txt').read();YL,BG=open(Y+'yildiz.txt').read().split('\n')[:2]
d('js/00-android.js',("'babylon','chichen']","'babylon','chichen','gugong']"))
d('js/denarius.js',("{ id: 'chichen', fiyat: 300, vip: true }]","{ id: 'chichen', fiyat: 300, vip: true }, { id: 'gugong', fiyat: 300, vip: true }]"))
d('js/menupisir.js',("chichen: 'chi' }","chichen: 'chi', gugong: 'gug' }"))
d('js/magaza.js',("   // v307: Kukulkan Piramidi, kuzey cephe\n","   // v307: Kukulkan Piramidi, kuzey cephe\n  gugong: { onek: 'gug', boyut: '128% auto', konum: '50% 50%' },   // v308: Yasak Şehir, Yüce Uyum Salonu\n"))
d('js/theme.js',("""{ bg: '#1B2036', grid: '#2A3150' }, { bg: '#0A1822', grid: '#142836' },
  ],
""","""{ bg: '#1B2036', grid: '#2A3150' }, { bg: '#0A1822', grid: '#142836' },
  ],
  // v308 Yasak Şehir: mürekkep taşı grisi, avlu tuğlası, kiriş boyası (koyu çini yeşili), cila kırmızısının gölgesi, gece laciverdi; beyaz porselen taşlar parlasın diye koyu
  gugong: [
    { bg: '#22262C', grid: '#343A42' }, { bg: '#1C2B33', grid: '#2A3F4A' }, { bg: '#16302F', grid: '#234644' }, { bg: '#33241A', grid: '#4C3729' },
    { bg: '#3A1A18', grid: '#552A27' }, { bg: '#2B1520', grid: '#422435' }, { bg: '#1B1D3C', grid: '#2A2D58' }, { bg: '#0D1230', grid: '#191F4A' },
  ],
"""))
d('js/pieces.js',("""golge: 'rgba(6,40,28,0.36)' },
  },
};""","""golge: 'rgba(6,40,28,0.36)' },
  },
  // v308 Yasak Şehir: mavi-beyaz porselen (qinghua): parlak beyaz sır üstüne açık kobaltla bulut kıvrımları ve dallar (`porselen`); semboller koyu kobalt.
  // Atlantis'in yeşil damarlı mermerinden ve klasik mermerden mavisi ve sır parlaklığıyla ayrılır
  gugong: {
    ramp: [[0x0E, 0x22, 0x6E], [0x8E, 0xA6, 0xD4], [0xF3, 0xF6, 0xFB]],
    edge: [0x16, 0x2C, 0x78], hi: [0xFF, 0xFF, 0xFF], tint: {},
    porselen: { mavi: '34,74,170', acik: '255,255,255' },
    ring: ['rgba(8,14,40,0.9)', '#E8C25A'],
    plain: ['#F1F4FA', '#C9D4EA'],
    oyma: { altin: false, kenarIsik: [0xFF, 0xFF, 0xFF], golge: 'rgba(16,34,96,0.30)' },
  },
};"""),
("function veins(cv, seed, s) {\n","""// v308 Yasak Şehir: porselen boyası. Seyrek "uğurlu bulut" kıvrımları (ruyi) ve aralarında ince dal–yaprak; fırça gibi kalınlığı değişen açık kobalt, üstünde yumuşak sır parıltısı
const PORSELEN = VIP && VIP.porselen;
function porselen(cv, seed, s) {
  const c = cv.getContext('2d'), R = seeded(seed * 23 + 7), w = cv.width, h = cv.height, K = PORSELEN, a = s * 0.52; c.lineCap = 'round';
  const kivrim = (x, y, r, yon, al) => {   // sarmal
    c.strokeStyle = 'rgba(' + K.mavi + ',' + al.toFixed(3) + ')'; let px = null, py = 0;
    for (let i = 0; i <= 16; i++) { const t = i / 16, q = r * (1 - t * 0.86), f = yon * t * 8.2, X = x + Math.cos(f) * q, Y = y + Math.sin(f) * q; if (px !== null) { c.lineWidth = Math.max(0.6, s * 0.034 * (1 - t * 0.55)); c.beginPath(); c.moveTo(px, py); c.lineTo(X, Y); c.stroke(); } px = X; py = Y; }
  };
  for (let j = 0, y = a * (0.2 + R() * 0.5); y < h + a * 0.3; y += a * 0.86, j++) for (let x = a * ((j % 2) * 0.5 + R() * 0.3); x < w + a * 0.3; x += a * (1.02 + R() * 0.16)) {
    const al = 0.24 + R() * 0.14, yon = R() < 0.5 ? 1 : -1, r = s * (0.085 + R() * 0.03);
    if (R() < 0.62) { kivrim(x - r * 0.95, y, r, yon, al); kivrim(x + r * 0.95, y, r * 0.86, -yon, al); c.lineWidth = Math.max(0.6, s * 0.026); c.beginPath(); c.moveTo(x - r * 1.9, y + r * 1.15); c.quadraticCurveTo(x, y + r * 1.7, x + r * 2.2, y + r * 0.95); c.stroke(); }
    else { const f = R() * 6.3, ux = Math.cos(f), uy = Math.sin(f), L = s * 0.17; c.strokeStyle = c.fillStyle = 'rgba(' + K.mavi + ',' + al.toFixed(3) + ')'; c.lineWidth = Math.max(0.5, s * 0.018); c.beginPath(); c.moveTo(x - ux * L, y - uy * L); c.quadraticCurveTo(x - uy * L * 0.4, y + ux * L * 0.4, x + ux * L, y + uy * L); c.stroke();
      for (const [t, k] of [[-0.5, 1], [0, -1], [0.5, 1]]) { const X = x + ux * L * t - uy * L * 0.3 * k, Y = y + uy * L * t + ux * L * 0.3 * k; c.beginPath(); c.ellipse(X, Y, s * 0.05, s * 0.021, f + k * 0.9, 0, 6.3); c.fill(); } }
  }
  const g = c.createLinearGradient(0, 0, w * 0.6, h); g.addColorStop(0, 'rgba(' + K.acik + ',0.26)'); g.addColorStop(0.3, 'rgba(' + K.acik + ',0)'); g.addColorStop(1, 'rgba(70,100,180,0.08)'); c.fillStyle = g; c.fillRect(0, 0, w, h);   // sır
}
function veins(cv, seed, s) {
  if (PORSELEN) return porselen(cv, seed, s);
"""))
s=open('js/i18n.js').read()
T=[("Yasak Şehir","Efsaneye göre tek boynuzlu xiezhi, davada suçluyu boynuzuyla gösterirdi.","Bu salonun çatısında her köşede tam on heykelcik nöbet tutar."),
("Forbidden City","Legend says the one-horned xiezhi pointed out the guilty party with its horn.","Ten little figures stand guard at each corner of this hall's roof."),
("Ciudad Prohibida","Según la leyenda, el xiezhi de un solo cuerno señalaba al culpable con su cuerno.","Diez figurillas montan guardia en cada esquina del tejado de este salón."),
("Cidade Proibida","Diz a lenda que o xiezhi, de um só chifre, apontava o culpado com o chifre.","Dez figurinhas montam guarda em cada canto do telhado deste salão.")]
o=s
for pat,f in((r"('tema\.chichen': 'Chichen Itza', )",lambda i:"'tema.gugong': '%s', 'mg.tema.gugong': \"%s\", "%T[i][:2]),(r"('soz\.tema\.chichen': \"[^\"]*\")",lambda i:", 'soz.tema.gugong': \"%s\""%T[i][2])):
    ps=re.split(pat,o);assert len(ps)==9,len(ps);o=ps[0]
    for i in range(4): o+=ps[1+2*i]+f(i)+ps[2+2*i]
open('js/i18n.js','w').write(o)
L=open('style.css').read().split('\n');q=[i for i,l in enumerate(L) if 'vip-chichen' in l];a,b=q[0],q[-1]
B='\n'.join(L[a:b+1]).replace('vip-chichen','vip-gugong').replace('menu-chi','menu-gug').replace('v307 Chichen Itza: klasik pencere yapısı; koyu yeşim ve orman yeşili, altın vurgu','v308 Yasak Şehir: klasik pencere yapısı; saray cilasının parlak kırmızısı, altın vurgu (klasiğin koyu bordosundan sıcak ve canlı)')
M={'#05140d':'#1c0503','#061910':'#280705','#081f15':'#320a07','#092418':'#3c0c08','#0a281b':'#420e09','#123827':'#5c160e','#174934':'#7c1f13','#184c36':'#842215','#1c573d':'#932817','#206045':'#a52c1a','#296b4c':'#b53522','#2a7050':'#bb3823','#308058':'#c84029','#3b9068':'#d64a30','210,245,222':'255,226,206','218,248,228':'255,230,212','3,14,9':'22,5,3','4,20,13':'30,7,4'}
for x,y in M.items():
    assert x in B,x;B=B.replace(x,y)
L[b+1:b+1]=B.split('\n');open('style.css','w').write('\n'.join(L))
d('js/music.js',("""tunkul: true, yanki: 0.36,
  },
""","""tunkul: true, yanki: 0.36,
  },
  // v308 Yasak Şehir: Çin'in beş sesli dizisi, Re–Mi–Sol–La–Do (shang kipi; üçlü yok, açık ve havadar). Stonehenge'in Fa'lı minör, Chichen'in Fa#'lı majör pentatoniğinden ayrı. Akorlar D5 / C / G5 / Am.
  // Menüde flüt ve klasik davul yok: ezgi harpte, altında guzheng: ölçü başında pes tel, dört ölçüde bir hızlı tel süpürmesi; sekiz ölçüde bir kısık gong.
  // Sürekli fon sesi yok. Oyunda yalnız dizi/akor değişir (v164 kuralı).
  gugong: {
    dizi: [2, 4, 7, 9, 0], pc: { 3: 4, 5: 4, 6: 7, 8: 9, 10: 9, 11: 12, 1: 2 }, ch: { Dm: 'D5', D: 'D5', G: 'G5', A: 'Am', Eb: 'C', Bb: 'C' },
    sira: [0, 1, 2, 3], tempo: 0.92, ison: 0, menuDavul: false, menuFlut: false, guzheng: true, yanki: 0.46,
  },
"""),("      if (MZ.tunkul) {","""      if (MZ.guzheng) {   // v308: 1½'de kök, 2½'de beşli, 4'te oktav; her 4. ölçünün sonunda aşağıdan yukarı tel süpürmesi; 8 ölçüde bir gong
        const r = wrapTo(c.r + key, 45); if (s === 2) vLyre(t, r, 0.4, 1.8, true); if (s === 6) vLyre(t, r + 7, 0.28, 1.3, true); if (s === 12 && mb % 4 !== 3) vLyre(t, r + 12, 0.26, 1.2, true);
        if (mb % 4 === 3 && s === 12) [62, 64, 67, 69, 72, 74, 76, 79].forEach((n, i) => vLyre(t + i * 0.062, n + key, 0.16 + i * 0.022, 1.1, true));
        if (mb % 8 === 1 && s === 0) gong(t, 0.3);
      }
      if (MZ.tunkul) {"""),
("// v307 tunkul:","""// v308 gong: kısık, uyumsuz üst sesli, yavaş sönen tunç (tek vuruş; sürekli ses değil)
function gong(t, v) {
  if (SESSIZ.has('davul') || live > MAX_OSC - 6) return;
  for (const [f, a, sn] of [[98, 0.2, 3.4], [146, 0.12, 2.6], [203, 0.08, 2.0], [287, 0.05, 1.3], [421, 0.025, 0.8]]) {
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a * v, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + sn);
    const o = osc('sine', f, t, t + sn + 0.05, g); g.connect(dfade); freeAfter(o, [g]);
  }
}
// v307 tunkul:"""))
d('js/menusu.js',("kiyi: 1500, fs: 'palm' } };","kiyi: 1500, fs: 'palm' },\n  gugong: { maske: 'img/menu-gug-fener.png', y0: 1330, y1: 1430, ufuk: 1330, kiyi: 1430, fs: 'fener' } };   // v308: kırmızı fenerler\n "),
("let cv = null, gl = null, U","""// v308 Yasak Şehir fenerleri: asıldığı yerden sarkaç gibi sallanır (R: aşağı doğru artan ağırlık, B: fenerin evresi); esinti soldan sağa geçer
const FSF = `precision highp float;varying vec2 v;uniform sampler2D g,m;uniform vec4 k;uniform vec4 s;uniform float t,f,gc;
void main(){
  vec2 q=vec2(k.x+v.x*k.z,k.y+v.y*k.w);vec3 a=texture2D(m,vec2(q.x/1438.,(q.y-s.x)/(s.y-s.x))).rgb;if(a.g<.01){gl_FragColor=vec4(0.);return;}
  float p=a.b*6.283,e=.55+.45*sin(t*.37-q.x*.003);
  vec2 z=vec2((sin(t*1.35+p)*8.5+sin(t*2.2+p*2.)*1.8)*e,0.)*a.r;
  gl_FragColor=vec4(texture2D(g,clamp(v+z/k.zw,0.,1.)).rgb*a.g,a.g);}`;
let cv = null, gl = null, U"""),("S.fs === 'palm' ? FSP","S.fs === 'fener' ? FSF : S.fs === 'palm' ? FSP"))
d('js/menucanli.js',("bez: true, yilan: true } };","bez: true, yilan: true }, gugong: { kus: 'turna', bez: true, tutsu: true } };"),
("let bezS = 0;","let bezS = 0;\nconst TURNA = (GUNDUZ[VIPM] || {}).kus === 'turna', TUTSU = !!(GUNDUZ[VIPM] || {}).tutsu;   // v308 Yasak Şehir: turnalar, tütsü dumanı, yıldızlardan ejderha"),
("yilan(dt, gd); orman(dt);","yilan(dt, gd); orman(dt); tutsu(gd); ejder(dt);"),
("// ---- v307 Chichen Itza: ekinoks yılanı","""// ---- v308 Yasak Şehir: iki tunç kaptan ince tütsü dumanı (gece daha soluk)
const dumG = TUTSU ? radial(64, [[0, 'rgba(255,255,255,0.9)'], [0.45, 'rgba(250,250,255,0.4)'], [1, 'rgba(245,245,255,0)']]) : null;
const dumK = TUTSU ? radial(64, [[0, 'rgba(112,116,136,0.8)'], [0.45, 'rgba(120,124,146,0.34)'], [1, 'rgba(120,124,146,0)']]) : null;
function tutsu(gd) {
  if (!TUTSU) return;
  const n = AZ ? 7 : 11, al = 0.26 * gd + 0.12 * geceA;
  for (const [u, f] of [[0.2878, 0], [0.7129, 0.5]]) for (let i = 0; i < n; i++) {
    const p = (T * 0.085 + i / n + f) %% 1, a = Math.min(1, p * 7) * (1 - p) * (1 - p) * al; if (a < 0.008) continue;
    const r = iw * (0.0055 + 0.026 * p), x = PX(u) + iw * (Math.sin(T * 0.5 + p * 5.2 + f * 9) * 0.012 * p + 0.03 * p * p), y = PY(0.6125 - 0.115 * p);
    c.globalAlpha = a; c.drawImage(y < PY(0.566) ? dumG : dumK, x - r, y - r * 1.5, 2 * r, 3 * r);
  }
  c.globalAlpha = 1;
}
// ---- v308 yıldızlardan ejderha (gece; Gök Ejderi, Çin göğünün doğu takımyıldızı). Çizgiler kullanıcının çizdirdiği ejderhadan noktaya çevrildi (EJC: 1288x552 alanda çizgi dizileri, iki harf = bir sayı).
// Yıldızlar kuyruktan başa tek tek yanar, gövde arkalarından belirir, hafifçe dalgalanıp kalır, sonra kuyruktan başa söner; bir süre boş gökyüzü, sonra yeniden
const EJY = %s, EJB = %s;
const EJC = '%s';
let ejT = -2.5, ejS = null, ejW = 0;
const ejN = TUTSU ? EJY.map(() => [rnd(0, TAU), rnd(1.6, 3.2)]) : null, ejG = TUTSU ? radial(64, [[0, 'rgba(255,255,255,1)'], [0.1, 'rgba(255,250,232,0.95)'], [0.24, 'rgba(255,226,160,0.4)'], [1, 'rgba(190,200,255,0)']]) : null;
function ejHazir(w) {   // gövde bir kez çizilir
  const D = Math.max(DPR, 1.5), k = w / 1288, o = document.createElement('canvas'); o.width = Math.ceil(w * D); o.height = Math.ceil(w * D * 552 / 1288);
  const x = o.getContext('2d'); x.scale(D * k, D * k); x.lineCap = x.lineJoin = 'round';
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', z = {}; for (let i = 0; i < 64; i++) z[A[i]] = i;
  const yol = new Path2D(); for (const q of EJC.split('.')) for (let i = 0; i < q.length; i += 4) { const X = z[q[i]] * 64 + z[q[i + 1]], Y = z[q[i + 2]] * 64 + z[q[i + 3]]; i ? yol.lineTo(X, Y) : yol.moveTo(X, Y); }
  x.strokeStyle = 'rgba(120,160,255,0.16)'; x.lineWidth = 4.2 / k; x.stroke(yol); x.strokeStyle = 'rgba(214,226,255,0.8)'; x.lineWidth = 0.85 / k; x.stroke(yol);
  x.strokeStyle = 'rgba(255,224,150,0.6)'; x.lineWidth = 0.8 / k; x.beginPath(); for (const [a, b] of EJB) { x.moveTo(EJY[a][0], EJY[a][1]); x.lineTo(EJY[b][0], EJY[b][1]); } x.stroke();
  ejS = o; ejW = w;
}
function ejder(dt) {
  if (!TUTSU) return;
  if (geceA < 0.5) { ejT = -2.5; if (ejS) { ejS = null; } return; }
  ejT += dt; const GIR = 5.5, KAL = 9, CIK = 4.5, SUR = GIR + KAL + CIK; if (ejT > SUR) { ejT = -rnd(13, 20); return; } if (ejT < 0) return;
  const w = Math.min(W * 0.94, iw * 0.8), h = w * 552 / 1288; if (!ejS || ejW !== w) ejHazir(w);
  const e = (q) => { q = q < 0 ? 0 : q > 1 ? 1 : q; return q * q * (3 - 2 * q); }, X0 = W / 2 - w / 2 + (ejT / SUR - 0.5) * w * 0.02, Y0 = PY(0.2835) - h / 2;
  const gor = (u, g) => e((ejT - g - u * (GIR - 2)) / 1.3) * (1 - e((ejT - GIR - KAL - u * (CIK - 1.6) + g * 0.6) / 1.5));   // u: kuyruk 0, baş 1
  const dal = (u) => azHareket ? 0 : (Math.sin(u * 7.2 - T * 1.05) * 0.011 + Math.sin(u * 3.1 - T * 0.6) * 0.006) * w * (1 - u * 0.45);
  const n = AZ ? 24 : 44, sw = ejS.width, sh = ejS.height; c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const a = Math.round(i * sw / n), b = Math.round((i + 1) * sw / n), u = (i + 0.5) / n, al = gor(u, 0.7) * geceA * (0.66 + 0.08 * Math.sin(T * 1.2 - u * 5)); if (al < 0.01) continue;
    c.globalAlpha = al; c.drawImage(ejS, a, 0, b - a, sh, X0 + a / sw * w, Y0 + dal(u), (b - a) / sw * w, h);
  }
  for (let i = 0; i < EJY.length; i++) {
    const u = EJY[i][0] / 1288, g = gor(u, 0); if (g < 0.01) continue;
    const bas = i === 16 || i === 18 || i === 19, t = ejT - u * (GIR - 2), par = Math.max(0, 1 - Math.abs(t - 0.9) / 0.7), tw = azHareket ? 1 : 0.78 + 0.22 * Math.sin(T * ejN[i][1] + ejN[i][0]);
    const R = iw * (bas ? 0.0205 : 0.0155) * (0.8 + 0.2 * tw + 0.55 * par), x = X0 + u * w, y = Y0 + EJY[i][1] / 552 * h + dal(u); c.globalAlpha = Math.min(1, g * geceA * tw); c.drawImage(ejG, x - R, y - R, 2 * R, 2 * R);
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
// ---- v307 Chichen Itza: ekinoks yılanı"""%(YL,BG,EJ)),
("  if (ARA) {   // v307:","""  if (TURNA) {   // v308: 3 turna, kama dizilişi; ağır, derin kanat çırpışı
    const k = n || 3;
    flock = { turna: true, dir: Math.random() < 0.5 ? 1 : -1, t: 0, sure: rnd(17, 20), y0: rnd(0.235, 0.265), am: rnd(0.01, 0.02), sz: rnd(0.98, 1.08),
      b: Array.from({ length: k }, (_, i) => ({ ox: -Math.ceil(i / 2) * rnd(0.12, 0.145), oy: i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) * rnd(0.013, 0.018) : 0, s: rnd(0.93, 1.04), fph: -i * 0.8, ff: rnd(3.1, 3.5), gph: rnd(0, TAU) })) };
    return;
  }
  if (ARA) {   // v307:"""),
("// v307 kızıl ara (yandan)","""// v308 kızıl tepeli turna (yandan): ak gövde ve kanat, kara uç telekler, kara boyun, kızıl tepe, geride uzanan uzun kara bacaklar
function turna(x, y, s, flap, yon, egim) {
  c.save(); c.translate(x, y); c.scale(yon, 1); c.rotate(egim); c.lineCap = c.lineJoin = 'round'; const A = '#FBFAF6', K = '#23222A', H = 'rgba(52,58,84,0.6)', lw = Math.max(0.45, s * 0.16);
  const kanat = (ofs, arka) => {
    const h = 10.5 * s * flap, kx = 1.2 * s + ofs, tx = -1.6 * s + ofs;
    c.fillStyle = K; c.beginPath(); c.moveTo(kx - 1.4 * s, -0.2 * s); c.quadraticCurveTo(kx - 4.4 * s, -0.1 * s - h * 0.18, kx - 4 * s, -h * 0.3); c.quadraticCurveTo(tx - 2.6 * s, -h * 0.7, tx - 1.1 * s, -h * 1.02); c.lineTo(tx + 0.8 * s, -h * 0.8); c.closePath(); c.fill();
    c.fillStyle = arka ? '#DDDFE8' : A; c.strokeStyle = H; c.lineWidth = lw; c.beginPath(); c.moveTo(kx + 1.8 * s, -0.5 * s); c.quadraticCurveTo(kx + 2 * s, -h * 0.55, tx + 0.2 * s, -h); c.quadraticCurveTo(kx - 2.6 * s, -h * 0.55, kx - 2.9 * s, -h * 0.2); c.quadraticCurveTo(kx - 2.6 * s, -0.2 * s, kx - 1.6 * s, 0); c.closePath(); c.fill(); c.stroke();
  };
  c.strokeStyle = K; c.lineWidth = Math.max(0.6, s * 0.42); c.beginPath(); c.moveTo(-3.6 * s, 0.35 * s); c.lineTo(-10.6 * s, 0.75 * s); c.moveTo(-3.6 * s, 0.6 * s); c.lineTo(-10 * s, 1.25 * s); c.stroke();
  kanat(0.9 * s, true);
  c.fillStyle = A; c.strokeStyle = H; c.lineWidth = lw; c.beginPath(); c.ellipse(0, 0, 4.3 * s, 1.45 * s, -0.04, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = A; c.lineWidth = Math.max(0.9, s * 1.05); c.beginPath(); c.moveTo(3.4 * s, -0.4 * s); c.quadraticCurveTo(6 * s, -0.3 * s, 9.2 * s, -1.2 * s); c.stroke();
  c.strokeStyle = K; c.lineWidth = Math.max(0.7, s * 0.8); c.beginPath(); c.moveTo(5.2 * s, -0.35 * s); c.quadraticCurveTo(7 * s, -0.4 * s, 9 * s, -1.05 * s); c.stroke();
  c.fillStyle = A; c.beginPath(); c.arc(9.4 * s, -1.3 * s, 0.85 * s, 0, TAU); c.fill(); c.fillStyle = '#D3202A'; c.beginPath(); c.ellipse(9.6 * s, -1.95 * s, 0.75 * s, 0.4 * s, 0.1, 0, TAU); c.fill();
  c.strokeStyle = '#8C8466'; c.lineWidth = Math.max(0.5, s * 0.4); c.beginPath(); c.moveTo(10.2 * s, -1.25 * s); c.lineTo(13 * s, -0.95 * s); c.stroke();
  kanat(0, false); c.restore();
}
// v307 kızıl ara (yandan)"""),
("    if (f.ara) {\n","""    if (f.turna) {
      for (const b of f.b) {
        const q = p * 1.5 - 0.1 + b.ox, pp = f.dir > 0 ? q : 1 - q; if (pp < -0.12 || pp > 1.12) continue;
        const suz = Math.sin(T * 0.45 + b.gph) > 0.55, fl = suz ? 0.3 : Math.sin(T * b.ff + b.fph) * 0.72 + 0.2; b.fl = b.fl === undefined ? fl : b.fl + (fl - b.fl) * Math.min(1, dt * 9);
        c.globalAlpha = gd; turna(PX(pp), PY(f.y0 + b.oy - Math.sin(q * Math.PI) * f.am), f.sz * b.s * (iw / 330), b.fl, f.dir, -Math.cos(q * Math.PI) * 0.05);
      }
      c.globalAlpha = 1; return;
    }
    if (f.ara) {
"""))
s=open('js/menucanli.js').read();i=s.index("  chichen: { ay: null");j=s.index('\n',i)
f=lambda x:round(x*.9922)
mum=','.join(['[%d,1372,38]'%f(x) for x in(246,348,463,580,869,985,1099,1202)]+['[719,1432,56]','[%d,1428,34]'%f(590),'[%d,1428,34]'%f(863)])
s=s[:j+1]+"  // v308 Yasak Şehir: ay görünmez; sekiz kırmızı fener ve üç açık kapının ışığı (görselde boyalı), kod titretir; ateş böceği yok, gökte yıldızlardan ejderha (ejder)\n  gugong: { ay: null, mangal: null, deniz: null, atesBocegi: false, kapi: false, zerre: false, mum: [%s] },\n"%mum+s[j+1:];open('js/menucanli.js','w').write(s)
