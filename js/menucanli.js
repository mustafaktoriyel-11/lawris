// Lex Stack - ana menü "canlı tablo": resmin üstünde (arayüzün altında) çok hafif altın toz zerreleri,
// ara sıra uzaktan geçen kuş sürüsü ve ufuk ışığının çok yavaş nefes alışı. Tek hafif tuval, ~30 fps;
// menü gizliyken / sayfa arka plandayken döngü tamamen durur.
const menu = document.getElementById('menu');
const bg = menu && (menu.querySelector('.mm-bg') || menu);
const cv = document.createElement('canvas');
cv.className = 'deco mm-canli'; cv.setAttribute('aria-hidden', 'true');
// v86: büyük, yavaş nefes alan güneş ışıkları ayrı, yarım çözünürlüklü tuvalde; yalnız parlaklık fark edilir
// ölçüde değişince yeniden çizilir (saniyede ~2). Ana tuval her karede bu iki büyük ışığı çizmiyor (tablette GPU doluluğu).
const cvI = document.createElement('canvas');
cvI.className = 'deco mm-canli mm-isik'; cvI.setAttribute('aria-hidden', 'true');
bg.appendChild(cvI);
bg.appendChild(cv);
const c = cv.getContext('2d'), ci = cvI.getContext('2d');
let DPRI = 0.5, iA = -1, iB = -1, iG = null;
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
const AZ = !!window.__lsAzBellek;   // v110: düşük bellekli cihaz (00-android.js)
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;

let W = 0, H = 0, DPR = 1, ix = 0, iw = 0, motes = [], flock = null, nextBird = 0, raf = 0, last = 0, acc = 0, T = 0, hazir = false;
let glowA = null, glowB = null, dotS = null, glowC = null, glowD = null, flakeS = [], flakes = [], kisMi = false;
let yilMi = false, fw = [], fwNext = 2, goldS = null;
let saat = 'aksam', geceA = 0, geceH = 0, stars = [], moonS = null, starS = null, doorS = null, fireG = null, smokeS = null, bra = null;

// Sprite'lar bir kez üretilir (karede gradyan oluşturulmaz)
function radial(size, stops) {
  const e = document.createElement('canvas'); e.width = e.height = size;
  const x = e.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) g.addColorStop(o, col);
  x.fillStyle = g; x.fillRect(0, 0, size, size); return e;
}
glowA = radial(128, [[0, 'rgba(255,196,110,0.55)'], [0.4, 'rgba(255,170,90,0.22)'], [1, 'rgba(255,150,80,0)']]);
glowB = radial(128, [[0, 'rgba(255,214,150,0.45)'], [0.5, 'rgba(255,190,120,0.14)'], [1, 'rgba(255,180,110,0)']]);
dotS = radial(32, [[0, 'rgba(255,236,176,1)'], [0.3, 'rgba(255,214,130,0.55)'], [1, 'rgba(255,200,110,0)']]);

// Kış: soğuk, çok soluk ufuk ışığı + 3 boy kar tanesi sprite'ı (büyüğü hafif bulanık)
glowC = radial(128, [[0, 'rgba(190,215,255,0.5)'], [0.45, 'rgba(160,195,245,0.18)'], [1, 'rgba(150,185,240,0)']]);
glowD = radial(128, [[0, 'rgba(225,238,255,0.45)'], [0.5, 'rgba(200,225,255,0.13)'], [1, 'rgba(190,215,255,0)']]);
flakeS = [
  radial(24, [[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(250,252,255,0.85)'], [1, 'rgba(245,250,255,0)']]),
  radial(32, [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(250,252,255,0.75)'], [1, 'rgba(245,250,255,0)']]),
  radial(64, [[0, 'rgba(255,255,255,0.95)'], [0.3, 'rgba(250,252,255,0.6)'], [0.7, 'rgba(245,250,255,0.18)'], [1, 'rgba(245,250,255,0)']]),
];
// Gece: ay (yumuşak hale + disk), yıldız ve kapı ışığı sprite'ları
moonS = (() => { const e = document.createElement('canvas'); e.width = e.height = 256; const x = e.getContext('2d');
  let g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [o, col] of [[0, 'rgba(215,230,255,0.55)'], [0.18, 'rgba(190,212,255,0.32)'], [0.45, 'rgba(160,190,255,0.1)'], [1, 'rgba(150,180,255,0)']]) g.addColorStop(o, col);
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  g = x.createRadialGradient(122, 122, 0, 128, 128, 22); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#dbe6fb');
  x.fillStyle = g; x.beginPath(); x.arc(128, 128, 20, 0, TAU); x.fill();
  x.fillStyle = 'rgba(160,180,220,0.22)'; for (const [dx, dy, r] of [[-6, -4, 5], [5, 6, 4], [4, -8, 3]]) { x.beginPath(); x.arc(128 + dx, 128 + dy, r, 0, TAU); x.fill(); }
  return e; })();
starS = radial(32, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(225,235,255,0.7)'], [1, 'rgba(200,220,255,0)']]);
// Ateş: sıcak ışık halesi + duman sprite'ı (alevler her karede bezier ile çizilir)
fireG = radial(128, [[0, 'rgba(255,196,110,0.75)'], [0.25, 'rgba(255,150,70,0.34)'], [0.6, 'rgba(255,120,50,0.09)'], [1, 'rgba(255,110,40,0)']]);
smokeS = radial(64, [[0, 'rgba(34,26,30,0.55)'], [0.5, 'rgba(34,26,30,0.22)'], [1, 'rgba(34,26,30,0)']]);
doorS = radial(128, [[0, 'rgba(255,190,100,0.5)'], [0.4, 'rgba(255,160,80,0.16)'], [1, 'rgba(255,150,70,0)']]);
// v167 su altı: mavi kandil halesi, denizanası/plankton ışığı (camgöbeği)
const fireM = radial(128, [[0, 'rgba(150,215,255,0.75)'], [0.25, 'rgba(90,170,255,0.34)'], [0.6, 'rgba(60,140,255,0.09)'], [1, 'rgba(50,130,255,0)']]);
const jelG = radial(64, [[0, 'rgba(140,250,255,0.8)'], [0.35, 'rgba(90,220,255,0.3)'], [1, 'rgba(60,190,255,0)']]);
const plaS = radial(32, [[0, 'rgba(200,255,255,1)'], [0.3, 'rgba(110,235,255,0.55)'], [1, 'rgba(80,210,255,0)']]);
// Yılbaşı 2027 teması (v71): karın bir kısmı altın ışıltı + akşam/gece havai fişekleri
goldS = radial(32, [[0, 'rgba(255,240,190,1)'], [0.35, 'rgba(255,205,100,0.7)'], [1, 'rgba(255,180,60,0)']]);
const FW_RENK = [[255, 214, 120], [255, 236, 190], [235, 90, 80], [255, 170, 90], [190, 225, 255]];
function fisekAt() {
  const lo = Math.max(0.06, -ix / iw + 0.06), hi = Math.min(0.94, (W - ix) / iw - 0.06);
  let u = rnd(lo, hi), v = rnd(0.05, 0.2);
  for (let i = 0; i < 6 && Math.hypot((u - AY.u) * iw, (v - AY.v) * H) < AY.r * iw * 2.6; i++) { u = rnd(lo, hi); v = rnd(0.05, 0.2); }   // aydan uzak
  const [r, g, b] = FW_RENK[(Math.random() * FW_RENK.length) | 0], n = 30 + ((Math.random() * 14) | 0);
  const hiz = rnd(0.09, 0.13) * iw;
  fw.push({ u, v, y0: v + rnd(0.16, 0.22), t: 0, cik: rnd(0.7, 1), col: r + ',' + g + ',' + b, halka: Math.random() < 0.35,
    p: Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + rnd(-0.08, 0.08); const sp = hiz * (Math.random() < 0.35 ? rnd(0.55, 0.8) : rnd(0.9, 1.05)); return { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp }; }) });
}
function fisekler(dt, guc) {
  if (guc > 0.05 && !azHareket) { fwNext -= dt; if (fwNext <= 0) { fisekAt(); if (Math.random() < 0.3) fisekAt(); fwNext = rnd(1.4, 3.2); } }
  const q = Math.max(0.8, Math.min(1.5, iw / 460));
  for (let i = fw.length - 1; i >= 0; i--) {
    const f = fw[i]; f.t += dt;
    const X = PX(f.u);
    if (f.t < f.cik) {   // yükselen fişek: ince iz
      const k = f.t / f.cik, e = 1 - (1 - k) * (1 - k), Y = PY(f.y0 + (f.v - f.y0) * e);
      c.globalAlpha = guc * 0.85; c.drawImage(goldS, X - 3 * q, Y - 3 * q, 6 * q, 6 * q);
      c.globalAlpha = guc * 0.35; c.fillStyle = 'rgba(255,220,150,1)'; c.fillRect(X - 0.6 * q, Y, 1.2 * q, 16 * q * (1 - k));
      continue;
    }
    const t = f.t - f.cik, life = 1.9;
    if (t > life) { fw.splice(i, 1); continue; }
    const a = Math.max(0, 1 - t / life), dr = 1 - Math.exp(-t * 2.6), grav = t * t * 0.018 * H;
    const Y0 = PY(f.v);
    if (t < 0.18) { c.globalAlpha = guc * (1 - t / 0.18) * 0.5; const R = iw * 0.12; c.drawImage(goldS, X - R, Y0 - R, 2 * R, 2 * R); }   // patlama parlaması
    c.fillStyle = 'rgba(' + f.col + ',1)';
    for (const p of f.p) {
      const x = X + p.vx * dr, y = Y0 + p.vy * dr + grav;
      const tw = t > 1 ? (Math.sin(t * 30 + p.vx) > 0 ? 1 : 0.35) : 1;
      c.globalAlpha = guc * a * tw; const R = (f.halka ? 1.8 : 2.3) * q;
      c.fillRect(x - R / 2, y - R / 2, R, R);
      c.globalAlpha = guc * a * tw * 0.35; c.drawImage(goldS, x - 3 * R, y - 3 * R, 6 * R, 6 * R);
    }
  }
}
const FR = [1.3, 2.0, 3.4], FV = [13, 20, 30], FA = [[0.5, 0.75], [0.6, 0.85], [0.6, 0.9]];   // yarıçap px, düşme px/sn, alfa aralığı
const yeniFlake = (y) => { const k = Math.random() < 0.5 ? 0 : Math.random() < 0.65 ? 1 : 2, q = H / 915;
  return { k, g: yilMi && Math.random() < 0.22, x: rnd(-10, W + 10), y, r: FR[k] * Math.max(0.8, Math.min(1.6, W / 412)), vy: FV[k] * q * rnd(0.8, 1.2), ph: rnd(0, TAU), sf: rnd(0.4, 0.9), sa: rnd(5, 14) * (0.6 + k * 0.4), a: rnd(...FA[k]) }; };

// Resim koordinatı (0..1) -> ekran
const PX = (u) => ix + u * iw, PY = (v) => v * H;

// Elle boyanmış gece görseli var mı? (yaz gecesi: evet; kış gecesi resmi gelince burası true olur)
const boyaliGece = () => true;   // yaz ve kış gecesi elle boyanmış görsel
// v132: VIP tema görselinin kendi ayı ve mangalları
const VIPM = (() => { try { return window.__lsVip || ''; } catch (_) { return ''; } })();
// Tema tablosu: VIP tema kodu -> gece menüsünün canlı öğeleri.
//   ay: resimdeki boyalı ay (merkez u,v; yarıçap = resim genişliği oranı; yıldızlar ondan kaçar)
//   mangal: MANGAL içindeki alev yeri anahtarı; deniz: dalga ışıltısı çokgeni (1080x1935 çerçeve, piksel) ya da null
const GECE = {
  // v234 Constantinopolis (karakter dosyası): ay, meşale, Samanyolu yok. Işık içeriden: Ayasofya'nın kandilli pencereleri (görselde boyalı); kod kubbe halkası, büyük kemer ve
  // cephe pencerelerinin üstünde, bir de ıslak mermerdeki iki yansımada ışığı titretir. Kıvılcım yok (pencere ışığı, alev değil)
  // v261: yeni Ayasofya (minaresiz, karşıdan); mum = yanan pencerelerin yerleri (60 pencere, 1438x2576)
  constantinopolis: { ay: null, mangal: null, deniz: null, zerre: false, mum: [[682,960,24],[722,960,24],[761,961,22],[640,963,23],[802,964,21],[599,966,21],[843,971,13],[730,1139,40],[677,1147,29],[766,1147,30],[632,1157,21],[812,1158,21],[747,1186,22],[853,1221,24],[589,1222,22],[633,1222,21],[678,1223,30],[1143,1308,30],[319,1309,36],[272,1312,26],[365,1316,28],[611,1316,30],[850,1316,26],[1096,1316,27],[645,1320,24],[814,1320,23],[575,1321,21],[886,1322,23],[316,1361,20],[813,1365,23],[574,1374,31],[611,1374,31],[646,1374,31],[849,1374,31],[887,1374,31],[1094,1379,27],[1144,1381,32],[93,1388,12],[113,1388,13],[176,1388,12],[155,1391,9],[816,1393,15],[159,1441,19],[1095,1462,15],[1142,1462,17],[833,1463,32],[577,1466,10],[884,1466,14],[623,1475,40],[863,1475,33],[94,1476,28],[114,1477,29],[733,1477,30],[76,1478,25],[433,1483,34],[253,1484,32],[342,1486,33],[575,1491,14],[830,1491,37],[884,1491,15]] },
  // v247 Efes (Celsus, yaz gecesi): ay görünmez; yalnız ay ışığı, mermer soğuk beyaz, gölgeler mavi (görselde, sabit). Kandil yok (Liman Caddesi'nin kandilleri Celsus'ta değildi); canlı alev yok
  ephesus: { ay: null, mangal: null, deniz: null, atesBocegi: false },
  // v167 Atlantis: su altı; ay/yıldız yok. Kabuk kapısının iki yanında mavi alevli kandil; boyalı denizanaları (1438x2576 merkez) nabız gibi parlar
  // v257 Atlantis: Platon'un Poseidon Tapınağı; gece ışığı kapıdan taşan orikalkum kanun sütunu (görselde). Boyalı denizanası ve mavi kandil yok; kodla 3 canlı denizanası yükselir
  atlantis: { ay: null, mangal: null, deniz: null },
  // v256 Petra: Manastır (Ad-Deir) gecesi, ay görünmez; kese mumları kapıya giden iki sırada ve kürsünün çevresinde (ışıkları görselde, menu-ptr-gece.webp).
  // Kod her kesenin üstünde ucuz bir ışık lekesini titretir. mum: [merkez x, ışık merkezi y, kese genişliği] (1438x2576 kaynak)
  petra: { ay: null, mangal: null, deniz: null, mum: [[670,1705,14],[651,1714,14],[792,1716,14],[637,1726,14],[804,1726,14],[355,1738,14],[816,1738,14],[621,1741,18],[261,1742,18],[513,1743,18],[932,1745,18],[829,1750,18],[988,1757,18],[603,1759,18],[434,1761,18],[1108,1762,18],[223,1766,18],[848,1767,18],[1193,1771,18],[580,1776,18],[303,1777,18],[65,1782,23],[870,1783,23],[1052,1793,23],[551,1794,23],[1382,1794,23],[896,1800,23],[358,1801,23],[518,1811,23],[926,1815,23],[1173,1821,28],[249,1824,28],[478,1832,28],[964,1833,28],[428,1846,28],[1012,1846,28],[54,1858,28],[1385,1867,33],[40,1960,42],[1392,1983,47],[1297,2105,62],[1113,2132,62],[1368,2134,62],[229,2136,62],[63,2141,66],[1202,2163,66],[333,2175,66],[1326,2226,76],[132,2243,76],[1243,2286,81],[241,2325,86],[367,2376,90],[1132,2379,90]] },
  // v248 Segovia (Roma dönemi, kış gecesi): ay görünmez; soğuk ay ışığı ve kırağı (görselde, sabit); canlı alev yok
  // v249: klasik tapınağın kapı ışığı (ortadaki sıcak parıltı) yok: kemerin ortasında anlamsızdı
  segovia: { ay: null, mangal: null, deniz: null, atesBocegi: false, kapi: false },
  // v263 Stonehenge (kış gecesi): ay görünmez; soğuk ay ışığı ve kırağı (görselde, sabit); canlı alev ve kapı ışığı yok
  stonehenge: { ay: null, mangal: null, deniz: null, atesBocegi: false, kapi: false },
  // v301 Alexandria: ay görünmez; tek ışık Pharos'un tepesindeki ateş (hale ve denizdeki yansıma görselde; alev, titreme, duman ve su pırıltısı kodla: fener())
  alexandria: { ay: null, mangal: null, deniz: null, atesBocegi: false, kapi: false },
  // v305 Colosseum: ay ve alev görünmez; ışık kemerlerin içinden (görselde boyalı). Kod her kemerin ışığını ayrı ayrı titretir (mum, 1438x2576); heykellerin arkasındaki kemerler listede yok
  colosseum: { ay: null, mangal: null, deniz: null, atesBocegi: false, kapi: false, zerre: false, mum: [[128,1214,44],[225,1214,44],[331,1214,44],[453,1214,44],[583,1214,44],[717,1214,44],[853,1214,44],[983,1214,44],[1102,1214,44],[1212,1214,44],[1306,1214,44],[128,1429,44],[225,1429,44],[331,1429,44],[453,1429,44],[583,1429,44],[717,1429,44],[853,1429,44],[983,1429,44],[1102,1429,44],[1212,1429,44],[1306,1429,44],[331,1652,52],[453,1652,52],[583,1652,52],[853,1652,52],[983,1652,52],[1099,1652,52]] },
  // v306 Babylon: ay görünmez; ışık kapının iki yanındaki ateş kâselerinden (mangal bbl)
  babylon: { ay: null, mangal: 'bbl', deniz: null, atesBocegi: false, kapi: false },
  // v307 Chichen Itza: ay görünmez; tek sıcak ışık tepedeki tapınağın üç kapısından (görselde boyalı), kod titretir; ateş böcekleri kendi işlevinde (orman)
  chichen: { ay: null, mangal: null, deniz: null, atesBocegi: false, kapi: false, zerre: false, mum: [[671,993,34],[719,993,52],[766,993,34]] },
  // v308 Yasak Şehir: ay görünmez; sekiz kırmızı fener ve üç açık kapının ışığı (görselde boyalı), kod titretir; ateş böceği yok, gökte yıldızlardan ejderha (ejder)
  gugong: { ay: null, mangal: null, deniz: null, atesBocegi: false, kapi: false, zerre: false, mum: [[244,1372,38],[345,1372,38],[459,1372,38],[575,1372,38],[862,1372,38],[977,1372,38],[1090,1372,38],[1193,1372,38],[719,1432,56],[585,1428,34],[856,1428,34]] },
};
const VG = GECE[VIPM] || null;
// v166 tema tablosu (gündüz): klasik kuş sürüsü yerine temaya özgü kuş. Efes: leylek (Selçuk'un simgesi; Efes'in sütun ve kemerlerinde yuva yaparlar)
// v167 Atlantis: sualti = yıldız/yıldız kayması yok, ateş böcekleri plankton (camgöbeği), kabarcıklar; kuş yerine balık sürüsü, gece canlı denizanaları
// v250 Segovia: ebabil (vencejo; su kemerinin kovuklarında yuva yapar, şehrin simgesi). Hızlı, orak kanatlı, dağınık sürü; 30 sn'de bir; biri ara sıra kemere doğru dalar
//   kusY: (isteğe bağlı) klasik kuş sürüsünün dikey aralığı, resim oranı
const GUNDUZ = { constantinopolis: { kus: 'marti', yaprak: true }, ephesus: { kus: 'leylek' }, atlantis: { kus: 'balik', sualti: true }, segovia: { kus: 'ebabil' }, petra: { deve: true }, stonehenge: { kus: 'cavka' }, alexandria: { kus: 'aynak', fener: true }, colosseum: { kus: 'kerkenez', bez: true }, babylon: { kus: 'guvercin', bez: true }, chichen: { kus: 'ara', bez: true, yilan: true }, gugong: { kus: 'turna', bez: true, tutsu: true } };
const KUSY = (GUNDUZ[VIPM] || {}).kusY || null;
const LEYLEK = (GUNDUZ[VIPM] || {}).kus === 'leylek';
const AYNAK = (GUNDUZ[VIPM] || {}).kus === 'aynak';   // v301 Alexandria: kutsal aynak (Threskiornis aethiopicus), Mısır'ın kuşu
let bezS = 0;
const TURNA = (GUNDUZ[VIPM] || {}).kus === 'turna', TUTSU = !!(GUNDUZ[VIPM] || {}).tutsu;   // v308 Yasak Şehir: turnalar, tütsü dumanı, yıldızlardan ejderha
const ARA = (GUNDUZ[VIPM] || {}).kus === 'ara', YILAN = !!(GUNDUZ[VIPM] || {}).yilan;   // v307 Chichen Itza: kızıl ara papağanları, ekinoks yılanı
const GUVERCIN = (GUNDUZ[VIPM] || {}).kus === 'guvercin';   // v306 Babylon: ak güvercinler (İştar'ın kuşu)
const KERKENEZ = (GUNDUZ[VIPM] || {}).kus === 'kerkenez', BEZ = !!(GUNDUZ[VIPM] || {}).bez;   // v305 Colosseum: kerkenez (Falco tinnunculus; Kolezyum'un deliklerinde yuva yapar), gölgelik bezleri (menusu.js)
const MARTI = (GUNDUZ[VIPM] || {}).kus === 'marti';
const EBABIL = (GUNDUZ[VIPM] || {}).kus === 'ebabil';
const CAVKA = (GUNDUZ[VIPM] || {}).kus === 'cavka';   // v263 Stonehenge: çavka (Corvus monedula; dikme ile lento taşı arasındaki boşluklarda yuva yapar)   // v236 Constantinopolis: Boğaz martısı
const BALIK = (GUNDUZ[VIPM] || {}).kus === 'balik';
const SUALTI = !!(GUNDUZ[VIPM] || {}).sualti;
const AY = VG ? (VG.ay || { u: -9, v: -9, r: 0 }) : { u: 0.710, v: 0.240, r: 0.0375 };   // resimdeki boyalı ay: merkez (u,v), yarıçap (resim genişliği oranı)
const MANGALSIZ = false;
const ALEV_Q = (() => { try { return new URLSearchParams(location.search).get('alev'); } catch (_) { return null; } })();

function kur() {
  const r = menu.getBoundingClientRect();
  if (!r.width || !r.height) return false;
  W = r.width; H = r.height; DPR = Math.min(W >= 600 ? 1 : 1.25, devicePixelRatio || 1);   // v86: tablette 1 (zerre/kuş/kar yumuşak)   // v81: yumuşak ışık/kar/kuş katmanı; tam çözünürlük tablette dolgu maliyetini katlıyordu
  iw = H * 1438 / 2576; ix = (W - iw) / 2;   // görsel her zaman yüksekliğe sığar, ortalanır (style.css .mm-img)
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); cv.style.width = W + 'px'; cv.style.height = H + 'px';
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  DPRI = Math.min(0.5, devicePixelRatio || 1);
  cvI.width = Math.max(1, Math.round(W * DPRI)); cvI.height = Math.max(1, Math.round(H * DPRI)); cvI.style.width = W + 'px'; cvI.style.height = H + 'px';
  iG = null;   // ışık tuvali yeniden çizilsin
  const n = azHareket ? 4 : (W < 700 ? 14 : 18);
  const lo = Math.max(0, -ix / iw), hi = Math.min(1, (W - ix) / iw);   // yalnız görünen kısım
  motes = Array.from({ length: n }, () => ({
    u: rnd(lo, hi), v: Math.random() < 0.8 ? rnd(0.3, 0.62) : rnd(0.62, 0.76), r: rnd(1.1, 2.2), ph: rnd(0, TAU), sp: rnd(0.25, 0.6),
    vx: rnd(-0.004, 0.006), vy: rnd(-0.004, 0.0012), a: rnd(0.35, 0.8), dx: rnd(0, TAU), dy: rnd(0, TAU),
  }));
  motes.forEach((m, i) => { m.ff = !(VG && VG.atesBocegi === false) && i < (SUALTI ? 8 : 4); });   // v245: Segovia kış gecesi, ateş böceği yok   // v167 su altında 8 plankton   // ilk 4 zerre gece 'ateş böceği' olarak kalır
  if (kisMi) {
    const n = azHareket ? 10 : Math.max(35, Math.min(60, Math.round(45 * W * H / (412 * 915))));
    flakes = Array.from({ length: n }, () => yeniFlake(rnd(0, H)));
  }
  const ns = SUALTI ? 0 : boyaliGece() ? (azHareket ? 12 : (W < 700 ? 16 : 24)) : azHareket ? 34 : (W < 700 ? 40 : 60); stars = [];
  while (stars.length < ns) {
    const u = rnd(lo, hi), v = Math.pow(Math.random(), 1.3) * 0.26 + 0.015;
    if (boyaliGece()) {   // boyalı gece: yalnız üst gökyüzü, ay diskinden (+ pay) uzak
      if (v > 0.19) continue;
      const dx = (u - AY.u) * iw, dy = (v - AY.v) * H;
      if (Math.hypot(dx, dy) < AY.r * iw * 2.1) continue;
    } else if (u < 0.5 && v > 0.17) continue;   // soldaki bulut bölgesi
    stars.push({ u, v, r: rnd(1.2, 2.6) * (Math.random() < 0.12 ? 1.6 : 1), a: rnd(0.45, 1), ph: rnd(0, TAU), sp: rnd(0.5, 1.5) });
  }
  jel = null; kab = [];
  hazir = true; return true;
}

function birds(n) {
  if (BALIK) {   // v167: 7–12 balıklık sürü, binanın üst yarısı hizasında; ara sıra gece de değil, yalnız gündüz
    const sol = Math.random() < 0.5, k = n || 7 + ((Math.random() * 6) | 0);
    flock = { balik: true, dir: sol ? 1 : -1, t: 0, sure: rnd(13, 18), y0: rnd(0.3, 0.4), amp: rnd(0.006, 0.012), f: rnd(0.5, 0.9), ph: rnd(0, TAU), sz: rnd(0.9, 1.15),
      b: Array.from({ length: k }, () => ({ ox: -rnd(0, 0.16), oy: rnd(-0.035, 0.035), s: rnd(0.75, 1.1), fph: rnd(0, TAU), ff: rnd(9, 13) })) };
    return;
  }
  if (TURNA) {   // v308: 3 turna, kama dizilişi; ağır, derin kanat çırpışı
    const k = n || 3;
    flock = { turna: true, dir: Math.random() < 0.5 ? 1 : -1, t: 0, sure: rnd(17, 20), y0: rnd(0.235, 0.265), am: rnd(0.01, 0.02), sz: rnd(0.98, 1.08),
      b: Array.from({ length: k }, (_, i) => ({ ox: -Math.ceil(i / 2) * rnd(0.12, 0.145), oy: i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) * rnd(0.013, 0.018) : 0, s: rnd(0.93, 1.04), fph: -i * 0.8, ff: rnd(3.1, 3.5), gph: rnd(0, TAU) })) };
    return;
  }
  if (ARA) {   // v307: 2–3 kızıl ara; yan yana, düz ve hızlı uçar
    const k = n || 2 + ((Math.random() * 2) | 0);
    flock = { ara: true, dir: Math.random() < 0.5 ? 1 : -1, t: 0, sure: rnd(9, 11.5), y0: rnd(0.245, 0.275), am: rnd(0.008, 0.018), sz: rnd(0.98, 1.1),
      b: Array.from({ length: k }, (_, i) => ({ ox: -i * rnd(0.1, 0.13), oy: (i % 2 ? 1 : -1) * rnd(0.006, 0.013), s: rnd(0.92, 1.05), fph: rnd(0, TAU), ff: rnd(9.5, 11), gph: rnd(0, TAU) })) };
    return;
  }
  if (GUVERCIN) {   // v306: 6–9 ak güvercin, sıkı sürü; kulelerin üstünde geniş bir kavis çizip geçer
    const sol = Math.random() < 0.5, k = n || 6 + ((Math.random() * 4) | 0);
    flock = { guvercin: true, dir: sol ? 1 : -1, t: 0, sure: rnd(9, 12), y0: rnd(0.262, 0.28), am: rnd(0.022, 0.036), sz: rnd(0.8, 0.92),
      b: Array.from({ length: k }, () => ({ ox: -rnd(0, 0.15), oy: rnd(-0.02, 0.02), s: rnd(0.88, 1.08), fph: rnd(0, TAU), ff: rnd(12, 15), gph: rnd(0, TAU) })) };
    return;
  }
  if (KERKENEZ) {   // v305: tek kerkenez; gelir, tepenin üstünde rüzgâra karşı asılı kalıp hızlı çırpar, sonra süzülüp gider
    const yon = Math.random() < 0.5 ? 1 : -1, lo = Math.max(0, -ix / iw), hi = Math.min(1, (W - ix) / iw), a = 3.4, b = rnd(4.5, 7), z = 3.6;
    flock = { kerkenez: true, dir: yon, t: 0, sure: a + b + z, a, asi: b, z, u0: yon > 0 ? lo - 0.06 : hi + 0.06, u1: rnd(0.33, 0.67), u2: yon > 0 ? hi + 0.06 : lo - 0.06, v0: rnd(0.225, 0.245), v1: rnd(0.248, 0.262), v2: rnd(0.2, 0.23), sz: rnd(1.15, 1.3), ph: rnd(0, TAU), b: [] };
    return;
  }
  if (AYNAK) {   // v301: 4–6 aynak, V düzeninde, fenerin üst katları hizasında; düzenli çırpış, kısa süzülme
    const sol = Math.random() < 0.5, k = n || 4 + ((Math.random() * 3) | 0);
    flock = { leylek: true, aynak: true, dir: sol ? 1 : -1, t: 0, sure: rnd(15, 20), y0: rnd(0.3, 0.335), amp: rnd(0.005, 0.01), f: rnd(0.4, 0.7), ph: rnd(0, TAU), sz: rnd(0.8, 0.95),
      b: Array.from({ length: k }, (_, i) => { const r = (i + 1) >> 1; return { ox: -r * 0.062 + rnd(-0.006, 0.006), oy: (i % 2 ? 1 : -1) * r * 0.0105 + rnd(-0.002, 0.002), s: rnd(0.9, 1.06), fph: -r * 0.9 + rnd(-0.3, 0.3), ff: 3.6, gph: r * 0.35 }; }) };
    return;
  }
  if (LEYLEK) {   // v255: logo ile Celsus'un arasındaki açık gökte (ekranın ~%20–30'u). 2–3 leylek, ağır ve seyrek kanat çırpışı, aralarda süzülme; daha yavaş ve biraz daha alçakta
    const sol = Math.random() < 0.5, k = n || 2 + ((Math.random() * 2) | 0);
    flock = { leylek: true, dir: sol ? 1 : -1, t: 0, sure: rnd(17, 23), y0: rnd(0.243, 0.253), amp: rnd(0.006, 0.012), f: rnd(0.4, 0.7), ph: rnd(0, TAU), sz: rnd(0.95, 1.15),
      b: Array.from({ length: k }, (_, i) => ({ ox: -i * rnd(0.07, 0.11), oy: (i % 2 ? 1 : -1) * rnd(0.006, 0.016) + rnd(-0.003, 0.003), s: rnd(0.85, 1.1), fph: rnd(0, TAU), ff: rnd(2.2, 2.8), gph: rnd(0, TAU) })) };
    return;
  }
  if (EBABIL) {   // v250: 4–7 ebabil, kemerin üstündeki açık gökte hızla, birbirinin peşinden kıvrılarak geçer; çoğu sürüde biri kemere doğru dalıp çıkar
    const sol = Math.random() < 0.5, k = n || 4 + ((Math.random() * 4) | 0), dalan = Math.random() < 0.6 ? (Math.random() * k) | 0 : -1;
    flock = { ebabil: true, dir: sol ? 1 : -1, t: 0, sure: rnd(6.5, 8), y0: rnd(0.235, 0.27), amp: 0, f: 0, ph: 0, sz: rnd(1.15, 1.35),
      b: Array.from({ length: k }, (_, i) => ({ ox: -i * rnd(0.03, 0.06) + rnd(-0.015, 0.015), oy: rnd(-0.022, 0.022), s: rnd(0.85, 1.1), fph: rnd(0, TAU), ff: rnd(15, 19), gph: rnd(0, TAU), am: rnd(0.006, 0.016), yf: rnd(1.3, 2.4), dal: i === dalan ? rnd(0.1, 0.14) : 0 })) };
    return;
  }
  if (CAVKA) {   // v263: 2–3 çavka taşların üstündeki açık gökte geçer (hızlı, kısa çırpış, kısa süzülme); çoğu sürüde biri ortadaki boşluktan çıkıp lentoya konar, bir süre durur, sonra uçar
    const sol = Math.random() < 0.5, k = n || 2 + ((Math.random() * 2) | 0);
    flock = { cavka: true, dir: sol ? 1 : -1, t: 0, sure: rnd(9, 12), y0: rnd(0.315, 0.36), amp: 0, f: 0, ph: 0, sz: rnd(1.2, 1.4),
      b: Array.from({ length: k }, (_, i) => ({ ox: -i * rnd(0.05, 0.09) + rnd(-0.01, 0.01), oy: rnd(-0.018, 0.018), s: rnd(0.9, 1.08), fph: rnd(0, TAU), ff: rnd(10, 13), gph: rnd(0, TAU), am: rnd(0.006, 0.014), yf: rnd(0.8, 1.5) })),
      k: Math.random() < 0.75 ? { t: -rnd(0.5, 2.5), u0: rnd(0.52, 0.57), v0: 0.5, u1: rnd(0.34, 0.74), v1: 0.4135, otur: rnd(6, 10), yon: Math.random() < 0.5 ? 1 : -1, s: rnd(0.95, 1.05), fph: rnd(0, TAU) } : null };
    return;
  }
  if (MARTI) {   // 1–3 martı, dağınık; çoğunlukla kanat açık süzülür, yükselip alçalarak kubbenin önünden/üstünden geçer
    const sol = Math.random() < 0.5, k = n || 1 + ((Math.random() * 3) | 0);
    flock = { marti: true, dir: sol ? 1 : -1, t: 0, sure: rnd(13, 18), y0: rnd(0.245, 0.285), amp: 0, f: 0, ph: 0, sz: rnd(1.25, 1.5),
      b: Array.from({ length: k }, (_, i) => ({ ox: -i * rnd(0.09, 0.16), oy: i ? rnd(-0.03, 0.035) : 0, s: rnd(0.8, 1.1), fph: rnd(0, TAU), ff: rnd(5.5, 7), gph: rnd(0, TAU), am: rnd(0.01, 0.02), yf: rnd(0.7, 1.2) })) };
    return;
  }
  const sol = Math.random() < 0.5, k = n || 2 + ((Math.random() * 4) | 0), sure = rnd(9, 14), y0 = KUSY ? rnd(KUSY[0], KUSY[1]) : rnd(0.12, 0.25);
  flock = { dir: sol ? 1 : -1, t: 0, sure, y0, amp: rnd(0.008, 0.016), f: rnd(0.6, 1.1), ph: rnd(0, TAU), sz: rnd(0.9, 1.2),
    b: Array.from({ length: k }, (_, i) => ({ ox: -i * rnd(0.035, 0.06), oy: (i % 2 ? 1 : -1) * rnd(0.004, 0.02) * (i + 1) * 0.6 + rnd(-0.004, 0.004), s: rnd(0.75, 1.15), fph: rnd(0, TAU), ff: rnd(4.2, 6) })) };
}

function kus(x, y, s, flap) {
  // basit "M/V" kanat vuruşu: flap -1..1 kanat ucunun yüksekliği
  const w = 7 * s, h = 4.2 * s * flap;
  c.beginPath(); c.moveTo(x - w, y - h); c.quadraticCurveTo(x - w * 0.45, y - h * 0.9 - 1.2 * s, x, y);
  c.quadraticCurveTo(x + w * 0.45, y - h * 0.9 - 1.2 * s, x + w, y - h); c.stroke();
}

// v166 leylek (yandan, uçarken): beyaz gövde, öne uzanan boyun, kırmızı-turuncu gaga ve geriye uzanan bacaklar; kanatlar beyaz, uçları (birincil tüyler) siyah.
// flap -1..1 kanat ucunun yüksekliği; yon +1 sağa, -1 sola uçuş
function leylek(x, y, s, flap, yon) {
  c.save(); c.translate(x, y); c.scale(yon, 1);
  const B = '#F4F1EA', K = '#1E1A1A', G = '#D4552C';
  c.strokeStyle = G; c.lineWidth = Math.max(1, s * 0.55); c.lineCap = 'round';
  c.beginPath(); c.moveTo(-3.5 * s, 0.4 * s); c.lineTo(-10.5 * s, 1.3 * s); c.stroke();   // bacaklar (geride)
  c.beginPath(); c.moveTo(9.2 * s, -1.2 * s); c.lineTo(12.6 * s, -0.6 * s); c.stroke();   // gaga
  c.fillStyle = B; c.strokeStyle = B; c.lineWidth = Math.max(1, s * 1.1);
  c.beginPath(); c.moveTo(3 * s, -0.4 * s); c.lineTo(9 * s, -1.2 * s); c.stroke();        // boyun
  c.beginPath(); c.arc(9.1 * s, -1.25 * s, 0.95 * s, 0, TAU); c.fill();                    // baş
  c.beginPath(); c.ellipse(0, 0, 4.4 * s, 1.5 * s, -0.05, 0, TAU); c.fill();               // gövde
  // kanat: omuzdan uca uzun ve geniş; ön yarı beyaz örtü tüyleri, arka yarı ve uç siyah uçuş tüyleri (leyleğin tanıdık deseni)
  const kanat = (ofs, a) => {
    const h = 13 * s * flap, tx = -0.8 * s + ofs, ty = -h, kx = 0.6 * s + ofs;
    c.globalAlpha *= a;
    c.fillStyle = K; c.beginPath(); c.moveTo(kx, -0.5 * s); c.lineTo(kx - 3.4 * s, -0.3 * s);
    c.lineTo(tx - 2.2 * s, ty * 0.92); c.lineTo(tx + 0.2 * s, ty * 1.04); c.lineTo(tx + 1.4 * s, ty * 0.9); c.closePath(); c.fill();
    c.fillStyle = B; c.beginPath(); c.moveTo(kx + 3.2 * s, -0.6 * s); c.lineTo(kx - 0.4 * s, -0.5 * s);
    c.lineTo(tx - 0.2 * s, ty * 0.62); c.lineTo(tx + 1.5 * s, ty * 0.6); c.closePath(); c.fill();
    c.globalAlpha /= a;
  };
  kanat(0.9 * s, 0.75); kanat(0, 1);
  c.restore();
}

// v308 kızıl tepeli turna (yandan): ak gövde ve kanat, kara uç telekler, kara boyun, kızıl tepe, geride uzanan uzun kara bacaklar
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
// v307 kızıl ara (yandan): kızıl gövde, çok uzun sivri kuyruk, kızıl–sarı–mavi kanat, ak yüz, kanca gaga
function ara(x, y, s, flap, yon, egim) {
  c.save(); c.translate(x, y); c.scale(yon, 1); c.rotate(egim); c.lineJoin = 'round'; c.strokeStyle = 'rgba(70,14,16,0.65)'; c.lineWidth = Math.max(0.5, s * 0.2);
  const kanat = (ofs, koyu) => {
    const h = 9.4 * s * flap, kx = 0.8 * s + ofs, tx = -2.8 * s + ofs, yol = (a, b) => { c.beginPath(); c.moveTo(kx + 1.7 * s, -0.4 * s); c.quadraticCurveTo(kx + 1.9 * s, -h * 0.6, tx, -h); c.quadraticCurveTo(kx - 3.9 * s, -h * 0.45, kx - 2.6 * s, -0.1 * s); c.closePath(); };
    c.save(); yol(); c.fillStyle = koyu ? '#B8202A' : '#D92B32'; c.fill(); c.clip();
    c.fillStyle = '#F2B632'; c.fillRect(-12 * s, Math.min(-h * 0.42, -h * 0.66), 24 * s, Math.abs(h) * 0.24 + 0.3 * s); c.fillStyle = koyu ? '#1F4F9C' : '#2B66BE'; h > 0 ? c.fillRect(-12 * s, -h - s, 24 * s, h * 0.36 + s) : c.fillRect(-12 * s, -h * 0.64, 24 * s, -h * 0.4 + s);
    c.restore(); yol(); c.stroke();
  };
  kanat(0.8 * s, true);
  c.fillStyle = '#C8262E'; c.beginPath(); c.moveTo(-2.2 * s, -0.8 * s); c.quadraticCurveTo(-7 * s, -0.9 * s, -11.5 * s, 0.3 * s); c.quadraticCurveTo(-7 * s, 0.9 * s, -2.2 * s, 0.8 * s); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#2B66BE'; c.beginPath(); c.moveTo(-3 * s, 0.1 * s); c.quadraticCurveTo(-5 * s, 0.1 * s, -7.4 * s, 0.4 * s); c.quadraticCurveTo(-5 * s, 0.75 * s, -3 * s, 0.7 * s); c.fill();
  c.fillStyle = '#D92B32'; c.beginPath(); c.ellipse(0, 0, 3.3 * s, 1.5 * s, -0.06, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(3.3 * s, -0.7 * s, 1.35 * s, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#F6EFE4'; c.beginPath(); c.ellipse(3.9 * s, -0.7 * s, 0.75 * s, 0.6 * s, 0, 0, TAU); c.fill(); c.fillStyle = '#EADFC8'; c.beginPath(); c.moveTo(4.3 * s, -1.4 * s); c.quadraticCurveTo(6 * s, -1.2 * s, 5.4 * s, 0.6 * s); c.lineTo(4.4 * s, -0.1 * s); c.closePath(); c.fill(); c.stroke();
  kanat(0, false); c.restore();
}
// v306 ak güvercin (yandan): tombul gövde, küçük baş, yelpaze kuyruk, geniş kısa kanat
function guvercin(x, y, s, flap, yon, egim) {
  c.save(); c.translate(x, y); c.scale(yon, 1); c.rotate(egim); c.lineJoin = 'round'; c.strokeStyle = 'rgba(60,66,92,0.6)'; c.lineWidth = Math.max(0.5, s * 0.2);
  const kanat = (ofs, a, col) => { const h = 8.6 * s * flap, kx = 0.7 * s + ofs, tx = -2.4 * s + ofs, g0 = c.globalAlpha; c.globalAlpha = g0 * a; c.fillStyle = col; c.beginPath(); c.moveTo(kx + 1.7 * s, -0.5 * s); c.quadraticCurveTo(kx + 1.9 * s, -h * 0.65, tx, -h); c.quadraticCurveTo(kx - 3.9 * s, -h * 0.45, kx - 2.5 * s, -0.1 * s); c.closePath(); c.fill(); c.stroke(); c.globalAlpha = g0; };
  kanat(0.8 * s, 1, '#D4DAE8');
  c.fillStyle = '#EEF1F7'; c.beginPath(); c.moveTo(-2.4 * s, -0.6 * s); c.lineTo(-6.2 * s, -1.2 * s); c.quadraticCurveTo(-6.8 * s, 0.1 * s, -6 * s, 1.2 * s); c.lineTo(-2.4 * s, 0.8 * s); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.ellipse(0, 0, 3.3 * s, 1.75 * s, -0.08, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(3.3 * s, -1 * s, 1.1 * s, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.ellipse(1.9 * s, -0.5 * s, 1.6 * s, 1.1 * s, -0.5, 0, TAU); c.fill();
  c.fillStyle = '#C98A6A'; c.beginPath(); c.moveTo(4.3 * s, -1.1 * s); c.lineTo(5.3 * s, -0.7 * s); c.lineTo(4.2 * s, -0.5 * s); c.fill();
  kanat(0, 1, '#FFFFFF'); c.restore();
}
// v305 kerkenez (yandan): kızıl kahve benekli sırt, gri baş ve kuyruk, kuyruk ucunda kara bant, sivri kanat; ac 0..1 yelpaze açıklığı (asılıyken 1), egim: gövde dikliği
function kerkenez(x, y, s, flap, yon, egim, ac) {
  c.save(); c.translate(x, y); c.scale(yon, 1); c.rotate(-egim); c.lineJoin = 'round'; c.lineCap = 'round';
  const S = '#A65B33', U = '#4A2E26', G = '#8E99A8', K = '#231C20', B = '#F0DDBF', L = Math.max(0.5, s * 0.2); c.strokeStyle = 'rgba(40,24,22,0.6)'; c.lineWidth = L;
  const kanat = (ofs, a) => {
    const h = 13 * s * flap, kx = 0.9 * s + ofs, tx = -3.4 * s + ofs, g0 = c.globalAlpha; c.globalAlpha = g0 * a;
    c.fillStyle = S; c.beginPath(); c.moveTo(kx + 1.5 * s, -0.5 * s); c.quadraticCurveTo(kx + 2 * s, -h * 0.55, tx, -h); c.quadraticCurveTo(kx - 3.2 * s, -h * 0.4, kx - 2.2 * s, -0.2 * s); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = U; c.beginPath(); c.moveTo(tx, -h); c.quadraticCurveTo(kx + 1.2 * s, -h * 0.72, kx + 0.9 * s, -h * 0.5); c.lineTo(kx - 1.9 * s, -h * 0.42); c.quadraticCurveTo(kx - 2.6 * s, -h * 0.6, tx, -h); c.fill(); c.globalAlpha = g0;
  };
  kanat(0.7 * s, 0.8);
  const kw = (0.55 + 1.5 * ac) * s; c.fillStyle = G; c.beginPath(); c.moveTo(-2.6 * s, -0.4 * s); c.lineTo(-7.6 * s, -kw * 0.6); c.lineTo(-7.8 * s, kw); c.lineTo(-2.6 * s, 0.7 * s); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = K; c.lineWidth = s * 0.75; c.beginPath(); c.moveTo(-7.1 * s, -kw * 0.5); c.lineTo(-7.25 * s, kw * 0.85); c.stroke(); c.strokeStyle = 'rgba(40,24,22,0.6)'; c.lineWidth = L;
  c.fillStyle = S; c.beginPath(); c.ellipse(0, 0, 3.4 * s, 1.45 * s, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = B; c.beginPath(); c.ellipse(0.5 * s, 0.6 * s, 2.5 * s, 0.75 * s, 0, 0, TAU); c.fill();
  c.save(); c.translate(3.5 * s, -0.5 * s); c.rotate(egim * 0.85); c.fillStyle = G; c.beginPath(); c.arc(0, 0, 1.25 * s, 0, TAU); c.fill(); c.stroke();   // baş: gövde eğilse de yere paralel
  c.fillStyle = K; c.beginPath(); c.arc(0.4 * s, -0.15 * s, 0.32 * s, 0, TAU); c.fill(); c.beginPath(); c.moveTo(1.05 * s, -0.25 * s); c.quadraticCurveTo(2 * s, -0.15 * s, 1.75 * s, 0.75 * s); c.lineTo(1 * s, 0.4 * s); c.closePath(); c.fill(); c.restore();
  kanat(0, 1); c.restore();
}
// v301 kutsal aynak (yandan, uçarken): beyaz gövde, siyah çıplak baş ve boyun, aşağı kıvrık uzun gaga, kuyruğu az geçen koyu bacaklar; kanat beyaz, uç ve arka kenarı ince siyah
function aynak(x, y, s, flap, yon) {
  c.save(); c.translate(x, y); c.scale(yon, 1);
  const B = '#F8F6F0', K = '#1D1B22', L = Math.max(0.5, s * 0.22);
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = K; c.lineWidth = Math.max(0.8, s * 0.5);
  c.beginPath(); c.moveTo(-3.4 * s, 0.5 * s); c.lineTo(-6.8 * s, 1 * s); c.stroke();                                      // bacaklar
  c.lineWidth = Math.max(1, s * 1.05); c.beginPath(); c.moveTo(3.2 * s, -0.3 * s); c.quadraticCurveTo(5.4 * s, -0.4 * s, 7 * s, -1 * s); c.stroke();   // boyun
  c.lineWidth = Math.max(0.8, s * 0.55); c.beginPath(); c.moveTo(7.2 * s, -1 * s); c.quadraticCurveTo(10 * s, -1 * s, 11 * s, 1 * s); c.stroke();       // kıvrık gaga
  c.fillStyle = B; c.strokeStyle = 'rgba(40,44,70,0.55)'; c.lineWidth = L;
  c.beginPath(); c.ellipse(0, 0, 4 * s, 1.5 * s, -0.04, 0, TAU); c.fill(); c.stroke();
  const kanat = (ofs, a) => {
    const h = 10.5 * s * flap, tx = -1 * s + ofs, kx = 0.8 * s + ofs, g0 = c.globalAlpha; c.globalAlpha = g0 * a;
    c.fillStyle = B; c.beginPath(); c.moveTo(kx + 2.4 * s, -0.5 * s); c.quadraticCurveTo(kx + 2.6 * s, -h * 0.6, tx + 0.8 * s, -h); c.quadraticCurveTo(kx - 3.6 * s, -h * 0.5, kx - 2.6 * s, -0.3 * s); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = K; c.beginPath(); c.moveTo(tx + 0.8 * s, -h * 1.02); c.lineTo(tx + 1.35 * s, -h * 0.82); c.lineTo(tx - 0.7 * s, -h * 0.74); c.closePath(); c.fill();   // uç tüyleri
    c.strokeStyle = K; c.lineWidth = Math.max(0.6, s * 0.34); c.beginPath(); c.moveTo(tx + 0.3 * s, -h * 0.9); c.quadraticCurveTo(kx - 3.6 * s, -h * 0.5, kx - 2.6 * s, -0.3 * s); c.stroke();
    c.strokeStyle = 'rgba(40,44,70,0.55)'; c.lineWidth = L; c.globalAlpha = g0;
  };
  kanat(0.9 * s, 0.8); kanat(0, 1);
  c.restore();
}

// v236 martı (yandan, biraz aşağıdan): tok beyaz gövde, kısa kuyruk, sarı gaga; bilekten kırık, geriye süzülen ince kanat: gri sırt, siyah uç.
// flap -1..1 kanat yüksekliği; yon +1 sağa, -1 sola; egim: süzülüşün yukarı/aşağı eğimi (rad)
function marti(x, y, s, flap, yon, egim) {
  c.save(); c.translate(x, y); c.scale(yon, 1); c.rotate(egim);
  const B = '#FCFBF7', G = '#A3AFBD', K = '#23262D', C = 'rgba(52,64,82,0.6)', L = Math.max(0.6, s * 0.28);
  c.lineJoin = 'round'; c.lineCap = 'round';
  // kanat eni (veter) gövde yönünde sabit kalır, yalnız yükseklik flap ile değişir: aşağı vuruşta da biçimi bozulmaz
  const kanat = (ox, bx, ux, renk) => {   // ox omuz, bx bilek, ux uç (x)
    const oy = -0.5 * s, by = oy - 5.6 * s * flap - 0.5 * s, uy = oy - 12.6 * s * flap + 1.1 * s;
    const on = (t) => [bx + 0.9 * s + (ux - bx - 0.9 * s) * t, by + (uy - by) * t], ar = (t) => [bx - 1.5 * s + (ux - bx + 1.5 * s) * t, by + 0.5 * s + (uy - by - 0.5 * s) * t];
    c.beginPath(); c.moveTo(ox + 1.5 * s, oy); c.quadraticCurveTo(bx + 1.5 * s, (oy + by) / 2, bx + 0.9 * s, by); c.lineTo(ux, uy);
    c.lineTo(bx - 1.5 * s, by + 0.5 * s); c.quadraticCurveTo(bx - 1.6 * s, (oy + by) / 2 + 0.4 * s, ox - 1.7 * s, oy + 0.4 * s); c.closePath();
    c.fillStyle = renk; c.fill(); c.strokeStyle = C; c.lineWidth = L; c.stroke();
    const a = on(0.66), b = ar(0.72);
    c.fillStyle = K; c.beginPath(); c.moveTo(ux, uy); c.lineTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.closePath(); c.fill(); c.strokeStyle = K; c.stroke();
  };
  kanat(0.9 * s, 3.6 * s, 0.2 * s, '#C6CED7');   // uzaktaki kanat
  c.beginPath(); c.moveTo(5.3 * s, -0.5 * s); c.quadraticCurveTo(4.6 * s, -1.75 * s, 3.2 * s, -1.3 * s); c.quadraticCurveTo(0.5 * s, -1.6 * s, -3 * s, -0.4 * s);
  c.lineTo(-5.9 * s, -0.5 * s); c.lineTo(-5.6 * s, 0.5 * s); c.lineTo(-3 * s, 0.6 * s); c.quadraticCurveTo(0.6 * s, 1.5 * s, 3.4 * s, 0.5 * s); c.quadraticCurveTo(4.9 * s, 0.4 * s, 5.3 * s, -0.5 * s); c.closePath();
  c.fillStyle = B; c.fill(); c.strokeStyle = C; c.lineWidth = L; c.stroke();
  c.strokeStyle = '#E2A52A'; c.lineWidth = Math.max(0.9, s * 0.55); c.beginPath(); c.moveTo(5.3 * s, -0.4 * s); c.lineTo(6.7 * s, -0.05 * s); c.stroke();
  c.fillStyle = K; c.beginPath(); c.arc(4.35 * s, -0.75 * s, Math.max(0.4, 0.24 * s), 0, TAU); c.fill();
  kanat(0, -0.6 * s, -8.4 * s, G);               // yakındaki kanat
  c.restore();
}

// v250 ebabil (yandan, biraz aşağıdan): koyu is rengi, kısa torpil gövde, çatal kuyruk; uzun, geriye kıvrık orak kanatlar.
// flap -1..1 kanat yüksekliği; yon +1 sağa, -1 sola; egim: uçuş eğimi (rad)
function ebabil(x, y, s, flap, yon, egim) {
  c.save(); c.translate(x, y); c.scale(yon, 1); c.rotate(egim);
  const R = '#2B2724';
  c.fillStyle = R; c.strokeStyle = R; c.lineJoin = 'round'; c.lineCap = 'round';
  const kanat = (ox, a) => {   // ox omuz; uç geriye ve yukarı/aşağı
    const oy = -0.2 * s, ux = ox - 6.2 * s, uy = oy - 8.5 * s * flap - 0.6 * s;
    c.globalAlpha *= a;
    c.beginPath(); c.moveTo(ox + 0.9 * s, oy);
    c.quadraticCurveTo(ox + 1.6 * s, (oy + uy) / 2 - 0.4 * s, ux, uy);                      // ön kenar: öne şişkin, uca doğru geriye kıvrılır
    c.quadraticCurveTo(ox - 1.4 * s, (oy + uy) / 2 + 0.9 * s, ox - 1.1 * s, oy + 0.35 * s); // arka kenar: ince orak
    c.closePath(); c.fill();
    c.globalAlpha /= a;
  };
  kanat(0.5 * s, 0.7);                                                                        // uzaktaki kanat
  c.beginPath(); c.ellipse(0, 0, 2.3 * s, 0.75 * s, 0, 0, TAU); c.fill();                     // gövde
  c.beginPath(); c.arc(2.0 * s, -0.1 * s, 0.62 * s, 0, TAU); c.fill();                        // baş
  c.lineWidth = Math.max(0.8, s * 0.45);
  c.beginPath(); c.moveTo(-2 * s, 0); c.lineTo(-3.7 * s, -0.55 * s); c.moveTo(-2 * s, 0.1 * s); c.lineTo(-3.6 * s, 0.75 * s); c.stroke();   // çatal kuyruk
  kanat(0, 1);                                                                                // yakındaki kanat
  c.restore();
}

// v263 çavka (yandan): kurşuni siyah, tıknaz gövde, yuvarlak baş, kısa kalın gaga, ensede gri; geniş, ucu parmaklı kanat, kısa düz kuyruk.
// flap -1..1 kanat yüksekliği; yon +1 sağa, -1 sola; egim: uçuş eğimi (rad)
function cavka(x, y, s, flap, yon, egim) {
  c.save(); c.translate(x, y); c.scale(yon, 1); c.rotate(egim);
  const K = '#22252A', G = '#6E747C';
  c.fillStyle = K; c.lineJoin = 'round';
  const kanat = (ox, a) => {   // geniş kanat: omuzdan uca, uçta ayrık birincil tüyler
    const oy = -0.3 * s, uy = oy - 6.4 * s * flap - 0.3 * s, ux = ox - 2.2 * s;
    c.globalAlpha *= a;
    c.beginPath(); c.moveTo(ox + 1.4 * s, oy);
    c.quadraticCurveTo(ox + 1.2 * s, (oy + uy) / 2, ux + 0.9 * s, uy);
    c.lineTo(ux - 0.1 * s, uy + 0.5 * flap * s); c.lineTo(ux - 0.9 * s, uy + 0.2 * s + 0.9 * flap * s); c.lineTo(ux - 1.6 * s, uy + 0.7 * s + 1.2 * flap * s);
    c.quadraticCurveTo(ox - 2.4 * s, (oy + uy) / 2 + 0.6 * s, ox - 1.8 * s, oy + 0.3 * s);
    c.closePath(); c.fill();
    c.globalAlpha /= a;
  };
  kanat(0.5 * s, 0.7);
  c.beginPath(); c.ellipse(0, 0, 2.5 * s, 1.05 * s, 0, 0, TAU); c.fill();                       // gövde
  c.beginPath(); c.moveTo(-2 * s, -0.5 * s); c.lineTo(-4.1 * s, -0.45 * s); c.lineTo(-4.1 * s, 0.55 * s); c.lineTo(-2 * s, 0.6 * s); c.closePath(); c.fill();   // düz kuyruk
  c.beginPath(); c.arc(2.4 * s, -0.45 * s, 0.95 * s, 0, TAU); c.fill();                         // baş
  c.beginPath(); c.moveTo(3.2 * s, -0.75 * s); c.lineTo(4.25 * s, -0.4 * s); c.lineTo(3.25 * s, -0.05 * s); c.closePath(); c.fill();   // kısa gaga
  c.fillStyle = G; c.globalAlpha *= 0.55; c.beginPath(); c.ellipse(1.7 * s, -0.55 * s, 0.6 * s, 0.75 * s, 0.4, 0, TAU); c.fill(); c.globalAlpha /= 0.55;   // gri ense
  c.fillStyle = K; kanat(0, 1);
  c.restore();
}
// konmuş çavka (yandan, dik duruş): kanatlar kapalı, kuyruk aşağı; bas: baş eğme (0..1)
function cavkaKonmus(x, y, s, yon, bas) {
  c.save(); c.translate(x, y); c.scale(yon, 1);
  const K = '#22252A', G = '#6E747C';
  c.strokeStyle = K; c.lineWidth = Math.max(0.7, s * 0.32); c.lineCap = 'round';
  c.beginPath(); c.moveTo(-0.2 * s, -1.3 * s); c.lineTo(-0.4 * s, 0); c.moveTo(0.5 * s, -1.3 * s); c.lineTo(0.5 * s, 0); c.stroke();   // bacaklar
  c.fillStyle = K;
  c.beginPath(); c.ellipse(0, -3.1 * s, 1.35 * s, 2.3 * s, -0.35, 0, TAU); c.fill();              // gövde (kapalı kanat)
  c.beginPath(); c.moveTo(-0.9 * s, -1.6 * s); c.lineTo(-2.3 * s, 0.4 * s); c.lineTo(-1.5 * s, 0.6 * s); c.lineTo(-0.2 * s, -1.4 * s); c.closePath(); c.fill();   // kuyruk
  const hx = 1.1 * s + bas * 0.7 * s, hy = -5.6 * s + bas * 1.1 * s;
  c.beginPath(); c.arc(hx, hy, 1.0 * s, 0, TAU); c.fill();                                          // baş
  c.beginPath(); c.moveTo(hx + 0.8 * s, hy - 0.35 * s); c.lineTo(hx + 1.95 * s, hy + 0.05 * s + bas * 0.4 * s); c.lineTo(hx + 0.8 * s, hy + 0.35 * s); c.closePath(); c.fill();   // gaga
  c.fillStyle = G; c.globalAlpha *= 0.55; c.beginPath(); c.ellipse(hx - 0.55 * s, hy + 0.35 * s, 0.6 * s, 0.85 * s, 0.3, 0, TAU); c.fill(); c.globalAlpha /= 0.55;   // gri ense
  c.restore();
}

let lastDt = 0;
// v154: gece arada bir yıldız kayması (20–45 sn'de bir, ~0,9 sn): üst gökte çapraz, ince parlak iz; azaltılmış harekette yok. Deneme: ?kayan=1 (3 sn'de bir)
const KAYAN_Q = /[?&]kayan=1/.test(location.search);
let kayan = null, kayanBekle = KAYAN_Q ? 2 : 20 + Math.random() * 25;
function yildizKaymasi() {
  if (azHareket || geceA < 0.6) return;
  if (!kayan) {
    kayanBekle -= lastDt; if (kayanBekle > 0) return;
    kayanBekle = KAYAN_Q ? 3 : 20 + Math.random() * 25;
    const sol = Math.random() < 0.5, lo = Math.max(0, -ix / iw), hi = Math.min(1, (W - ix) / iw);
    kayan = { t: 0, m: rnd(0.7, 1.1), u0: sol ? rnd(lo + 0.05, 0.45) : rnd(0.55, hi - 0.05), v0: rnd(0.04, 0.2), dx: (sol ? 1 : -1) * rnd(0.28, 0.42), dy: rnd(0.07, 0.13) };
  }
  const k = kayan; k.t += lastDt; const p = k.t / k.m;
  if (p >= 1) { kayan = null; return; }
  const e = p * (2 - p), x = PX(k.u0 + k.dx * e), y = PY(k.v0) + k.dy * iw * e, kuy = 0.16 * iw * Math.sin(Math.min(1, p * 1.6) * Math.PI / 2) * (1 - p * 0.5);
  const ang = Math.atan2(k.dy * iw, k.dx * iw), tx = x - Math.cos(ang) * kuy, ty = y - Math.sin(ang) * kuy, al = geceA * Math.sin(Math.PI * Math.min(1, p * 1.15));
  const g = c.createLinearGradient(tx, ty, x, y); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,250,235,' + (0.9 * al).toFixed(3) + ')');
  c.globalAlpha = 1; c.strokeStyle = g; c.lineWidth = Math.max(1.2, iw * 0.0032); c.lineCap = 'round';
  c.beginPath(); c.moveTo(tx, ty); c.lineTo(x, y); c.stroke();
  c.globalAlpha = al; { const R = Math.max(3, iw * 0.012); c.drawImage(starS, x - R, y - R, 2 * R, 2 * R); }
}
function gokyuzu() {
  // ay + seyrek, hafif parlayan yıldızlar + kapı ışığı (geceA: 0..1 geçiş)
  if (geceA < 0.01) return;
  if (SUALTI) denizanalari(lastDt); else yildizKaymasi();
  const q = Math.max(0.8, Math.min(1.5, iw / 460));
  if (!boyaliGece()) { c.globalAlpha = geceA * (azHareket ? 0.8 : 0.72 + 0.12 * Math.sin(T * TAU / 9)); const R = iw * 0.2; c.drawImage(moonS, PX(0.8) - R, PY(0.158) - R, 2 * R, 2 * R); }
  const pb = boyaliGece();
  for (const s of stars) {
    const tw = azHareket ? 0.8 : 0.55 + 0.45 * Math.sin(T * s.sp + s.ph), R = s.r * 2.6 * q;
    c.globalAlpha = geceA * s.a * (0.35 + 0.65 * tw) * (pb ? 0.7 : 1); c.drawImage(starS, PX(s.u) - R, PY(s.v) - R, 2 * R, 2 * R);
  }
  c.globalAlpha = geceA * (azHareket ? 0.5 : 0.4 + 0.1 * Math.sin(T * TAU / 7)) * (pb ? 0.55 : 1); if (!(VG && VG.kapi === false)) { const R = iw * 0.16; c.drawImage(doorS, PX(0.5) - R, PY(VG ? 0.5 : 0.532) - R, 2 * R, 2 * R); }
}

// ---- v167 Atlantis: denizanaları (gece), kabarcıklar ----
// Boyalı denizanalarının çevresi yavaşça nabız gibi parlar; ayrıca 3 canlı denizanası yanlarda (binanın önünü kapatmadan) yavaşça yükselir.
let jel = null, kab = [], kabBekle = 0;
function yeniJel(ilk) {
  const sol = Math.random() < 0.5, lo = Math.max(0.02, -ix / iw + 0.02), hi = Math.min(0.98, (W - ix) / iw - 0.02);
  const u = sol ? rnd(lo, Math.max(lo + 0.02, 0.24)) : rnd(Math.min(hi - 0.02, 0.76), hi);
  return { u, v: ilk ? rnd(0.3, 0.58) : rnd(0.6, 0.66), s: rnd(0.75, 1.15), ph: rnd(0, TAU), f: rnd(0.55, 0.8), sw: rnd(0, TAU), a: 0, t: ilk ? 3 : 0 };
}
function jelCiz(x, y, w, h, nb, al) {
  // çan: yarım elips kubbe (nabızla daralıp uzar), alt kenar dalgalı; 4 dokunaç geriye doğru kıvrılır
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = al * 0.55; { const R = w * 2.6; c.drawImage(jelG, x - R, y - R * 0.8, 2 * R, 2 * R); }
  const g = c.createLinearGradient(0, y - h, 0, y + h * 0.15); g.addColorStop(0, 'rgba(190,255,255,0.55)'); g.addColorStop(1, 'rgba(90,210,255,0.18)');
  c.globalAlpha = al; c.fillStyle = g;
  c.beginPath(); c.moveTo(x - w, y); c.bezierCurveTo(x - w, y - h * 1.25, x + w, y - h * 1.25, x + w, y);
  c.quadraticCurveTo(x + w * 0.5, y + h * 0.16, x, y + h * 0.04); c.quadraticCurveTo(x - w * 0.5, y + h * 0.16, x - w, y); c.fill();
  c.strokeStyle = 'rgba(200,255,255,0.7)'; c.lineWidth = Math.max(0.8, w * 0.08); c.stroke();
  c.lineWidth = Math.max(0.6, w * 0.06); c.strokeStyle = 'rgba(140,235,255,0.5)'; c.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const ox = (i - 1.5) / 1.5 * w * 0.6, L = h * (2.2 + 0.4 * Math.sin(i * 1.7)), q = Math.sin(T * 1.6 + i + nb) * w * 0.35;
    c.globalAlpha = al * 0.8; c.beginPath(); c.moveTo(x + ox, y + h * 0.05);
    c.bezierCurveTo(x + ox + q, y + L * 0.35, x + ox - q, y + L * 0.7, x + ox + q * 0.5, y + L); c.stroke();
  }
  c.globalCompositeOperation = 'source-over';
}
function denizanalari(dt) {
  const ga = geceA, q = iw / 1438;
  // boyalı olanlar: hale nabzı
  if (VG && VG.denizanasi) {
    c.globalCompositeOperation = 'lighter';
    VG.denizanasi.forEach(([x, y], i) => {
      c.globalAlpha = ga * (azHareket ? 0.35 : 0.22 + 0.2 * (0.5 + 0.5 * Math.sin(T * 1.3 + i * 2.1)));
      const R = 95 * q; c.drawImage(jelG, PX(x / 1438) - R, PY(y / 2576) - R, 2 * R, 2 * R);
    });
    c.globalCompositeOperation = 'source-over';
  }
  if (azHareket) return;
  if (!jel) jel = Array.from({ length: AZ ? 2 : 3 }, () => yeniJel(true));
  for (let i = 0; i < jel.length; i++) {
    const j = jel[i]; j.t += dt;
    const nb = Math.sin(T * TAU * j.f * 0.5 + j.ph), it = Math.max(0, nb);   // kasılma anında itiş
    j.v -= (0.0035 + 0.011 * it) * dt; j.u += Math.sin(T * 0.21 + j.sw) * 0.0022 * dt;
    j.a = Math.min(1, j.t / 3) * Math.min(1, Math.max(0, (j.v - 0.22) / 0.08));
    if (j.v < 0.22) { jel[i] = yeniJel(false); continue; }
    const w = 15 * q * j.s * (1 - 0.12 * nb), h = 13 * q * j.s * (1 + 0.1 * nb);
    jelCiz(PX(j.u), PY(j.v), w, h, nb, ga * j.a * 0.85);
  }
}
function kabarciklar(dt) {
  if (azHareket) return;
  kabBekle -= dt;
  if (kabBekle <= 0 && kab.length < 14) {
    kabBekle = rnd(0.5, 1.4);
    const lo = Math.max(0, -ix / iw), hi = Math.min(1, (W - ix) / iw), u = rnd(lo, hi), n = Math.random() < 0.3 ? 3 : 1;
    for (let i = 0; i < n; i++) kab.push({ u: u + rnd(-0.01, 0.01), v: rnd(0.66, 0.8) + i * 0.012, r: rnd(1.3, 3.2), ph: rnd(0, TAU), vy: rnd(0.018, 0.03), a: 0 });
  }
  const al = 0.55 * (1 - geceA) + 0.3 * geceA;
  c.lineWidth = 1;
  for (let i = kab.length - 1; i >= 0; i--) {
    const b = kab[i]; b.v -= b.vy * dt * (1 + 0.2 * Math.sin(T * 3 + b.ph)); b.u += Math.sin(T * 2.4 + b.ph) * 0.006 * dt;
    b.a = Math.min(1, b.a + dt * 2);
    if (b.v < 0.2) { kab.splice(i, 1); continue; }
    const x = PX(b.u), y = PY(b.v), r = b.r * Math.max(0.9, iw / 460), sol = Math.min(1, (b.v - 0.2) / 0.08);
    c.globalAlpha = al * b.a * sol; c.strokeStyle = geceA > 0.5 ? 'rgba(170,230,255,0.9)' : 'rgba(235,252,255,0.95)';
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
    c.globalAlpha *= 0.8; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x - r * 0.35, y - r * 0.35, r * 0.3, 0, TAU); c.fill();
  }
}
// v167 balık (yandan siluet): gövde damla, kuyruk yüzgeci sallanır; yon +1 sağa
function balik(x, y, s, kuy, yon) {
  c.save(); c.translate(x, y); c.scale(yon, 1);
  c.beginPath(); c.moveTo(6 * s, 0); c.quadraticCurveTo(2 * s, -2.6 * s, -3.5 * s, -0.6 * s); c.lineTo(-3.5 * s, 0.6 * s); c.quadraticCurveTo(2 * s, 2.6 * s, 6 * s, 0); c.fill();
  c.beginPath(); c.moveTo(-3 * s, 0); c.lineTo(-7 * s, (-2.4 + kuy) * s); c.lineTo(-6.2 * s, kuy * 0.5 * s); c.lineTo(-7 * s, (2.4 + kuy) * s); c.closePath(); c.fill();
  c.restore();
}

// ---- Boyalı mangallarda canlı ateş ----
// Kaynak-piksel (1438x2576) ölçüleri: cx = kâse merkezi, y0 = ağız çizgisinin tepesi (alev bunun ARKASINDAN yükselir),
// kok = alevlerin taban çizgisi, hw = ağız yarı genişliği, sag = ağız uçlarının kenar sarkması
const MANGAL = {
  yaz: { cx: [253.6, 1185], y0: 1387, kok: 1392, hw: 56, sag: 7, h: 78, stil: 'isik' },   // v266: Capitolium gecesi, merdiven yanındaki bloklarda (eski: [193,1246], 1349, 1354, 78, 9, 120)
  bbl: { cx: [546.9, 891.3], y0: 1526, kok: 1531, hw: 23, sag: 3, h: 62, ol: 0.4, dumansiz: true },   // v306 Babylon: İştar Kapısı'nın iki yanındaki tunç ateş kâseleri (korlar ve ışık görselde)
  kis: { cx: [192, 1248], y0: 1336, kok: 1330, hw: 78, sag: 5, h: 120 },
  efs: { cx: [515, 921], y0: 1468, kok: 1472, hw: 18, sag: 3, h: 46, ol: 0.32, stil: 'damla', dumansiz: true },   // v190: büyük Celsus gecesi (v157: eski küçük Celsus)
  atl: { cx: [422.9, 1019.0], y0: 1343, kok: 1347, hw: 26, sag: 4, h: 52, ol: 0.35, stil: 'damla', dumansiz: true, renk: 'mavi' },   // v167 Atlantis: kabuk kapısının iki yanındaki kandiller, mavi alev
};
// v135: arkadaki denizde (GECE.deniz) hafif dalga ışıltısı (gündüz güneş, gece ay ışığı). Görsel koordinatı (1080x1935 çerçeve, u = x/1080, v = y/1935).
// Ucuz: ~14 kısa ışık çizgisi, deniz çokgenine kırpılır; azaltılmış harekette yok.
const DENIZ = VG && VG.deniz ? VG.deniz.map(([x, y]) => [x / 1080, y / 1935]) : null;
let dalga = null;
// v137: ilk sürüm telefonda görünmüyordu (çizgiler ~4 px, 0,8 px kalınlık). Ekran pikseliyle boyutlanır, sayısı ve hareketi arttı.
function deniz(dt) {
  if (!DENIZ || azHareket) return;
  if (!dalga) dalga = Array.from({ length: 26 }, () => ({ u: rnd(55, 240) / 1080, v: rnd(1044, 1093) / 1935, l: rnd(3.5, 8), ph: rnd(0, TAU), sp: rnd(1.6, 3.2), vx: rnd(2.5, 7) }));
  const gun = 1 - geceA;
  c.save(); c.beginPath(); DENIZ.forEach(([u, v], i) => (i ? c.lineTo(PX(u), PY(v)) : c.moveTo(PX(u), PY(v)))); c.closePath(); c.clip();
  c.lineCap = 'round'; c.lineWidth = 1.4;
  const u0 = 52 / 1080, u1 = 244 / 1080;
  for (const d of dalga) {
    d.u += d.vx * dt / iw; if (d.u > u1) { d.u = u0; d.v = rnd(1044, 1093) / 1935; }
    const tw = Math.max(0, Math.sin(T * d.sp + d.ph)), x = PX(d.u), y = PY(d.v), L = d.l * (0.55 + 0.45 * tw);
    c.globalAlpha = tw * (0.85 * gun + 0.8 * geceA);
    c.strokeStyle = geceA > 0.5 ? '#d8e6ff' : '#ffffff';
    c.beginPath(); c.moveTo(x - L, y + 0.6); c.quadraticCurveTo(x, y - 1.6, x + L, y + 0.6); c.stroke();
  }
  c.restore();
}
const gur = (t, f, p) => Math.sin(t * f + p) * 0.6 + Math.sin(t * f * 2.31 + p * 1.7 + 1.3) * 0.4;   // ~-1..1 yumuşak gürültü
function mangalKur() {
  bra = [0, 1].map((i) => ({
    i, k: 0.9, ks: 0.9, sp: 0, ayr: rnd(0.4, 1.2), dum: rnd(0.2, 0.8), parc: [], dumanlar: [], ayrik: [],
    dil: [[-0.42, 0.8, 0.3], [-0.02, 1, 0.34], [0.4, 0.72, 0.28], [-0.74, 0.3, 0.17], [-0.24, 0.42, 0.16], [0.2, 0.38, 0.17], [0.7, 0.3, 0.16]].map(([ox, hh, w], j) => ({
      ox, hh, w, f1: rnd(2.4, 4.4), f2: rnd(3.5, 6.5), f3: rnd(1.6, 3.4), p: [rnd(0, TAU), rnd(0, TAU), rnd(0, TAU)], j, big: j < 3, as: rnd(-0.35, 0.35), wv: rnd(0.25, 0.5),
    })),
  }));
}
mangalKur();

function damla(x, y, w, h, lean) {   // kopan alev dili: yuvarlak alt, sivri uç
  c.beginPath(); c.moveTo(x - w, y);
  c.bezierCurveTo(x - w * 1.1, y - h * 0.35, x + lean * 0.3 - w * 0.4, y - h * 0.7, x + lean, y - h);
  c.bezierCurveTo(x + lean * 0.4 + w * 0.5, y - h * 0.65, x + w * 1.1, y - h * 0.35, x + w, y);
  c.bezierCurveTo(x + w * 0.7, y + h * 0.18, x - w * 0.7, y + h * 0.18, x - w, y); c.closePath();
}
function alev(x, y, w, h, lean, wv, ph, as) {   // dalgalı (S-kıvrımlı) kenarlı, asimetrik uçlu dil: örneklenmiş profil + yumuşak eğriler
  const N = 7, L = [], R = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, e = t * t, cx = x + lean * e + Math.sin(t * 5.2 + ph) * wv * w * t * (1.1 - t * 0.4);
    const hwid = w * Math.pow(Math.max(0, 1 - t), 0.85) * (1 + 0.22 * Math.sin(t * 7 + ph * 1.3)) * (1 + Math.sin(t * 3 + 1) * 0.1) * (t < 0.14 ? 0.85 + t * 1.07 : 1);
    L.push(cx - hwid * (1 - as * 0.3), y - h * t); R.push(cx + hwid * (1 + as * 0.3), y - h * t);
  }
  c.beginPath(); c.moveTo(L[0], L[1]);
  for (let i = 1; i < N; i++) c.quadraticCurveTo(L[i * 2], L[i * 2 + 1], (L[i * 2] + L[i * 2 + 2]) / 2, (L[i * 2 + 1] + L[i * 2 + 3]) / 2);
  c.lineTo(L[N * 2], L[N * 2 + 1]);   // uç
  for (let i = N - 1; i >= 1; i--) c.quadraticCurveTo(R[i * 2], R[i * 2 + 1], (R[i * 2] + R[i * 2 - 2]) / 2, (R[i * 2 + 1] + R[i * 2 - 1]) / 2);
  c.lineTo(R[0], R[1]); c.closePath();
}
const ALEV_RENK = ['#c8301a', '#f2711c', '#ffc13a', '#fff1b8'];
const ALEV_MAVI = ['#2a5fd0', '#4f9cf0', '#a8dcff', '#eef9ff'];   // v167 Atlantis kandili
// alev katman gradyanları (taban -> uç): dış, orta, iç çekirdek, kenar çizgisi
const ALEV_GR = [
  [[0, 'rgba(214,52,22,0.9)'], [0.45, 'rgba(236,98,26,0.6)'], [1, 'rgba(255,150,40,0)']],
  [[0, 'rgba(255,150,36,0.95)'], [0.5, 'rgba(255,190,70,0.7)'], [0.9, 'rgba(255,210,100,0)']],
  [[0, 'rgba(255,246,196,1)'], [0.5, 'rgba(255,226,130,0.7)'], [1, 'rgba(255,200,90,0)']],
  [[0, 'rgba(70,16,8,0.5)'], [0.6, 'rgba(110,26,10,0.22)'], [1, 'rgba(110,26,10,0)']],
];
const ALEV_GR_MAVI = [
  [[0, 'rgba(40,90,220,0.9)'], [0.45, 'rgba(70,140,240,0.6)'], [1, 'rgba(120,190,255,0)']],
  [[0, 'rgba(110,180,255,0.95)'], [0.5, 'rgba(150,210,255,0.7)'], [0.9, 'rgba(190,230,255,0)']],
  [[0, 'rgba(240,252,255,1)'], [0.5, 'rgba(200,236,255,0.7)'], [1, 'rgba(160,215,255,0)']],
  [[0, 'rgba(10,30,90,0.5)'], [0.6, 'rgba(20,50,120,0.22)'], [1, 'rgba(20,50,120,0)']],
];

// ---- v178 Petra: kese mumları ----
// Işık görselde sabit; burada her kesenin üstünde küçük sıcak hale, iki sinüs + yavaş sönme ile titrer (kare başına ~54 drawImage, gradyan yok).
const mumG = radial(64, [[0, 'rgba(255,214,150,0.9)'], [0.35, 'rgba(255,170,90,0.32)'], [1, 'rgba(255,140,60,0)']]);
const MUMF = VG && VG.mum ? VG.mum.map(() => [rnd(5, 9), rnd(0, TAU), rnd(11, 16), rnd(0, TAU), rnd(0.25, 0.6)]) : null;
// v182 göğe yükselen zerreler: rastgele bir mumdan doğan küçük altın kıvılcım ağır ağır yükselir, hafif sallanır, göğe karışırken söner
let zer = [], zerBekle = 0;
const zerS = radial(32, [[0, 'rgba(255,244,210,1)'], [0.22, 'rgba(255,196,110,0.85)'], [0.55, 'rgba(255,150,60,0.25)'], [1, 'rgba(255,130,40,0)']]);
function zerreler(dt, q, ga) {
  if (azHareket || !dt) return;
  const N = AZ ? 12 : 22;
  zerBekle -= dt;
  if (zer.length < N && zerBekle <= 0) {
    const [x, y, w] = VG.mum[(Math.random() * VG.mum.length) | 0];
    zer.push({ u: (x + rnd(-0.2, 0.2) * w) / 1438, v: (y - w * 0.4) / 2576, hiz: rnd(0.010, 0.022), sw: rnd(0, TAU), sf: rnd(0.4, 0.9), r: rnd(1.2, 2.4), t: 0, omur: rnd(9, 16) });
    zerBekle = rnd(0.15, 0.5);
  }
  for (let i = zer.length - 1; i >= 0; i--) {
    const z = zer[i]; z.t += dt; z.v -= z.hiz * dt; z.u += Math.sin(T * z.sf + z.sw) * 0.0009 * dt;
    const p = z.t / z.omur;
    if (p >= 1 || z.v < 0.12) { zer.splice(i, 1); continue; }
    const a = Math.min(1, z.t / 1.2) * (1 - p) * (0.6 + 0.4 * Math.sin(T * 3.1 + z.sw));
    c.globalAlpha = ga * Math.min(1, a * 1.1); const R = z.r * q * 9;
    c.drawImage(zerS, PX(z.u) - R, PY(z.v) - R, 2 * R, 2 * R);
  }
}
function mumlar(dt) {
  const q = iw / 1438, ga = geceA;
  c.globalCompositeOperation = 'lighter';
  VG.mum.forEach(([x, y, w], i) => {
    const f = MUMF[i], tit = azHareket ? 0.5 : 0.5 + 0.28 * Math.sin(T * f[0] + f[1]) + 0.14 * Math.sin(T * f[2] + f[3]) + 0.08 * Math.sin(T * f[4]);
    c.globalAlpha = ga * (0.16 + 0.22 * tit);
    const R = w * 1.25 * q, X = PX(x / 1438), Y = PY(y / 2576);
    c.drawImage(mumG, X - R, Y - R * 0.9, 2 * R, 2 * R);
  });
  if (VG.zerre !== false) zerreler(dt, q, ga);
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
// ---- v234 Constantinopolis: erguvan yaprakları ----
// Sağdaki ağacın dallarından (u,v) seyrek yaprak kopar, salınıp dönerek sola süzülür, mermere yaklaşınca söner. Kare başına en çok 8 küçük elips.
const YAPRAK = !!(GUNDUZ[VIPM] || {}).yaprak;
let yap = [], yapBekle = 1;
function yapraklar(dt) {
  if (!YAPRAK || azHareket || !dt) return;
  yapBekle -= dt;
  if (yap.length < (AZ ? 4 : 8) && yapBekle <= 0) {
    yap.push({ u: rnd(0.76, 0.93), v: rnd(0.55, 0.62), yer: rnd(0.69, 0.725), hu: rnd(0.012, 0.034), hv: rnd(0.011, 0.018), f: rnd(1.1, 1.9), p: rnd(0, TAU), d: rnd(0.8, 2), b: rnd(0.85, 1.25), t: 0, k: Math.random() < 0.5 });
    yapBekle = rnd(0.7, 2.4);
  }
  for (let i = yap.length - 1; i >= 0; i--) {
    const y = yap[i], es = Math.sin(y.t * y.f + y.p); y.t += dt;
    y.u -= (y.hu + es * 0.012) * dt; y.v += y.hv * (1 + 0.45 * es) * dt;
    if (y.v >= y.yer) { yap.splice(i, 1); continue; }
    const R = iw * 0.0058 * y.b, al = Math.min(1, y.t * 1.5, (y.yer - y.v) / 0.012);
    c.globalAlpha = al * (0.95 - 0.35 * geceA); c.fillStyle = geceA > 0.5 ? (y.k ? '#b5629f' : '#96498a') : y.k ? '#e27fbd' : '#c9569f';
    c.beginPath(); c.ellipse(PX(y.u), PY(y.v), R, R * (0.3 + 0.35 * Math.abs(Math.cos(y.t * y.d))), y.p + es * 0.9, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
}
// ---- v256 Petra: deve (TASLAK) ----
// Gündüz, kürsü ile Manastır cephesi arasındaki kum şeridinden tek bir deve ağır ağır geçer (~50 sn), sonra 20–40 sn ara. Yandan, rahvan yürüyüş
// (aynı yandaki ön ve arka bacak birlikte). Heykellerin arkasından geçer: menu-ptr-heykel.png (1438 genişlik, y 1640–1860) heykel siluetini deveden siler.
const DEVE = !!(GUNDUZ[VIPM] || {}).deve, DEVE_Q = /[?&]deve=([\d.]+)/.exec(location.search);
let deveS = null, deveBekle = DEVE_Q ? 0 : rnd(4, 12);
const deveMaske = DEVE ? Object.assign(new Image(), { src: 'img/menu-ptr-heykel.png' }) : null;
function deveCiz(x, y, s, ph, yon) {
  const K = '#3A2A24', A = '#C99E6E', U = '#A47B4F', L1 = 6.2, L2 = 6.6, w = TAU * 0;
  // bacak: kalça (hx, hy), faz; ön bacakta diz öne, arkada geri bükülür
  const bacak = (hx, hy, f, on) => {
    const sn = Math.sin(f), cs = Math.cos(f), th = 0.26 * sn, kb = Math.max(0, cs) * 0.7;   // cs > 0: bacak öne savruluyor (havada)
    const t2 = on ? th - kb : th - kb * 0.55;
    const kx = hx + Math.sin(th) * L1, ky = hy + Math.cos(th) * L1, fx = kx + Math.sin(t2) * L2, fy = ky + Math.cos(t2) * L2;
    return [kx, ky, fx, fy];
  };
  const P = [[-6, -12.6, ph, 0], [5.2, -12.6, ph, 1], [-6, -12.6, ph + Math.PI, 0], [5.2, -12.6, ph + Math.PI, 1]].map(([hx, hy, f, on]) => [hx, hy, ...bacak(hx, hy, f, on)]);
  const dip = Math.max(...P.map((b) => b[5]));   // en alttaki ayak yere değsin
  c.save(); c.translate(x, y); c.scale(yon * s, s); c.translate(0, -dip);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const bac = (b, renk) => {   // kalın üst bacak (kalçadan dize), ince alt bacak
    const yol = (w1, w2) => { c.lineWidth = w1; c.beginPath(); c.moveTo(b[0], b[1] - 1.2); c.lineTo(b[2], b[3]); c.stroke(); c.lineWidth = w2; c.beginPath(); c.moveTo(b[2], b[3]); c.lineTo(b[4], b[5]); c.stroke(); };
    c.strokeStyle = K; yol(3.1, 1.9); c.strokeStyle = renk; yol(2.3, 1.1); };
  bac(P[2], U); bac(P[3], U);   // uzak yandaki bacaklar
  bac(P[0], A); bac(P[1], A);   // yakın yandaki bacaklar (üst uçlarını gövde örter)
  const govde = () => { c.beginPath();
    c.moveTo(-8.6, -14.4); c.quadraticCurveTo(-8.4, -18.2, -5, -18.6); c.quadraticCurveTo(-1.6, -24.6, 2.6, -18.6);   // sırt ve tek hörgüç
    c.quadraticCurveTo(5.6, -18, 7, -16.6); c.quadraticCurveTo(9.4, -15.6, 10.6, -17.8); c.quadraticCurveTo(11.2, -20.6, 12.2, -21.6);   // boyun: önce aşağı, sonra yukarı kıvrılır
    c.quadraticCurveTo(13.6, -22.4, 14.9, -21.4); c.lineTo(15.2, -20.4); c.quadraticCurveTo(13.8, -19.8, 12.9, -19.9);   // baş, burun
    c.quadraticCurveTo(12.9, -15.4, 10.2, -13.2); c.quadraticCurveTo(8.6, -12.4, 6.4, -12.2);   // boğaz, göğüs
    c.quadraticCurveTo(0, -11.2, -6.6, -12.2); c.quadraticCurveTo(-8.6, -12.6, -8.6, -14.4); c.closePath(); };
  govde(); c.strokeStyle = K; c.lineWidth = 0.9; c.stroke(); c.fillStyle = A; c.fill();
  c.strokeStyle = K; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-8.4, -15.2); c.quadraticCurveTo(-9.6, -13.4, -9.1, -11.2); c.stroke();   // kuyruk
  c.fillStyle = K; c.beginPath(); c.arc(13.7, -21.2, 0.35, 0, TAU); c.fill();   // göz
  c.beginPath(); c.moveTo(12.9, -21.9); c.lineTo(12.5, -22.9); c.lineTo(13.3, -22.2); c.fill();   // kulak
  c.restore();
}
function deve(dt, gd) {
  if (!DEVE || azHareket || !dt || gd < 0.05) return;
  if (!deveS) { deveBekle -= dt; if (deveBekle > 0) return; const sol = DEVE_Q ? true : Math.random() < 0.5; deveS = { dir: sol ? 1 : -1, t: 0, sure: DEVE_Q ? +DEVE_Q[1] || 50 : rnd(45, 55), ph: rnd(0, TAU) }; }
  const d = deveS; d.t += dt; const p = d.t / d.sure;
  if (p > 1) { deveS = null; deveBekle = rnd(20, 40); return; }
  const u = d.dir > 0 ? -0.06 + 1.12 * p : 1.06 - 1.12 * p, v = 1772 / 2576, s = iw / 1438 * 1.75;   // ~40 px boy (1438 kaynakta)
  const hiz = 1.12 * iw / d.sure / s;   // birim/sn
  d.ph += dt * hiz / 13.5 * TAU;        // adım boyu ~13,5 birim: ayak kaymasın
  c.globalAlpha = gd; deveCiz(PX(u), PY(v), s, d.ph, d.dir); c.globalAlpha = 1;
  if (deveMaske && deveMaske.complete && deveMaske.naturalWidth) {   // heykellerin önünde kalmasın
    c.globalCompositeOperation = 'destination-out'; c.drawImage(deveMaske, PX(0), PY(1640 / 2576), iw, 220 / 2576 * H); c.globalCompositeOperation = 'source-over';
  }
}
// ---- v301 Alexandria: Pharos ateşi, deniz pırıltısı, yelkenli ----
// Ölçüler 1438x2576 görsel pikseli. Fener odası merkez (719, 731), açıklık y 708–752; ön su y 1604–1698; ufuk y 1506
const FENER = !!(GUNDUZ[VIPM] || {}).fener;
let pir = null, feDum = [], feBek = 0, gemiS = null, gemiBekle = 3;
// yük gemisi (corbita): yuvarlak karinalı gövde, kuğu boynu kıç, tek direkte kare ana yelken, başta küçük artemon yelkeni
function gemiCiz(X, Y, k, yon, sal) {
  c.save(); c.translate(X, Y); c.scale(yon * k, k); c.rotate(sal);
  const K = '#2E211E';
  c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = K; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(-2, -9); c.lineTo(-2, -56); c.moveTo(22, -9); c.lineTo(31, -27); c.moveTo(-2, -55); c.lineTo(-31, -13); c.moveTo(-2, -55); c.lineTo(28, -12); c.stroke();   // direk, artemon direği, halatlar
  c.fillStyle = '#F3E8D2'; c.beginPath(); c.moveTo(-21, -50); c.lineTo(19, -50); c.quadraticCurveTo(26, -33, 20, -17); c.quadraticCurveTo(-1, -12, -19, -17); c.quadraticCurveTo(-14, -33, -21, -50); c.closePath(); c.fill(); c.stroke();
  c.save(); c.clip(); c.fillStyle = '#B4402F'; c.fillRect(-24, -37, 52, 6); c.fillStyle = 'rgba(120,84,60,0.22)'; c.fillRect(-24, -52, 12, 40); c.restore();
  c.fillStyle = '#EADBBE'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(23, -27); c.lineTo(36, -25); c.quadraticCurveTo(38, -19, 34, -14); c.lineTo(23, -15); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#7A4A30'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-36, -12); c.quadraticCurveTo(-41, -20, -36, -24); c.quadraticCurveTo(-33, -22, -33, -15); c.quadraticCurveTo(0, -7, 37, -14); c.quadraticCurveTo(34, -2, 24, 0); c.lineTo(-24, 0); c.quadraticCurveTo(-34, -3, -36, -12); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = '#E0B45A'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-33, -10); c.quadraticCurveTo(0, -3, 34, -9); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-32, 1.5); c.lineTo(-10, 1.5); c.moveTo(0, 1.5); c.lineTo(30, 1.5); c.stroke();
  c.restore();
}
// ---- v308 Yasak Şehir: iki tunç kaptan ince tütsü dumanı (gece daha soluk)
const dumG = TUTSU ? radial(64, [[0, 'rgba(255,255,255,0.9)'], [0.45, 'rgba(250,250,255,0.4)'], [1, 'rgba(245,245,255,0)']]) : null;
const dumK = TUTSU ? radial(64, [[0, 'rgba(122,120,128,0.72)'], [0.5, 'rgba(128,126,134,0.36)'], [1, 'rgba(132,130,138,0)']]) : null;
function tutsu(gd) {
  if (!TUTSU) return;
  const n = AZ ? 6 : 14, al = 0.95 * gd + 0.42 * geceA;
  for (const [u, f] of [[0.2878, 0], [0.7129, 0.5]]) for (let i = 0; i < n; i++) {
    const p = (T * 0.075 + i / n + f) % 1, a = Math.min(1, p * 30) * Math.pow(1 - p, 1.3) * al; if (a < 0.008) continue;
    const r = iw * (0.0075 + 0.027 * p), x = PX(u) + iw * (Math.sin(T * 0.7 - p * 6.5 + f * 9) * 0.013 * p + 0.028 * p * p), y = PY(0.6135 - 0.125 * p);
    c.globalAlpha = Math.min(1, a); c.drawImage(geceA > 0.5 ? dumG : dumK, x - r, y - r * 1.7, 2 * r, 3.4 * r);
  }
  c.globalAlpha = 1;
}
// ---- v308 yıldızlardan ejderha (gece; Gök Ejderi, Çin göğünün doğu takımyıldızı). Çizgiler kullanıcının çizdirdiği ejderhadan noktaya çevrildi (EJC: 1288x552 alanda çizgi dizileri, iki harf = bir sayı).
// v312 (kullanıcı fikri): ejderhanın yıldızları gece gökte HEP durur, sıradan yıldızların arasında kırpışır. Ejderha gelmeden önce yalnız onlar biraz parlar, sonra gövde üzerlerinde belirir; gidince yine sıradan yıldız olurlar. Yıldızlar arasında çizgi yok
const EJY = [[138,237],[191,273],[253,274],[326,231],[394,236],[451,303],[515,330],[571,317],[627,249],[702,221],[775,251],[841,333],[903,369],[971,330],[940,222],[995,175],[1054,186],[967,105],[1089,175],[1197,240],[476,363],[428,362],[396,402],[576,381],[626,402],[832,388],[812,438],[1009,388],[1063,375]];
const EJC = 'BKCvBMCv.BKCvBKCxBLCx.BLCxBPC5BUDKBXDSBdDZBpDhBqDjBrDmBoDnBiDmBWDfBSDe.BLCxBMCv.BMCvBXC1BhDDBnDIBuDLB0DLB1DKB2DHBuC9BsC5BsC0.BSDeBSDhBbDtBiD1BqD4B5D5B9D7B_D9B-D_B8EABwD_BtEABsEC.BsC0B1C7B_C_CEDDCIDHCMDRCQDTCSDSCSDNCNDA.BsECB7EKCDENCKEOCZELCgEL.CCDrB-DhB-DfB_DeCDDfCIDiCZDwCmD5CtD8CxD9.CLD1CfEICgEL.CNDACRDBCaDKCdDQCeDfChDjCjDkClDiCmDZ.CgELCkEMCzEVC-EaDKEeDUEgDqEiEDEe.CmDZCpDbCsDgCtDmCtDyCxD9.CxD9C1EADCEFDNEHDWEH.DWEHDeEIDpEHD1EED_EAEOD4ExDgFEDXFQDTFcDRFvDRGCDVGTDdGcDjGvD0HPEaHdEmHvEuH8EwIHEwIZEsIhEoItEhI1EaI_EQJXD1JlDoJ0DcJ9DXKRDNKiDIKwDGLJDGLdDKLqDOL4DVMIDfMYDsMlD6NMEtNbE9NnFGNyFMN9FPOKFQOWFNOeFJOkFBOnE5OnEtOmEnOZEDOWD2OWDkOZDVOfDIOpC6OzCxO_Cp.DWEHDdECDdD8DfD6DjD6DzD-D5D9D9D7D_D5D_D2D9DyD-DwEIDuERDuEYDrEbDpEcDmEbDjEYDfEZDdEjDZExDZE3DXE5DVE6DSE2DM.EDEeEHEeEHEd.EDEeEDEcEEEbEHEb.EHEbEHEd.EHEbEZETE0EDFHD6FSD2FaD1FjD1FvD3F_D-GKEGGXEUGnEsG1E-G-FGHJFP.EHEdEMEcEaEXE7EHFLEAFXD-FkD-FsEAF5EFGIERGTEeGkE4GtFEHAFX.E2DME5DKE-DJFFDJFVDMFaDMFcDJFbDC.FbDCFeDBFjDBFrDFF1DMF8DOGADMGBDIGADDGDDCGJDFGODKGWDXGaDbGeDcGhDbGiDU.FwF_FzF-F0F6.FwF_FqF-FqF8FvF5F0F6.FwF_FxGEF5GLF7GRF8GhF5GtF0G1F1G4.F0F6F4F6F6F7GBGFGEGGGHGFGMGBGYFrGZFn.F1G4F6G6F7G9.F1G4F0G7FxG-FxG_F2HAF7G9.F7G9F_G8GBG6GDGuGEGsGGGr.GGGrGLG1GKG-GNHB.GGGrGGGnGIGj.GLHLGPHKGSHIGUHFGUHB.GLHLGNHB.GNHBGRG_GUHB.GRGjGRGpGTGt.GTGtGVGtGVGu.GTGtGTGv.GTGvGVGu.GTGvGYG8GXHAGUHB.GVGuGbGxGfG5GjG6.GYGfGaGiGdGl.GZFnGbFmGfFeGjFaGoFYGvFY.GZFnGWFkGTFfGTFdGWFaGVFTGWFMGZFMGcFSGfFTGhFTGgFNGhFMGpFPGuFTGvFY.GdGlGgGpGpGwGqG2.GdGlGgGkGkGlGqGpGvGo.GiDUGlDVGpDZGsDfGvDqGzDwG2DxG6DwG8Do.GjG6GlG9GlHCGmHDGoHCGqG_GqG2.GjG6GmG3GqG2.GvFYG2FaG8FZHAFX.GvGoGvGlGwGjGxGj.GvGoG1Gt.GxGjGzGkG1GmG2GqG1Gt.GxGjGwGfGuGdGlGcGcGZGZGWGYGRGaGMGgGGGyF3G1F1G5F1HMF5HfF5HrF2H6FuH9Ft.G8DoHADqHDDxHFD7HFECHHEIHLELHOEMHQEKHSEFHTEEHVEGHaEOHcEZHgEgHkEiHpEiHrEeHqEYHsEYHyEbH8EnIBEpIGEpIIEoIJEkIIEfIJEdIPEdIcEhIiEhIlEgInEdIoEaImEXIjEUIjESIsEOI6ELI9EJI_EGJAECI_D_I7D9I3D8.HAFXHGFUHJFSHJFP.HJFPHMFOHRFIHWFF.H9FtIAFuIRFuIrFp.H9FtH-FqIGFiIKFg.IKFgIVFfIkFbIvFXI5FS.IKFgIOFV.IdGRIfGR.IdGRIdGPIeGP.IeGPIlGLInGIImGFIhGEIiGBIoF9IuF8.IeGPIfGR.IfGRIoGSIwGQIwGRIwGV.IrFpI6Fj.IrFpIvFyIvF5IuF8.IuF8IuGDIxGHI1GKI-GN.IwGVI0GVI4GTI-GN.I3D8I5D4I_D0JTDuJZDrJbDmJaDiJXDgJQDf.I-GNJEGNJQGPJbGSJhGVJiGYJhGcJXGiJXGkJYGn.JAFOJRFBJ6EXKMEJKbEBKmD9KyD7LED7LPD-LbECLpEKL0ETMEElMaFEMqFYMyFhNEFw.JCFfJaFP.JQDfJRDdJWDZJfDVJyDUJ4DSJ6DQJ7DMJ5DJJ1DG.JYGnJcGoJeGr.JYGnJXGqJXGuJbGy.JaFPKBEmKTEWKiEOKqELK2EJLDEJLPEMLaEQLlEXLuEfL9EvMgFfMnFnMqFp.JaFPJcFXJcFcJZFoJRF1JRF3JTF5JpGGJuGHJ1GHJ7GGJ-GEKDF_KJF3KQF2.JbGyJbGzJdGzJdGx.JbGyJdGx.JdGxJdGsJeGr.JeGrJjGqJpGiJxGfJ_GgKJGhKQGmKWGm.J1DGJ3DDJ-DBKHDBKXDEKeDDKhDBKhC8KgC5KcCz.KAGLKIGK.KBGVKJGW.KIGKKNGJKZGFKcGGKeGJ.KIGKKLGEKSGBKTF8.KJGWKLGYKTGYKXGaKZGbKaGg.KJGWKLGUKRGSKaGSKdGQ.KQF2KYF2KbF4KcF7.KQF2KQF4KSF8KTF8.KTF8KcF7.KWGmKbGrKdGqKdGlKaGg.KWGmKXGiKaGg.KcCzKgCxKpCyKwC1K9C-LFDALIC_LKC9LJCzLNCyLSC0LYC4LmDFLrDHLvDGLxDELwC5.KdGQKnGS.KdGQKdGKKeGJ.KeGJKhGKKkGMKnGS.LwC5L2C7L8DAMBDHMHDUMMDZMQDaMTDZMVDUMVDP.MBGuMKGt.MBGuMCGrMEGpMIGmMMGm.MKGtMNGxMUGzMcG4MeHAMkHIMnHTMnHcMqHf.MKGtMMGm.MMGmMPGkMSGkMcGrMgGsMjGqMnGjMrGJ.MVDPMaDSMeDZMhDfMjDsMnDzMqD1MuD0MvDzMxDuMyDuM1DwM6D8M6EFM7ELM_ERNDETNGESNJEPNKEINMEINOEJNREPNTEZNTEoNXEvNaExNdEwNfEuNhEo.MgFuMmFyMrFy.MgFuMfFwMfF0MlF8MkF-MgF-.MgF-MhGBMkGFMoGIMrGJ.MnHoMrHoMuHmMxHg.MnHoMqHf.MqFpMrFy.MqFpMqFmMsFm.MqHfMuHeMxHg.MrGJMuGDMwF8MyF3M2FzM8Fx.MsFmMwFpM5FtM7FvM8Fx.MwHLM0HMM8HSNBHbNHHd.MwHLM1HaM0HeMxHg.M6HBM9HFNBHH.M8FxNCFxNEFw.NBHHNJHINQHMNVHL.NBHHNDHLNNHSNOHVNOHZ.NEFwNKFvNaFmNhFk.NHHdNJHaNOHZ.NHHdNIHmNKHmNNHiNOHZ.NVHLNVHINYHF.NVHLNbHRNdHQNcHKNbHHNYHF.NYHFNXHBNUG_NHG-NAG7M8G5M4GzM5GrNKGRNNGPNUGONqGR.NhEoNkEqNnEtNtE-NxFEN2FGN7FFN8FAN6E6.NqGRN9GOOOGH.NqGRNtGUN6GXODGYOZGYOvGTO5GQPHGJPLGI.N6E6N7E6N8E4.N6E6N6E4N8E4.N8E4OCE6OQFEOYFEOcFCOdE-OcE5OZE3OTE3OTE2OUEyOcEqOdElOcEhOaEeOXEdOUEeOREi.OFEEODEBODD5OHDxOODlOPDfOODcONDbOKDaOEDcODDbODDZOGDUOKDPOYDGObDBObC9OZC7OVC5OSC6.OFEEOMD_OPD_OSEBOSEJOOEZOOEgOREi.OOGHOVGHOhGFOpGCO2F8O-F3PGFvPMFnPSFc.OOGHOYF5.OQC6OSC6.OQC6OQC4ORC4.ORC4OUC0OaCwOhCuOsCtOwCrOxCpOxCmOtChOuCfOzCd.ORC4OSC6.OzCcO0Cc.OzCcOzCd.OzCdO0Cd.O0CcO9Cd.O0CcO0Cd.O0CdO4CiO_Cp.O7C5O-C6PHC6PNC8.O7C5O-C2PICxPUCv.O9CdO-CfPECgPKCgPOCe.O9CdPACbPHCa.O_CpPPCrPTCtPUCv.PACPPKCSPUCSPXCR.PACPPBCUPHCa.PCBhOyBOOwBNOuBNOtBQOuBUO3BjPABtPRB5PSB8PRB9PLB9O9B6O7B7O6B8O7B_PCCDPLCFPhCFPnCGPtCJPvCL.PHCaPMCcPOCe.PIDRPKDR.PIDRPIDPPJDP.PJDPPMDMPUDJPfDK.PJDPPKDR.PKDRPTDRPXDU.PLGIPMGFPWF9PfFx.PLGIPUGNPWGQ.POCePaCdPhCf.PPBsPfB1PnB5PrB5PsB3PsB0PoBt.PRGgPYGfPZGgPZGjPUGoPTGs.PRGgPWGQ.PTGsPgGnPnGhPpGhPpGl.PUDAPcDGPfDK.PVFTPWFAPVE1PSErPEEIPCD-PCD2PDDtPHDkPNDdPXDU.PWGQPZGRPgGXPkGZPnGZPzGW.PXCRPUCOPVCLPqCMPvCL.PXDUPbDVPiDa.PfDKPoDMPuDM.PfDnPqDmP-Dr.PfDnPhDjPqDe.PiDaPnDcPqDe.PiDaPZDgPTDnPQDvPQD5PTEEPhEgPnEuPqE4PrFAPrFQPnFl.PkFpPlFlPnFl.PnBlPrBlPyBq.PnBlPhBkPgBkPfBmPiBqPoBt.PnBlPoBt.PnFlPrFoPxF1P1F3QKF1QYFyQeFwQjFqQlFiQkFUQmFRQqFP.PpGlPsGkPvGiPzGW.PqDeP2Dd.PvCLP1CMP6CPQBCVQCCY.PvCbQBCgQFCiQGCl.PyBqP0BpP0BoPmBVPgBIPeBCPfBAPhA_PlBBPuBRP2BcP_BkQHBrQKBsQMBrQNBoQLBdQNBbQQBcQZBzQlCB.PyBqP0BwP2Bz.PzGWP-GSQVGGQcGFQfGGQhGJQfGWQhGYQkGZ.P2BzP4Bz.P2BzP2B1P3B1.P2DEQADEQEDC.P2DEP3DHP7DLQHDQ.P3B1P6B8P_B-.P3B1P4Bz.P4BzQAB1QIB5QMB8QNB_.P4D0QBDyQUDyQaDxQbDyQaD2.P4D0P-Dr.P-DVP_DYQDDaQKDbQQDbQQDdQNDj.P-DVQFDSQHDQ.P-DrQCDpQFDp.P_B-QJB-QNB_.P_B-P_CBQCCDQLCIQRCK.QCCYQJCY.QCCYP0CXPqCUPpCVPoCWPpCaPrCgPyCpP6CuQACvQGCv.QEDCP-C8P-C5QAC4QIC5.QFEXQHETQNEM.QGClQICnQICpQGCqQDCpQDCn.QJCYQKCbQQCgQRCk.QJCYQOCWQQCTQRCK.QNB_QTCBQZCH.QNDjQQDkQYDjQZDkQZDnQaDoQmDmQrDmQxDoQ2Dr.QNEMQPEMQPEL.QNEMQNEKQOEK.QOEKQTEGQaEDQxECQ4EAQ_D6RCD2RDDz.QOEKQPEL.QPELQcEHQvEHQ3EFQ_EBRID5.QRCKQWCK.QWCKQeCQ.QWCKQWCJQZCH.QZCHQhCH.QaD2QiD1QvDuQ1Dt.QhCHQuCLQyCLQ0CK.QhCHQlCB.QhCiQoCiQmCcQnCbQzCd.QhCiQiCmQmCqQsCrQyCq.QkGZQnGXQrGX.QkGZQlGcQoGeQuGf.QlCBQpCBQtCDQyCHQ0CK.QqFPQrFRQwFR.QqFPQsFMQwFKQ1FK.QrGXQsGWQtGTQrGKQuGDQ1F-Q6F5REFzRMFyRPFv.QrGXQuGf.QvDWQxDVQyDTQ0DNQ0DI.QvDWQvDa.QvDWQrDRQrDNQvDIQyDHQ0DI.QvDaQwDa.QvDaQsDaQoDYQlDVQjDQQjDMQmDGQqDDQvDBQyDBREDHRQDI.QwDaQxDaQxDZQ2DY.QwDaQzDdRHDm.QwFRQxFXQuFeQwFl.QwFRQ1FK.QwFlQ0FhQ7FUQ-FTRCFT.QyCqQ8CnRGCq.QyCqQzCuQ1CzQ4C0Q9C2RCC1RFCzRHCwRGCq.QzCdQzCZQ0CZQ_Ce.Q0CKQ7CKRBCMRHCPRRCXRSCWRTCU.Q0DIQ4DJQ_DM.Q0FvQ6Fs.Q1DtQ3Dt.Q1DtQ2Dr.Q2DYQ8DSQ_DM.Q2DYRIDg.Q2DrQ3DrQ3Dt.Q3DtQ8DuRDDz.Q6FsQ8FsQ8Fr.Q6FsQ6FqQ7Fq.Q7FqQ-FjRFFdRGFY.Q7FqQ8Fr.Q8FrRAFqRJFlRMFlROFo.Q_DMRHDO.RCCaRJCfRLCjRKCoRJCpRGCq.RCFTRJFRROFUROFWRGFY.RCFTRCFVRGFY.RDDzRGDvRHDm.RHDORMDO.RHDORHDRRKDRRLDS.RHDmRIDmRIDg.RIDgRLDS.RID5RJD1RMDv.RID5RLD-RLEERLEIRJEMRKENRPEN.RLDSRMDRRMDO.RMDORODMRQDI.RMDvRQDyRWD-RbEDRjEERuEBRyEC.RMDvRMDqRODo.RNBiRSBkRWBpRZBuRaB0.RODoRSDrRYD2RbD5.RODoRPDcRQDXRSDV.ROEXRPEWRREW.ROEXRNEURPEN.ROFoRSFoRVFqRXFtRYFx.ROFoROFuRPFv.RPFvRYFx.RQDIRbC_RkC7.RRCsRXCp.RREWRREVRTEV.RREWRSEX.RSDVRTDRRWDM.RSDVRYDaRfDjRjDlRsDmR4DkR8DlR_DoR_DqR4DpR1DqRzDs.RSEXRTEXRTEV.RSEXRTEl.RTCURWCVRdCbRdChRZCn.RTEVRZEP.RTElRVEm.RTElRTEn.RTEnRVEnRVEm.RUCeRXCn.RVEmRYEkReEZRqES.RWDMRhDPRqDO.RWDMRYDJRbDI.RXCnRZCn.RXCnRXCp.RXCpRZCp.RXDrRcDuRiDw.RZCnRZCp.RZCpRbCpReCt.RaB0RcB2RhB_RmCERwCHR8CISCCKSJCOSOCSSSCZSSCiSQCpSNCs.RaB0RZB4RcB-ReCCRjCGRqCKR_COSECQSJCUSMCZSNCeSMClSKCp.RaCyRaCxRcCwReCt.RbDIRgDERnDC.RbDIRjDKRrDJ.RbD5RfD3RiDw.RbD5RcD8RfD9RjD9RlD8.ReCtRlCsRpCu.RiDwRlDwRmDx.RlD8RuD6.RlD8RmDz.RmCzRnCxRpCwRpCu.RmDxRzDs.RmDxRmDz.RmDzRuD2.RpCuR2CsR_CnSECnSKCp.RqDORrDORrDJ.RqDORqDRRrDSRzDQ.RqESRqEURrEV.RrEVRvESRyEORyEJRyEC.RuD2RwD2RxDzRzDz.RuD2RuD6.RuD6RyD6R0D7.RyECR1EAR0D7.RzDQR1DS.RzDsRzDz.RzDzR0D1R0D7.R1DSR8DQ.R1DSR1DZR3DbR5DaR7DWR8DQ.R4CzRyC0RvC4RuC7RxC_R0DBR4DAR6C-.R6C-R6C7R7C6SDC-SHC-SLC9SNC6.R8DQR_DP.R_DPSCDPSJDL.R_DPR_DMSBDJ.SJDLSKDTSMDUSPDQSRDJ.SJDLSLDISRDJ.SKCpSLCsSNCs.SNCsSNCvSOCv.SNC6SRC5STC2.SNC6SOCv.SOCvSSCxSTC2.SRDJSSDJSSDHSTDG.STC2SdC7ScC8SYC_SbDESbDFSTDG.SYDrSYDzSdD8SiEBSrEES0ECS7D_S-D6TBDyTADpS9DiS4DeSxDbSpDbSiDeSdDj';
let ejT = -6, ejS = null, ejW = 0;
const ejN = TUTSU ? EJY.map(() => [rnd(0, TAU), rnd(1.6, 3.2)]) : null, ejG = TUTSU ? radial(64, [[0, 'rgba(255,255,255,1)'], [0.1, 'rgba(255,250,232,0.95)'], [0.24, 'rgba(255,226,160,0.4)'], [1, 'rgba(190,200,255,0)']]) : null;
function ejHazir(w) {   // gövde bir kez çizilir
  const D = AZ ? 1 : Math.max(DPR, 1.5), k = w / 1288, o = document.createElement('canvas'); o.width = Math.ceil(w * D); o.height = Math.ceil(w * D * 552 / 1288);
  const x = o.getContext('2d'); x.scale(D * k, D * k); x.lineCap = x.lineJoin = 'round';
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', z = {}; for (let i = 0; i < 64; i++) z[A[i]] = i;
  const yol = new Path2D(); for (const q of EJC.split('.')) for (let i = 0; i < q.length; i += 4) { const X = z[q[i]] * 64 + z[q[i + 1]], Y = z[q[i + 2]] * 64 + z[q[i + 3]]; i ? yol.lineTo(X, Y) : yol.moveTo(X, Y); }
  x.strokeStyle = 'rgba(120,160,255,0.16)'; x.lineWidth = 4.2 / k; x.stroke(yol); x.strokeStyle = 'rgba(214,226,255,0.8)'; x.lineWidth = 0.85 / k; x.stroke(yol);
  ejS = o; ejW = w;
}
// aradaki sıradan yıldızlar: [x, y, boy, evre, hız], ejderhanın yıldızlarıyla aynı gök parçasında (0..1)
const ejD = TUTSU ? (() => {   // birbirine ve ejderhanın yıldızlarına yapışmasın
  const L = [], uz = (x, y, a, b) => Math.hypot(x - a, (y - b) * 0.43);
  for (let k = 0, n = AZ ? 20 : 34; k < 900 && L.length < n; k++) { const x = rnd(-0.02, 1.02), y = rnd(-0.06, 1.04); if (L.every((d) => uz(x, y, d[0], d[1]) > 0.055) && EJY.every((q) => uz(x, y, q[0] / 1288, q[1] / 552) > 0.04)) L.push([x, y, rnd(0.55, 1.05), rnd(0, TAU), rnd(0.7, 2.4)]); }
  return L;
})() : null;
const ejB = TUTSU ? EJY.map(() => rnd(0.7, 1.05)) : null;
function ejder(dt) {
  if (!TUTSU) return;
  if (geceA < 0.02) { ejT = -6; ejS = null; return; }
  const e = (q) => { q = q < 0 ? 0 : q > 1 ? 1 : q; return q * q * (3 - 2 * q); };
  // 0: yıldızlar parlamaya başlar · PAR: gövde belirir · sonra kalır · CIK: gövde söner, en son yıldızlar eski hâline döner
  const PAR = 2.4, GIR = 5, KAL = 9, CIK = 4.5, SON = PAR + GIR + KAL + CIK, SUR = SON + 2.5;
  if (geceA > 0.5) { ejT += dt; if (ejT > SUR) ejT = -rnd(13, 20); }
  const w = Math.min(W * 0.94, iw * 0.8), h = w * 552 / 1288, X0 = W / 2 - w / 2, Y0 = PY(0.2835) - h / 2;
  const gor = (u) => e((ejT - PAR - u * (GIR - 1.8)) / 1.8) * (1 - e((ejT - PAR - GIR - KAL - u * (CIK - 1.8)) / 1.8));   // gövde, u: kuyruk 0, baş 1
  const par = (u) => e((ejT - u * 0.9) / 1.7) * (1 - e((ejT - SON - u * 0.6) / 1.8));   // ejderhanın yıldızlarının parlaması
  const dal = (u, g) => azHareket ? 0 : g * (Math.sin(u * 7.2 - T * 1.05) * 0.009 + Math.sin(u * 3.1 - T * 0.6) * 0.005) * w * (1 - u * 0.45);
  c.globalCompositeOperation = 'lighter';
  const yildiz = (x, y, b, par, hiz, ev) => { const tw = azHareket ? 0.8 : 0.72 + 0.28 * Math.sin(T * hiz + ev), R = iw * 0.0105 * b * (1 + 0.34 * par); c.globalAlpha = geceA * tw * (0.5 * b + 0.4 * par); c.drawImage(ejG, x - R, y - R, 2 * R, 2 * R); };
  for (const d of ejD) yildiz(X0 + d[0] * w, Y0 + d[1] * h, d[2], 0, d[4], d[3]);
  if (ejT > PAR && ejT < SON) {
    if (!ejS || ejW !== w) ejHazir(w);
    const n = AZ ? 18 : 44, sw = ejS.width, sh = ejS.height;
    for (let i = 0; i < n; i++) {
      const a = Math.round(i * sw / n), b = Math.round((i + 1) * sw / n), u = (i + 0.5) / n, g = gor(u), al = g * geceA * (0.66 + 0.08 * Math.sin(T * 1.2 - u * 5)); if (al < 0.01) continue;
      c.globalAlpha = al; c.drawImage(ejS, a, 0, b - a, sh, X0 + a / sw * w, Y0 + dal(u, g), (b - a) / sw * w, h);
    }
  } else if (ejS && ejT < 0) ejS = null;
  EJY.forEach(([x, y], i) => { const u = x / 1288; yildiz(X0 + u * w, Y0 + y / 552 * h + dal(u, gor(u)), ejB[i], par(u) * (i === 18 || i === 19 ? 1.35 : 1), ejN[i][1], ejN[i][0]); });
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
// ---- v307 Chichen Itza: ekinoks yılanı (gündüz). Sağ korkuluğa gölge düşer, yedi ışık üçgeni tepeden aşağı tek tek belirir (Kukulkan iner), sonunda taş yılan başı ışır; sonra hepsi çekilir.
// Gerçekte korkuluğun yan yüzünde, kuzeybatıdan görünür; burada karşıdan görünen yüze taşındı. Noktalar görsel oranında (u,v): [üst sol, üst sağ, alt sağ, alt sol]
const YK_ = [[0.5624, 0.3946], [0.5810, 0.3946], [0.6378, 0.6164], [0.6067, 0.6164]], YBAS = [0.6288, 0.6303];
let yilT = -3, yilBek = 0;
const yilG = radial(64, [[0, 'rgba(255,236,170,0.85)'], [0.4, 'rgba(255,206,110,0.3)'], [1, 'rgba(255,190,90,0)']]);
function yilan(dt, gd) {
  if (!YILAN) return;
  if (gd < 0.02) { yilT = -2; return; }
  yilT += dt; const SUR = 17; if (yilT > SUR) { yilT = -rnd(16, 24); return; } if (yilT < 0) return;
  const e = (q) => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); }, ac = e(yilT / 1.4) * (1 - e((yilT - SUR + 2) / 2)) * gd;
  const K = YK_.map(([u, v]) => [PX(u), PY(v)]), N = 7, t0 = 0.05, t1 = 0.95, kay = e((yilT - 1) / 12) * 0.35;   // kay: üçgenler ağır ağır aşağı süzülür
  const D = (p) => p * (0.72 + 0.28 * p), P = (yan, p) => { p = D(Math.min(1, p)); const a = yan ? K[1] : K[0], b = yan ? K[2] : K[3]; return [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p]; };
  c.beginPath(); K.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fillStyle = 'rgba(58,48,84,' + (0.42 * ac).toFixed(3) + ')'; c.fill();
  for (let i = 0; i < N; i++) {
    const g = azHareket ? 1 : e((yilT - 1.2 - i * 0.95) / 1.1); if (g <= 0) continue;
    const a = t0 + (i + kay) * (t1 - t0) / (N + 0.35), b = a + (t1 - t0) / (N + 0.35) * 0.96, A = P(0, a), B = P(0, b), q = P(1, a + (b - a) * 0.5), o = P(0, a + (b - a) * 0.5), tx = o[0] + (q[0] - o[0]) * 0.94 * g, ty = o[1] + (q[1] - o[1]) * 0.94 * g;
    c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(tx, ty); c.lineTo(B[0], B[1]); c.closePath(); c.fillStyle = 'rgba(255,232,158,' + ((0.74 + 0.08 * Math.sin(yilT * 1.8 - i * 0.8)) * ac * g).toFixed(3) + ')'; c.fill();
  }
  const b = e((yilT - 8.4) / 1.6) * ac; if (b > 0.01) { const R = iw * 0.06; c.globalAlpha = b * (0.85 + 0.15 * Math.sin(yilT * 2.4)); c.globalCompositeOperation = 'lighter'; c.drawImage(yilG, PX(YBAS[0]) - R, PY(YBAS[1]) - R, 2 * R, 2 * R); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
}
// v307 gece ormanı: ateş böcekleri ağaç diplerinde ve çimende; her biri kendi ritminde yanar söner, ağır ağır dolaşır
const ATB = YILAN ? Array.from({ length: AZ ? 16 : 26 }, (_, i) => { const sol = i % 2, ar = i % 5 < 2; return { u: sol ? rnd(0.05, ar ? 0.14 : 0.3) : 1 - rnd(0.05, ar ? 0.14 : 0.3), v: ar ? rnd(0.53, 0.6) : rnd(0.625, 0.71), p: rnd(0, TAU), q: rnd(0, TAU), s: rnd(0.16, 0.3), y: rnd(0.55, 0.95), r: rnd(0.8, 1.2) }; }) : null;
const atbG = YILAN ? radial(48, [[0, 'rgba(246,255,190,1)'], [0.12, 'rgba(214,255,110,0.9)'], [0.35, 'rgba(160,230,70,0.26)'], [1, 'rgba(130,210,60,0)']]) : null;
function orman(dt) {
  if (!ATB || geceA < 0.02) return;
  c.globalCompositeOperation = 'lighter';
  for (const b of ATB) {
    const n = Math.max(0, Math.sin(T * b.y + b.p)), a = azHareket ? 0.6 : n * n; if (a < 0.02) continue;
    const X = PX(b.u + Math.sin(T * b.s + b.q) * 0.022), Y = PY(b.v + Math.sin(T * b.s * 1.7 + b.p) * 0.008), R = iw * 0.021 * b.r; c.globalAlpha = a * geceA; c.drawImage(atbG, X - R, Y - R, 2 * R, 2 * R);
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
function fener(dt, gd) {
  if (!FENER) return;
  const q = iw / 1438, X0 = PX(0.5), YF = PY(731 / 2576), f = 0.5 + 0.5 * gur(T, 5.3, 0.7), fs = 0.5 + 0.5 * gur(T, 1.7, 2.1);
  if (window.__menuSu) window.__menuSu.ciz(T, f, geceA);   // v302: dalgalanan deniz
  // yelkenli: ufukta, kalenin ardından geçer (yalnız gündüz; kale duvarlarının arası kırpılır)
  if (!gemiS) { gemiBekle -= dt; if (gemiBekle <= 0 && gd > 0.5) { const lo = Math.max(0, -ix / iw), hi = Math.min(1, (W - ix) / iw); gemiS = { yon: Math.random() < 0.5 ? 1 : -1, t: 0, sure: rnd(62, 80), lo: lo - 0.04, hi: hi + 0.04, ph: rnd(0, TAU), k: rnd(0.98, 1.12) }; } }
  else {
    const g = gemiS; g.t += dt; const p = g.t / g.sure;
    if (p > 1) { gemiS = null; gemiBekle = rnd(14, 30); }
    else if (gd > 0.02) {
      const u = g.yon > 0 ? g.lo + (g.hi - g.lo) * p : g.hi - (g.hi - g.lo) * p, x = u * 1438;
      if (x < 412 || x > 1026) {
        c.save(); c.beginPath(); c.rect(PX(-0.1), PY(1400 / 2576), PX(357 / 1438) - PX(-0.1), 140 * q); c.rect(PX(1081 / 1438), PY(1400 / 2576), iw, 140 * q); c.clip();
        c.globalAlpha = gd * 0.96; gemiCiz(PX(u), PY((1524 + Math.sin(T * 0.9 + g.ph) * 0.9) / 2576), g.k * q, g.yon, Math.sin(T * 0.8 + g.ph) * 0.02); c.restore(); c.globalAlpha = 1;
      }
    }
  }
  // su pırıltısı: gündüz beyaz; gece ateşin yansıma yolunda altın, ateşle birlikte titrer
  if (!pir) pir = Array.from({ length: AZ ? 9 : 16 }, (_, i) => ({ g: i % 2, u: 0, v: rnd(0, 1), l: rnd(7, 18), ph: rnd(0, TAU), sp: rnd(0.9, 1.9), k: -1 }));
  c.lineCap = 'round';
  for (const d of pir) {
    const a = T * d.sp + d.ph, n = Math.floor(a / Math.PI);
    if (n !== d.k) { d.k = n; d.v = rnd(0, 1); d.u = d.g ? rnd(-1, 1) * (26 + 44 * d.v) / 1438 + 0.5 : rnd(300, 1180) / 1438; }
    const tw = Math.sin(a - n * Math.PI), al = tw * tw * (d.g ? gd * 0.32 + geceA * (0.34 + 0.4 * f) : gd * 0.5 + geceA * 0.16); if (al < 0.02) continue;
    const x = PX(d.u), y = PY((1608 + d.v * 88) / 2576), L = d.l * (0.7 + 0.5 * d.v) * (0.5 + 0.5 * tw) * q;
    c.globalAlpha = al; c.strokeStyle = geceA > 0.5 ? (d.g ? '#ffcf78' : '#9fc0ee') : '#ffffff'; c.lineWidth = Math.max(0.8, (1.6 + d.v * 1.4) * q);
    c.beginPath(); c.moveTo(x - L, y); c.quadraticCurveTo(x, y - 1.2 * q, x + L, y); c.stroke();
  }
  // duman: gündüz ateş dumanla haber verir; fener odasından ince, rüzgârla yana süzülen duman
  feBek -= dt; if (feBek <= 0 && feDum.length < (AZ ? 5 : 8)) { feBek = AZ ? rnd(1.2, 1.7) : rnd(0.7, 1.1); feDum.push({ t: 0, m: rnd(5.5, 7.5), x: rnd(-9, 9), r: rnd(9, 13), w: rnd(0.8, 1.2) }); }
  for (let i = feDum.length - 1; i >= 0; i--) {
    const d = feDum[i]; d.t += dt; const p = d.t / d.m; if (p >= 1) { feDum.splice(i, 1); continue; }
    const x = 719 + (d.x >= 0 ? 24 : -24) + d.x + 120 * p * p * d.w + Math.sin(d.t * 1.1 + d.x) * 5 * p, y = 716 - 150 * p * (1.15 - 0.3 * p), R = d.r * (0.8 + 2.6 * p) * q;
    c.globalAlpha = Math.sin(Math.PI * Math.min(1, p * 1.25 + 0.02)) * (gd * 0.17 + geceA * 0.13); if (c.globalAlpha > 0.004) c.drawImage(smokeS, PX(x / 1438) - R, PY(y / 2576) - R, 2 * R, 2 * R);
  }
  // ateş: gündüz sütunların arasında küçük alev, gece parlak alev + titreyen hale
  const guc = gd * 0.75 + geceA, YT = PY(753 / 2576);
  c.save(); c.beginPath(); c.rect(X0 - 25 * q, PY(704 / 2576), 50 * q, 50 * q); c.clip();
  for (const [ox, w, h, p0] of [[-15, 8, 25, 1.3], [15, 8, 24, 4.2], [0, 13, 37, 0]]) {
    const hh = h * (0.86 + 0.2 * gur(T, 4.1 + p0 * 0.3, p0)) * q, ln = gur(T, 2.6, p0 + 1) * 3 * q, ph = T * 1.1 + p0;
    c.globalAlpha = guc * 0.85; c.fillStyle = '#ff8a24'; alev(X0 + ox * q, YT, w * q, hh, ln, 0.35, ph, 0.1); c.fill();
    c.globalAlpha = guc * 0.95; c.fillStyle = '#ffd257'; alev(X0 + ox * q, YT, w * 0.62 * q, hh * 0.74, ln * 0.8, 0.35, ph + 0.8, 0.1); c.fill();
    c.fillStyle = '#fff6cf'; alev(X0 + ox * q, YT, w * 0.3 * q, hh * 0.45, ln * 0.5, 0, ph, 0); c.fill();
  }
  c.restore();
  c.globalCompositeOperation = 'lighter';
  if (geceA > 0.02) { let R = (150 + 16 * fs) * q; c.globalAlpha = geceA * (0.22 + 0.2 * f); c.drawImage(fireG, X0 - R, YF - R, 2 * R, 2 * R); R = (300 + 30 * fs) * q; c.globalAlpha = geceA * (0.1 + 0.08 * fs); c.drawImage(fireG, X0 - R, YF - R, 2 * R, 2 * R);
    R = 74 * q; c.globalAlpha = geceA * (0.12 + 0.14 * f); c.drawImage(fireG, X0 - R, PY(1650 / 2576) - R * 0.7, 2 * R, 1.4 * R); }
  else { const R = 46 * q; c.globalAlpha = 0.2 + 0.14 * f; c.drawImage(fireG, X0 - R, YF - R, 2 * R, 2 * R); }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}
function ates(dt) {
  if (geceA < 0.01 || MANGALSIZ) return;
  if (VG && VG.mum) return mumlar(dt);   // v178 Petra: mangal yok, kese mumları
  if (VG && !VG.mangal) return;   // Segovia: canlı alev yok
  const P = VG ? MANGAL[VG.mangal] : MANGAL[kisMi ? 'kis' : 'yaz'], S = iw / 1438, ga = geceA, lw = Math.max(0.9, iw * 0.0024) * (P.ol ? 0.6 : 1), hw = P.hw * S, ol = P.ol || 1, So = S * ol;
  const MV = P.renk === 'mavi', FG = MV ? fireM : fireG, AR = MV ? ALEV_MAVI : ALEV_RENK;   // v167 mavi kandil (Atlantis)
  const wind = azHareket ? 0 : Math.sin(T * 0.37) * 0.5 + Math.sin(T * 0.13 + 2) * 0.5;
  for (const b of bra) {
    const X = PX(P.cx[b.i] / 1438), Y0 = P.y0 / 2576 * H, YK = P.kok / 2576 * H, sag = P.sag * S;
    if (X < -iw * 0.3 || X > W + iw * 0.3) continue;
    // alev boyları (gürültüyle) ve genel parlaklık k
    let ksum = 0;
    for (const d of b.dil) {
      if (azHareket) { d.hn = 1; d.wn = 1; d.ln = 0; } else {
        d.hn = 0.8 + 0.3 * gur(T, d.f1, d.p[0]) + 0.1 * gur(T, d.f2 * 1.4, d.p[1]); d.wn = 0.92 + 0.14 * gur(T, d.f2, d.p[1]); d.ln = gur(T, d.f3, d.p[2]) * 0.34 + wind * 0.12 + d.ox * 0.28;
      }
      if (d.big) ksum += d.hn * d.hh;
    }
    const kh = azHareket ? 0.9 : Math.max(0.55, Math.min(1.3, ksum / 2.5 * 1.1));
    b.k += (kh - b.k) * Math.min(1, dt * 14); b.ks += (b.k - b.ks) * Math.min(1, dt * 4);
    const k = azHareket ? 0.85 : b.k, ka = azHareket ? 0.85 : 0.55 + 0.6 * b.ks * 0.7 + 0.35 * (b.k - b.ks);
    const fh = P.h * S, tepeY = YK - fh * 0.9;
    // -- ışık: bölgeye sıcak, çok yumuşak halo + duvar / heykel / basamak aydınlanması + kâse kenar ışığı
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = ga * ka * 0.62 * (kisMi ? 0.9 : 0.95); { const R = iw * 0.24 * ol; c.drawImage(FG, X - R, tepeY + fh * 0.3 - R, 2 * R, 2 * R); }
    c.globalAlpha = ga * ka * 0.55; { const R = iw * 0.13 * ol; c.drawImage(FG, X - R * 1.7, YK + 150 * So - R * 0.8, 3.4 * R, 1.6 * R); }   // duvar taşları / yaslanmış basamaklar
    c.globalAlpha = ga * ka * 0.5; { const R = iw * 0.08 * ol; c.drawImage(FG, X - R, YK + 40 * So - R, 2 * R, 2 * R); }                       // kâse gövdesi
    {   // ince sıcak kenar ışığı
      c.globalAlpha = ga * (0.2 + 0.35 * ka * 0.7); c.strokeStyle = MV ? '#7cc4ff' : '#ff9a3c'; c.lineWidth = Math.max(1.2, lw * 1.2);
      c.beginPath(); c.moveTo(X - hw, Y0 + sag); c.quadraticCurveTo(X, Y0 - sag, X + hw, Y0 + sag); c.stroke();
    }
    c.globalCompositeOperation = 'source-over';
    // -- duman: çok soluk, koyu yarı saydam öbekler
    if (!azHareket) {
      if (!P.dumansiz) b.dum -= dt; if (b.dum <= 0 && b.dumanlar.length < 5) { b.dum = P.duman ? (Math.random() < 0.4 ? rnd(0.5, 0.9) : rnd(4, 9)) : rnd(0.9, 1.6); /* v153: meşalede duman ara sıra, bir iki öbek */ b.dumanlar.push({ x: X + rnd(-0.2, 0.2) * hw, y: tepeY, t: 0, m: rnd(3.2, 4.8), ph: rnd(0, TAU), r: rnd(0.55, 0.8) }); }
      for (let i = b.dumanlar.length - 1; i >= 0; i--) {
        const d = b.dumanlar[i]; d.t += dt; if (d.t > d.m) { b.dumanlar.splice(i, 1); continue; }
        const p = d.t / d.m, dk = P.duman ? P.duman * 0.8 : 1; d.y -= 20 * So * dk * dt * (1 + p); d.x += (Math.sin(T * 0.7 + d.ph) * 9 + wind * 8) * So * dk * dt;
        const R = (22 + 46 * p) * So * d.r * 1.5 * (P.duman || 1); c.globalAlpha = ga * 0.34 * (P.duman ? 1.5 : 1) * Math.min(1, p * 6) * (1 - p) * (1 - p); c.drawImage(smokeS, d.x - R, d.y - R, 2 * R, 2 * R);
      }
    }
    // v152 alev biçimi (MANGAL.*.stil ya da deneme için ?alev=): 'coklu' = çok dilli (klasik mangallar), 'damla' = tek, uzun ve yumuşak dil,
    // 'isik' = alev çizilmez; resimdeki boyalı alevin üstünde titreşen ışık + kıvılcım
    const STIL = ALEV_Q || P.stil || 'coklu';
    if (STIL === 'isik') {
      c.globalCompositeOperation = 'lighter';
      const fl = 0.75 + 0.25 * Math.sin(T * 9.1 + b.i * 2) * Math.sin(T * 5.3 + b.i) + 0.1 * Math.sin(T * 17 + b.i * 3);
      c.globalAlpha = ga * 0.55 * fl; { const R = hw * 2.2; c.drawImage(FG, X - R, YK - fh * 0.45 - R * 1.2, 2 * R, 2.4 * R); }
      c.globalAlpha = ga * 0.35 * fl; { const R = hw * 1.1; c.drawImage(FG, X - R + Math.sin(T * 3.1 + b.i) * hw * 0.08, YK - fh * 0.35 - R, 2 * R, 2 * R); }
      c.globalCompositeOperation = 'source-over';
    } else {
    c.save();
    c.beginPath(); c.moveTo(X - hw * 2, Y0 - 500 * S); c.lineTo(X + hw * 2, Y0 - 500 * S); c.lineTo(X + hw * 2, Y0 + sag); c.lineTo(X + hw, Y0 + sag);
    c.quadraticCurveTo(X, Y0 - sag, X - hw, Y0 + sag); c.lineTo(X - hw * 2, Y0 + sag); c.closePath(); c.clip();
    c.globalAlpha = ga; c.lineJoin = 'round';
    const gy = YK - fh * 1.15;   // taban->uç gradyanları (karede bir kez)
    const GR = MV ? ALEV_GR_MAVI : ALEV_GR, gr = (y1, k) => { const g = c.createLinearGradient(0, YK, 0, y1); for (const [o, col] of GR[k]) g.addColorStop(o, col); return g; };
    let g1 = gr(gy, 0), g2 = gr(gy, 1), g3 = gr(YK - fh * 0.8, 2), go = gr(gy, 3);
    const sira = STIL === 'damla' ? [1] : P.ol ? (AZ ? [0, 2, 1] : [3, 6, 0, 2, 1]) : [3, 6, 4, 5, 0, 2, 1];   // küçük dipteki diller + dış büyükler önce, ortadaki en önde
    for (const j of sira) {
      const d = b.dil[j], x = X + d.ox * hw, w = d.w * hw * d.wn * (STIL === 'damla' ? 1.5 : 1), h = fh * d.hh * d.hn * (0.9 + 0.16 * (k - 0.9)), ln = d.ln * h, ph = d.p[1] + T * 0.9, wv = d.wv * (0.7 + 0.5 * d.wn);
      d.tx = x + ln; d.ty = YK - h;
      // dış katman: tüylü (3 ölçek üst üste), yarı saydam; ince, kısmi koyu-kırmızı çizgi
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = g1;
      if (!(P.ol && AZ)) { c.globalAlpha = ga * 0.38; alev(x, YK, w * 1.35, h * 1.1, ln * 1.1, wv, ph, d.as); c.fill();
      c.globalAlpha = ga * 0.55; alev(x, YK, w * 1.15, h * 1.04, ln * 1.04, wv, ph, d.as); c.fill(); }   // v306: küçük kâsede J8'de tek katman
      c.globalAlpha = ga * 0.95; alev(x, YK, w, h, ln, wv, ph, d.as); c.fill();
      c.globalAlpha = ga * 0.8; c.strokeStyle = go; c.lineWidth = lw * 0.75; c.stroke();
      c.fillStyle = g2; c.globalAlpha = ga; alev(x, YK, w * 0.68, h * 0.8, ln * 0.85, wv * 1.2, ph + 0.8, d.as); c.fill();
      c.globalCompositeOperation = 'lighter'; c.fillStyle = g3;
      c.globalAlpha = ga * 0.9; alev(x, YK, w * 0.36, h * 0.52, ln * 0.65, wv * 1.4, ph + 1.6, d.as); c.fill();
      c.globalAlpha = ga * (d.big ? 0.6 : 0.3); alev(x, YK, w * 0.16, h * 0.28, ln * 0.5, 0, ph, 0); c.fill();
    }
    c.globalCompositeOperation = 'source-over';
    // kopan dil: ara sıra bir uç yukarı sıçrayıp sönerek uçar
    if (!azHareket) {
      b.ayr -= dt; if (b.ayr <= 0 && b.ayrik.length < 3) { b.ayr = rnd(0.7, 1.8); const d = b.dil[STIL === 'damla' ? 1 : (Math.random() * 3) | 0]; b.ayrik.push({ x: d.tx, y: d.ty + 6 * So, w: d.w * hw * 0.55, h: fh * rnd(0.2, 0.3), t: 0, m: rnd(0.45, 0.8), lean: rnd(-0.3, 0.3) }); }
      for (let i = b.ayrik.length - 1; i >= 0; i--) {
        const d = b.ayrik[i]; d.t += dt; if (d.t > d.m) { b.ayrik.splice(i, 1); continue; }
        const p = d.t / d.m; d.y -= (95 - 40 * p) * So * dt; d.x += (d.lean * 30 + wind * 14) * So * dt;
        const sc = 1 - 0.5 * p, al = (1 - p) * (1 - p * 0.3);
        c.globalAlpha = ga * al; damla(d.x, d.y, d.w * sc, d.h * sc * (1 + p * 0.4), d.lean * d.h); c.fillStyle = p < 0.4 ? AR[1] : AR[0]; c.fill();
        damla(d.x, d.y, d.w * sc * 0.45, d.h * sc * 0.6, d.lean * d.h * 0.5); c.fillStyle = AR[2]; c.globalAlpha = ga * al * (1 - p); c.fill();
      }
    }
    c.restore();
    }
    // -- kıvılcım / köz: parlak, yükselirken soğur
    if (!azHareket) {
      b.sp -= dt; if (b.sp <= 0 && b.parc.length < 8) { b.sp = rnd(0.25, 0.65); b.parc.push({ x: X + rnd(-0.4, 0.4) * hw, y: YK - fh * rnd(0.2, 0.6), vy: rnd(45, 100) * So, vx: rnd(-6, 8) * So, t: 0, m: rnd(1.1, 2.4) * (P.ol ? 0.6 : 1), ph: rnd(0, TAU), sw: rnd(8, 20) * So, r: rnd(0.55, 1.05) }); }
      c.globalCompositeOperation = 'lighter';
      for (let i = b.parc.length - 1; i >= 0; i--) {
        const d = b.parc[i]; d.t += dt; if (d.t > d.m) { b.parc.splice(i, 1); continue; }
        const p = d.t / d.m; d.y -= d.vy * dt * (1 - 0.35 * p); d.x += (d.vx + Math.cos(T * 3.2 + d.ph) * d.sw) * dt;
        const r = d.r * Math.max(0.8, S * 2.1) * (P.ol ? 0.75 : 1) * (1 - 0.45 * p);
        c.globalAlpha = ga * (p < 0.12 ? p / 0.12 : 1) * (1 - p * p); c.fillStyle = MV ? (p < 0.3 ? '#e6f6ff' : p < 0.62 ? '#8fd0ff' : '#3f86e8') : (p < 0.3 ? '#fff0b0' : p < 0.62 ? '#ffb23a' : '#e2501c');
        c.beginPath(); c.arc(d.x, d.y, r, 0, TAU); c.fill();
        c.globalAlpha *= 0.25; c.beginPath(); c.arc(d.x, d.y, r * 2.2, 0, TAU); c.fill();
      }
    }
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}

function isik(gA, a, gB, b) {
  if (document.documentElement.classList.contains('pis2')) { if (cvI.style.display !== 'none') cvI.style.display = 'none'; return; }   // v89: ışık menü zemin tuvalinde
  if (gA === iG && Math.abs(a - iA) < 0.012 && Math.abs(b - iB) < 0.012) return;
  iG = gA; iA = a; iB = b;
  ci.setTransform(DPRI, 0, 0, DPRI, 0, 0); ci.clearRect(0, 0, W, H); ci.globalCompositeOperation = 'lighter';
  ci.globalAlpha = a; { const R = iw * 0.62; ci.drawImage(gA, PX(0.02) - R, PY(0.5) - R, 2 * R, 2 * R); }
  ci.globalAlpha = b; { const R = iw * 0.5; ci.drawImage(gB, PX(0.5) - R, PY(0.44) - R, 2 * R, 2 * R); }
  ci.globalAlpha = 1; ci.globalCompositeOperation = 'source-over';
}
function ciz(dt) {
  T += dt; lastDt = dt;
  if (geceA !== geceH) geceA = azHareket ? geceH : geceA < geceH ? Math.min(geceH, geceA + dt / 2) : Math.max(geceH, geceA - dt / 2);
  const gm = 1 - 0.85 * geceA, gd = 1 - geceA;
  c.clearRect(0, 0, W, H);
  // Güneş ışığı nefesi: ~10 sn döngü, küçük genlik
  const br = 0.5 + 0.5 * Math.sin(T * TAU / 10.5), br2 = 0.5 + 0.5 * Math.sin(T * TAU / 8.3 + 1.7);
  c.globalCompositeOperation = 'lighter';
  if (kisMi) return ciz_kis(dt, br, br2, gm);
  const a1 = azHareket ? 0.55 : 0.4 + 0.3 * br, a2 = azHareket ? 0.5 : 0.35 + 0.3 * br2;
  isik(glowA, a1 * 0.5 * gm, glowB, a2 * 0.32 * gm);
  gokyuzu();
  if (azHareket) { c.globalAlpha = 1; for (const m of motes) { c.globalAlpha = 0.25 * (m.ff ? Math.max(gd, geceA * 0.6) : gd); const R = m.r * 4; c.drawImage(dotS, PX(m.u) - R, PY(m.v) - R, 2 * R, 2 * R); } ates(0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; return; }
  // Işık zerreleri
  for (const m of motes) {
    const ff = m.ff ? Math.max(gd, geceA * (boyaliGece() ? 0.45 : 0.7)) : gd; if (ff < 0.02) continue;
    m.u += (m.vx + Math.sin(T * 0.23 + m.dx) * 0.0025) * dt; m.v += (m.vy + Math.cos(T * 0.19 + m.dy) * 0.0018) * dt;
    if (m.v < 0.26) { m.v = 0.76; m.u = rnd(0, 1); } else if (m.v > 0.78) m.v = 0.3;
    if (m.u < -0.05) m.u = 1.05; else if (m.u > 1.05) m.u = -0.05;
    const tw = 0.5 + 0.5 * Math.sin(T * m.sp + m.ph), R = m.r * 4;
    c.globalAlpha = ff * m.a * (0.12 + 0.34 * tw) * (m.v < 0.34 ? (m.v - 0.26) / 0.08 : 1);
    // heykellerin (sol/sağ) yüz-gövde bölgesinde zerre sönük kalsın
    const hk = Math.min(1, Math.max(Math.abs(m.u - 0.11), Math.abs(m.u - 0.885)) < 1 ? Math.min(Math.abs(m.u - 0.11), Math.abs(m.u - 0.885)) / 0.09 : 1) ;
    if (m.v > 0.55 && m.v < 0.72 && hk < 1) c.globalAlpha *= hk * hk;
    c.drawImage(SUALTI && m.ff && geceA > 0.5 ? plaS : dotS, PX(m.u) - R, PY(m.v) - R, 2 * R, 2 * R);
  }
  if (SUALTI) kabarciklar(dt);
  ates(dt);   // v138: Boğaz dalgası (deniz) kullanıcı isteğiyle kapalı: abartılı bulundu; işlev saklı
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  yapraklar(dt);
  deve(dt, gd);
  fener(dt, gd); yilan(dt, gd); orman(dt); tutsu(gd); ejder(dt);
  if (BEZ && window.__menuSu && (!AZ || (bezS ^= 1))) window.__menuSu.ciz(T, 0, geceA);   // J8: iki karede bir
    // v305 gölgelik bezleri
  // Kuşlar
  if (!flock && geceH) nextBird = Math.max(nextBird, 3);
  if (!flock && !geceH) { nextBird -= dt; if (nextBird <= 0) birds(); }
  if (flock) {
    const f = flock; f.t += dt; const p = f.t / f.sure;
    if (p > 1.15 && !(f.k && !f.k.bitti) || (f.kerkenez && p >= 1)) { flock = null; nextBird = f.ebabil || f.cavka ? Math.max(5, 30 - f.t) : rnd(15, 35); return; }   // ebabil, çavka: sürüler 30 sn arayla
    c.lineWidth = Math.max(1, iw * 0.0028); c.lineCap = 'round'; c.strokeStyle = 'rgba(58,42,40,0.62)';
    if (f.balik) {   // v167 balık sürüsü: koyu deniz yeşili siluetler, kuyruk sallanır, sürü dalgalanır
      c.fillStyle = 'rgba(16,58,66,0.55)';
      for (const b of f.b) {
        const pp = (f.dir > 0 ? p * 1.1 - 0.05 + b.ox : 1 - (p * 1.1 - 0.05) - b.ox);
        if (pp < -0.05 || pp > 1.05) continue;
        const v = f.y0 + b.oy + Math.sin(p * TAU * f.f + f.ph + b.ox * 9) * f.amp, edge = Math.min(1, (1.05 - pp) * 12, (pp + 0.05) * 12);
        c.globalAlpha = Math.max(0, edge) * gd; balik(PX(pp), PY(v), f.sz * b.s * (iw / 420), Math.sin(T * b.ff + b.fph) * 1.3, f.dir);
      }
      c.globalAlpha = 1; return;
    }
    if (f.ebabil) {
      for (const b of f.b) {
        const pp = (f.dir > 0 ? p * 1.35 - 0.12 + b.ox : 1 - (p * 1.35 - 0.12) - b.ox);
        if (pp < -0.08 || pp > 1.08) continue;
        const a = p * TAU * b.yf + b.gph, q = Math.max(0, Math.min(1, p)), dal = b.dal * Math.sin(Math.PI * q);
        const v = f.y0 + b.oy + Math.sin(a) * b.am + dal, egim = Math.cos(a) * 0.3 + b.dal * Math.cos(Math.PI * q) * 3;   // + = burun aşağı (iki yönde de)
        // kısa seri çırpış atakları, aralarda kanat açık süzülme
        const ck = Math.max(0, Math.min(1, (Math.sin(T * 1.9 + b.gph) + 0.1) * 3)), fl = ck * Math.sin(T * b.ff + b.fph) * 0.9 + (1 - ck) * 0.12;
        const edge = Math.min(1, (1.08 - pp) * 12, (pp + 0.08) * 12);
        c.globalAlpha = Math.max(0, edge) * gd; ebabil(PX(pp), PY(v), f.sz * b.s * (iw / 330), fl, f.dir, egim);
      }
      c.globalAlpha = 1; return;
    }
    if (f.turna) {
      for (const b of f.b) {
        const q = p * 1.5 - 0.1 + b.ox, pp = f.dir > 0 ? q : 1 - q; if (pp < -0.12 || pp > 1.12) continue;
        const suz = Math.sin(T * 0.45 + b.gph) > 0.55, fl = suz ? 0.3 : Math.sin(T * b.ff + b.fph) * 0.72 + 0.2; b.fl = b.fl === undefined ? fl : b.fl + (fl - b.fl) * Math.min(1, dt * 9);
        c.globalAlpha = gd; turna(PX(pp), PY(f.y0 + b.oy - Math.sin(q * Math.PI) * f.am), f.sz * b.s * (iw / 330), b.fl, f.dir, -Math.cos(q * Math.PI) * 0.05);
      }
      c.globalAlpha = 1; return;
    }
    if (f.ara) {
      for (const b of f.b) {
        const pp = f.dir > 0 ? p * 1.4 - 0.08 + b.ox : 1 - (p * 1.4 - 0.08) - b.ox; if (pp < -0.1 || pp > 1.1) continue;
        const yol = p * 1.4 + b.ox, v = f.y0 + b.oy - Math.sin(yol * Math.PI) * f.am + Math.sin(T * 1.1 + b.gph) * 0.002;
        c.globalAlpha = gd; ara(PX(pp), PY(v), f.sz * b.s * (iw / 330), Math.sin(T * b.ff + b.fph) * 0.78 + 0.16, f.dir, -Math.cos(yol * Math.PI) * 0.06);
      }
      c.globalAlpha = 1; return;
    }
    if (f.guvercin) {
      for (const b of f.b) {
        const pp = f.dir > 0 ? p * 1.28 - 0.06 + b.ox : 1 - (p * 1.28 - 0.06) - b.ox; if (pp < -0.08 || pp > 1.08) continue;
        const yol = p * 1.28 + b.ox, v = f.y0 + b.oy - Math.sin(yol * Math.PI) * f.am + Math.sin(T * 0.9 + b.gph) * 0.0025, egim = -Math.cos(yol * Math.PI) * 0.16;
        const suz = Math.max(0, Math.min(1, (Math.sin(T * 0.7 + b.gph) - 0.55) * 4)), fl = (1 - suz) * (Math.sin(T * b.ff + b.fph) * 0.8 + 0.2) + suz * 0.5, edge = Math.min(1, (1.08 - pp) * 12, (pp + 0.08) * 12);
        c.globalAlpha = Math.max(0, edge) * gd; guvercin(PX(pp), PY(v), f.sz * b.s * (iw / 330), fl, f.dir, egim);
      }
      c.globalAlpha = 1; return;
    }
    if (f.kerkenez) {
      const S = f.sz * (iw / 330), e = (q) => q * q * (3 - 2 * q); let u, v, fl, eg, ac;
      if (f.t < f.a) { const q = f.t / f.a, k = Math.sin(q * Math.PI / 2); u = f.u0 + (f.u1 - f.u0) * k; v = f.v0 + (f.v1 - f.v0) * e(q) + Math.sin(q * 5 + f.ph) * 0.003; ac = e(Math.max(0, q * 2 - 1)); fl = (q < 0.5 && Math.sin(f.t * 2.2 + f.ph) > 0.2 ? 0.46 : Math.sin(T * 15) * 0.7 + 0.25); eg = 0.05 + 0.45 * ac; }
      else if (f.t < f.a + f.asi) { const r = f.t - f.a; u = f.u1 + Math.sin(r * 1.1) * 0.0035 * Math.min(1, r); v = f.v1 + Math.sin(r * 1.7) * 0.0012 * Math.min(1, r); ac = 1; fl = Math.sin(T * 21) * 0.34 + 0.72; eg = 0.5; }
      else { const q = Math.min(1.1, (f.t - f.a - f.asi) / f.z); u = f.u1 + (f.u2 - f.u1) * q * q; v = f.v1 + Math.sin(Math.min(1, q * 2.2) * Math.PI) * 0.012 + (f.v2 - f.v1) * e(Math.min(1, q)); ac = Math.max(0, 1 - q * 3); fl = q < 0.35 ? 0.5 : Math.sin(T * 14) * 0.7 + 0.25; eg = 0.5 * ac - 0.2 * Math.sin(Math.min(1, q * 2.2) * Math.PI); }
      c.globalAlpha = gd; kerkenez(PX(u), PY(v), S, fl, f.dir, eg, ac); c.globalAlpha = 1; return;
    }
    if (f.cavka) {
      for (const b of f.b) {
        const pp = (f.dir > 0 ? p * 1.2 - 0.08 + b.ox : 1 - (p * 1.2 - 0.08) - b.ox);
        if (pp < -0.08 || pp > 1.08) continue;
        const a = p * TAU * b.yf + b.gph, v = f.y0 + b.oy + Math.sin(a) * b.am, egim = Math.cos(a) * 0.14;
        // çoğunlukla hızlı, düzenli çırpış; arada kısa süzülme
        const ck = Math.max(0, Math.min(1, (Math.sin(T * 0.8 + b.gph) + 0.55) * 3)), fl = ck * Math.sin(T * b.ff + b.fph) * 0.85 + (1 - ck) * 0.18;
        const edge = Math.min(1, (1.08 - pp) * 12, (pp + 0.08) * 12);
        c.globalAlpha = Math.max(0, edge) * gd; cavka(PX(pp), PY(v), f.sz * b.s * (iw / 330), fl, f.dir, egim);
      }
      const k = f.k;
      if (k && !k.bitti) {   // konan çavka: boşluktan çıkış (1,8 sn) → lentoda oturma → kalkış ve yana çıkış (3 sn)
        k.t += dt; const S = f.sz * k.s * (iw / 330), C1 = 1.8, C2 = C1 + k.otur, C3 = C2 + 3;
        if (k.t > 0 && k.t < C1) {
          const q = k.t / C1, e = q * q * (3 - 2 * q), u = k.u0 + (k.u1 - k.u0) * e, v = k.v0 + (k.v1 - k.v0) * e - Math.sin(Math.PI * q) * 0.03;
          const yon = k.u1 >= k.u0 ? 1 : -1, fl = q > 0.85 ? 0.7 : Math.sin(T * 12 + k.fph) * 0.9;
          c.globalAlpha = gd * Math.min(1, k.t * 4); cavka(PX(u), PY(v) - S * 0.4, S, fl, yon, -0.45 * (1 - e) * yon * yon);
        } else if (k.t >= C1 && k.t < C2) {
          const r = k.t - C1, bas = Math.max(0, Math.sin(r * 1.7 + k.fph)) ** 6;   // ara sıra baş eğer
          const yon = Math.sin(r * 0.45 + k.fph) > 0.6 ? -k.yon : k.yon;          // arada döner
          c.globalAlpha = gd; cavkaKonmus(PX(k.u1), PY(k.v1), S, yon, bas);
        } else if (k.t >= C2 && k.t < C3) {
          const q = (k.t - C2) / 3, u = k.u1 + k.yon * q * 0.75, v = k.v1 - 0.01 - q * 0.06 - Math.sin(q * 6) * 0.004;
          const edge = Math.min(1, (1.08 - u) * 12, (u + 0.08) * 12);
          c.globalAlpha = Math.max(0, edge) * gd; cavka(PX(u), PY(v) - S * 0.4, S, Math.sin(T * 12 + k.fph) * 0.9, k.yon, -0.25 * (1 - q));
        } else if (k.t >= C3) k.bitti = true;
      }
      c.globalAlpha = 1; return;
    }
    if (f.marti) {
      for (const b of f.b) {
        const pp = (f.dir > 0 ? p * 1.15 - 0.05 + b.ox : 1 - (p * 1.15 - 0.05) - b.ox);
        if (pp < -0.08 || pp > 1.08) continue;
        const a = p * TAU * b.yf + b.gph, v = f.y0 + b.oy + Math.sin(a) * b.am, egim = Math.cos(a) * 0.16;
        // yükselirken birkaç hızlı çırpış, sonra uzun süzülme (kanat neredeyse kıpırtısız)
        const ck = Math.max(0, Math.min(1, (Math.sin(T * 0.9 + b.gph) - 0.45) * 4)), fl = (1 - ck) * (0.5 + 0.06 * Math.sin(T * 1.1 + b.fph)) + ck * (0.22 + 0.62 * Math.sin(T * b.ff + b.fph));
        const edge = Math.min(1, (1.08 - pp) * 12, (pp + 0.08) * 12);
        c.globalAlpha = Math.max(0, edge) * gd; marti(PX(pp), PY(v), f.sz * b.s * (iw / 330), fl, f.dir, egim);
      }
      c.globalAlpha = 1; return;
    }
    if (f.leylek) {
      for (const b of f.b) {
        const pp = (f.dir > 0 ? p * 1.1 - 0.05 + b.ox : 1 - (p * 1.1 - 0.05) - b.ox);
        if (pp < -0.08 || pp > 1.08) continue;
        const u = pp, v = f.y0 + b.oy + Math.sin(p * TAU * f.f + f.ph) * f.amp;
        // çırpış ile süzülme sırayla: süzülürken kanatlar hafif yukarıda açık
        const cirp = Math.sin(T * 0.55 + b.gph) > -0.2, fl = cirp ? Math.sin(T * b.ff + b.fph) : 0.2 + 0.05 * Math.sin(T * 1.3 + b.fph);
        const edge = Math.min(1, (1.08 - pp) * 12, (pp + 0.08) * 12);
        c.globalAlpha = Math.max(0, edge) * gd * 0.95; (f.aynak ? aynak : leylek)(PX(u), PY(v), f.sz * b.s * (iw / 330), fl, f.dir);
      }
      c.globalAlpha = 1; return;
    }
    for (const b of f.b) {
      const pp = (f.dir > 0 ? p * 1.1 - 0.05 + b.ox : 1 - (p * 1.1 - 0.05) - b.ox);
      if (pp < -0.05 || pp > 1.05) continue;
      const u = pp, v = f.y0 + b.oy + Math.sin(p * TAU * f.f + f.ph) * f.amp;
      const fl = Math.sin(T * b.ff + b.fph), edge = Math.min(1, (1.05 - pp) * 12, (pp + 0.05) * 12);
      c.globalAlpha = Math.max(0, edge) * gd; kus(PX(u), PY(v), f.sz * b.s * (iw / 290), fl * 0.8 + 0.1);
    }
    c.globalAlpha = 1;
  }
}

function ciz_kis(dt, br, br2, gm) {
  const a1 = azHareket ? 0.5 : 0.35 + 0.3 * br, a2 = azHareket ? 0.45 : 0.3 + 0.3 * br2;
  isik(glowC, a1 * 0.3 * gm, glowD, a2 * 0.2 * gm);
  gokyuzu();
  if (yilMi) fisekler(dt, saat === 'gece' ? Math.max(geceA, 0.15) : saat === 'aksam' ? 0.55 : 0);
  c.globalCompositeOperation = 'source-over';
  const eritS = iw / 1438, eritR = 210 * eritS, eritY = (MANGAL.kis.kok - 110) / 2576 * H, eritX = MANGAL.kis.cx.map((u) => PX(u / 1438));
  const wind = Math.sin(T * 0.11) * 5 + Math.sin(T * 0.037 + 1) * 4 + 3;   // yavaş değişen hafif rüzgar (px/sn)
  for (const f of flakes) {
    if (!azHareket) {
      const par = 0.5 + f.k * 0.35;   // parallax: büyük = yakın = daha hızlı
      f.y += f.vy * dt; f.x += (wind * par + Math.cos(T * f.sf + f.ph) * f.sa * f.sf) * dt;
      if (f.y > H + 8) { Object.assign(f, yeniFlake(-8)); } else if (f.x > W + 12) f.x = -10; else if (f.x < -12) f.x = W + 10;
    }
    const R = f.r * 2; let fade = f.y < 30 ? Math.max(0, (f.y + 8) / 38) : 1;
    if (geceA > 0.01 && bra) for (const bx of eritX) { const d = Math.hypot(f.x - bx, (f.y - eritY) * 0.8), m = d / (eritR); if (m < 1) fade *= 1 - (1 - m) * (1 - m) * 0.9 * geceA; }   // ateşe yakın kar erir
    if (f.g) { const tw = azHareket ? 1 : 0.55 + 0.45 * Math.sin(T * 5 + f.ph * 3); c.globalCompositeOperation = 'lighter'; c.globalAlpha = f.a * fade * tw; c.drawImage(goldS, f.x - R * 1.2, f.y - R * 1.2, 2.4 * R, 2.4 * R); c.globalCompositeOperation = 'source-over'; continue; }
    c.globalAlpha = f.a * fade; c.drawImage(flakeS[f.k], f.x - R, f.y - R, 2 * R, 2 * R);
  }
  ates(dt);
  c.globalAlpha = 1;
}

function dongu(now) {
  raf = requestAnimationFrame(dongu);
  { const k = document.documentElement.classList; if (k.contains('acilis') && !k.contains('ac-net') && !k.contains('ac-hazir')) { last = 0; return; } }   // açılış perdesi arkasında çizme (v78)
  if (document.documentElement.classList.contains('gor-acik')) { last = 0; return; }   // rehberde tam ekran mekân görseli açık
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; acc += dt;
  if (acc < 1 / 30 - 0.002) return;
  const d = acc; acc = 0; ciz(d);
}
const gorunur = () => !menu.hidden && !document.hidden;
function saatBak() {
  const k = window.__lsSaat ? window.__lsSaat() : 'aksam';   // html.saat-* sınıfını da günceller
  if (k !== saat) { saat = k; geceH = k === 'gece' ? 1 : 0; if (azHareket) { geceA = geceH; if (hazir && gorunur()) ciz(0); } }
}
const KAPALI = document.documentElement.classList.contains('k-canli');   // v83 performans testi (?kapat=canli)
function guncelle() {
  if (KAPALI) { cv.style.display = cvI.style.display = 'none'; if (raf) { cancelAnimationFrame(raf); raf = 0; } return; }
  saatBak();
  if (gorunur()) {
    const k = window.__lsMevsim ? window.__lsMevsim() : false;   // tarih değiştiyse menüye dönüşte yeniden karar ver
    const y = document.documentElement.classList.contains('yilbasi');
    if (k !== kisMi || y !== yilMi) { kisMi = k; yilMi = y; hazir = false; flock = null; fw = []; fwNext = 1; }
    if (!hazir || Math.abs(menu.clientWidth - W) > 1 || Math.abs(menu.clientHeight - H) > 1) { if (!kur()) return; }
    if (azHareket) { cancelAnimationFrame(raf); raf = 0; ciz(0); return; }
    if (!raf) { last = 0; acc = 1; raf = requestAnimationFrame(dongu); }
  } else {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (AZ && menu.hidden && cv.width) { cv.width = cv.height = cvI.width = cvI.height = 0; hazir = false; }   // v110: oyunda tuvalleri bırak (menüye dönünce kur())
  }
}
nextBird = rnd(4, 9);
saat = window.__lsSaat ? window.__lsSaat() : 'aksam'; geceH = geceA = saat === 'gece' ? 1 : 0;
setInterval(() => { if (gorunur()) guncelle(); else saatBak(); }, 60000);
addEventListener('ls-saat', () => { if (gorunur()) guncelle(); else saatBak(); });   // v237: Deneme modu Gündüz/Gece düğmesi
kisMi = window.__lsMevsim ? window.__lsMevsim() : false; yilMi = document.documentElement.classList.contains('yilbasi');
new MutationObserver(guncelle).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
document.addEventListener('visibilitychange', guncelle);
addEventListener('lex-tema', guncelle);   // ayarlardan tema değişti (kar / kuş)
addEventListener('resize', () => { clearTimeout(guncelle.t); guncelle.t = setTimeout(() => { hazir = false; guncelle(); }, 150); });
// v92: menü aslanı katmanlara ayrılır (hale / arka / kuyruk / ön). Nefes, hale ve kuyruk HTML katmanlarında CSS dönüşüm ve
// opaklık animasyonu (birleştiricide, yeniden boyama yok); göz kırpma ön katmanın SVG'sinde kalır (5 sn'de bir, kısa).
// Eskiden üçü SVG içinde animasyondu ve aslan her karede baştan boyanıyordu (tablette blok düşerken takılmanın yarısı).
(function aslanKatman() {
  if (window.__lsAslan) window.__lsAslan();   // v192: seçilen adsessor görünümü (katmanlar kopyalanmadan önce)
  const kap = menu.querySelector('.mm-lion'), sym = document.getElementById('mf-aslan');
  const br = sym && sym.querySelector('.ls-br'); const eski = kap && kap.querySelector('svg');
  if (!kap || !br || !eski) return;
  const NS = 'http://www.w3.org/2000/svg', ch = [...br.children];
  const hale = ch.find((e) => e.classList.contains('ls-hale')), kuyruk = ch.find((e) => e.classList.contains('ls-kuyruk'));
  if (!hale || !kuyruk) return;
  const iH = ch.indexOf(hale), iK = ch.indexOf(kuyruk);
  const katman = (cls, els, sar) => {
    const d = document.createElement('div'); d.className = 'lk ' + cls;
    const sv = document.createElementNS(NS, 'svg'); sv.setAttribute('viewBox', '0 0 240 240'); sv.setAttribute('aria-hidden', 'true');
    let h = sv; if (sar) { h = document.createElementNS(NS, 'g'); h.setAttribute('class', 'ls-lion'); sv.appendChild(h); }   // göz kırpma seçicisi (.ls-lion .ls-goz)
    for (const e of els) h.appendChild(e.cloneNode(true));
    d.appendChild(sv); return d;
  };
  const nefes = document.createElement('div'); nefes.className = 'lk-nefes';
  nefes.append(
    katman('lk-hale', [hale]),
    katman('lk-arka', ch.filter((e, i) => i < iK && i !== iH)),
    katman('lk-kuyruk', [kuyruk]),
    katman('lk-on', ch.slice(iK + 1), true),
  );
  eski.style.display = 'none'; kap.appendChild(nefes);
})();
// geliştirme kancası: gizli ve oyunu etkilemez
window.__menuCanli = { birds: (n) => { birds(n); }, fisek: () => { fisekAt(); }, loop: () => !!raf, saat: () => saat };
guncelle();
