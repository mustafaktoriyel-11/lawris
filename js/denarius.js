// Lex Stack - Aureus: oyun içi altın para (v71'e kadar adı 'denarius'tu; kayıt anahtarı ve kod adları aynı kaldı). Kayıt yalnız cihazda.
// Plan (11 Ara, DEVIR.md): mevcut 30 kişiyle; açmak yalnız portre + hikâye, kurtarma sırası değişmez.
// Kazanma: hoş geldin hediyesi + normal oyunda bir mekâna İLK kez ulaşınca hediye. İleride ödüllü reklam ve paket (Play gerekli).
const KEY = 'lexstack.denarius';

// Altın aureus sikkesi (v71; elle dövülmüş kenar, boncuklu çember, defne, ortada yıldız). Üretici: araclar/denarius-sikke.py
export const SIKKE = '<svg class="dn-ic" viewBox="0 0 48 48" aria-hidden="true"><defs><radialGradient id="dnG" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#FFF4C8"/><stop offset=".45" stop-color="#E9BD45"/><stop offset="1" stop-color="#9C6A12"/></radialGradient></defs><path d="M46.45 24.00 L46.57 25.97 L46.59 27.98 L46.06 29.91 L45.47 31.81 L44.48 33.55 L43.30 35.14 L42.17 36.73 L40.81 38.11 L39.56 39.56 L38.12 40.83 L36.64 42.05 L35.08 43.18 L33.39 44.13 L31.50 44.59 L29.63 45.02 L27.77 45.36 L25.89 45.57 L24.00 45.57 L22.11 45.59 L20.17 45.72 L18.27 45.38 L16.27 45.23 L14.43 44.52 L12.67 43.63 L11.03 42.52 L9.52 41.26 L8.08 39.92 L6.94 38.32 L5.69 36.82 L4.58 35.21 L3.65 33.49 L2.80 31.72 L2.34 29.80 L2.04 27.87 L1.97 25.93 L2.05 24.00 L2.44 22.11 L2.88 20.28 L3.25 18.44 L3.75 16.63 L4.32 14.82 L4.88 12.96 L5.76 11.23 L6.93 9.68 L8.17 8.17 L9.64 6.89 L11.18 5.69 L12.86 4.70 L14.61 3.86 L16.30 2.85 L18.18 2.29 L20.05 1.62 L22.00 1.17 L24.00 1.24 L25.98 1.39 L27.88 1.99 L29.75 2.56 L31.51 3.37 L33.18 4.31 L34.87 5.17 L36.42 6.26 L38.06 7.24 L39.55 8.45 L40.91 9.81 L42.07 11.35 L43.13 12.96 L43.96 14.69 L44.53 16.53 L45.16 18.33 L45.56 20.20 L46.18 22.06Z" fill="url(#dnG)" stroke="#5A3C06" stroke-width="1.1"/><circle cx="24" cy="24" r="19.3" fill="none" stroke="#8A5E0E" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="0 2.53"/><path d="M28.51 37.89 A14.6 14.6 0 0 0 33.38 12.82 M19.49 37.89 A14.6 14.6 0 0 1 14.62 12.82" fill="none" stroke="#8A5E0E" stroke-width=".7"/><g fill="#C9962C" stroke="#6E4A08" stroke-width=".35"><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(29.47 37.54) rotate(120.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(29.47 37.54) rotate(196.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(33.58 35.02) rotate(101.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(33.58 35.02) rotate(177.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(36.64 31.30) rotate(82.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(36.64 31.30) rotate(158.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(38.33 26.79) rotate(63.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(38.33 26.79) rotate(139.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(38.46 21.97) rotate(44.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(38.46 21.97) rotate(120.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(37.01 17.37) rotate(25.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(37.01 17.37) rotate(101.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(34.14 13.50) rotate(6.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(34.14 13.50) rotate(82.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(18.53 37.54) rotate(344.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(18.53 37.54) rotate(420.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(14.42 35.02) rotate(363.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(14.42 35.02) rotate(439.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(11.36 31.30) rotate(382.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(11.36 31.30) rotate(458.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(9.67 26.79) rotate(401.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(9.67 26.79) rotate(477.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(9.54 21.97) rotate(420.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(9.54 21.97) rotate(496.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(10.99 17.37) rotate(439.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(10.99 17.37) rotate(515.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(13.86 13.50) rotate(458.0)"/><path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate(13.86 13.50) rotate(534.0)"/></g><g transform="translate(24 24)"><path d="M0.00 -7.60 L0.99 -2.40 L5.37 -5.37 L2.40 -0.99 L7.60 0.00 L2.40 0.99 L5.37 5.37 L0.99 2.40 L0.00 7.60 L-0.99 2.40 L-5.37 5.37 L-2.40 0.99 L-7.60 0.00 L-2.40 -0.99 L-5.37 -5.37 L-0.99 -2.40Z" fill="#FFF1B8" transform="translate(.5 .55)"/><path d="M0.00 -7.60 L0.99 -2.40 L5.37 -5.37 L2.40 -0.99 L7.60 0.00 L2.40 0.99 L5.37 5.37 L0.99 2.40 L0.00 7.60 L-0.99 2.40 L-5.37 5.37 L-2.40 0.99 L-7.60 0.00 L-2.40 -0.99 L-5.37 -5.37 L-0.99 -2.40Z" fill="#A8740F" stroke="#6E4A08" stroke-width=".5"/><circle r="1.9" fill="#FFE68A" stroke="#6E4A08" stroke-width=".5"/></g><ellipse cx="17" cy="13.5" rx="7" ry="3.2" fill="#fff" opacity=".32" transform="rotate(-28 17 13.5)"/></svg>';

// Dosya açma bedeli (v72): açık ama henüz kurtarılmamış her dosya fiyatı 10 artırır, tavan 50.
// Bekleyenler kurtarıldıkça fiyat düşer; sırayla açan oyuncu hep 10 öder.
export const FIYAT = 10, FIYAT_TAVAN = 50;
export const acmaFiyati = (bekleyen) => Math.min(FIYAT_TAVAN, FIYAT * (Math.max(0, bekleyen | 0) + 1));
export const EKSTRA = 20;         // günde bir kişi sınırını aşma: 'bugün bir dava daha'
export const HOSGELDIN = 10;      // ilk açılışta bir kez
// Menü temaları (v71): klasik ücretsiz; diğerleri tek seferlik satın alınır. v253: Yılbaşı (kış) teması kaldırıldı; eski 'kis'/'yilbasi' seçimi klasiğe döner.
// v150: Constantinopolis (VIP: menü + arayüz + parçalar + çerçeve + müzik) ◎300 = orta paket; reklamla ~2 hafta
export const TEMALAR = [{ id: 'klasik', fiyat: 0 }, { id: 'constantinopolis', fiyat: 300, vip: true }, { id: 'ephesus', fiyat: 300, vip: true }, { id: 'atlantis', fiyat: 300, vip: true }, { id: 'petra', fiyat: 300, vip: true }, { id: 'segovia', fiyat: 300, vip: true }, { id: 'stonehenge', fiyat: 300, vip: true }, { id: 'alexandria', fiyat: 300, vip: true }, { id: 'colosseum', fiyat: 300, vip: true }, { id: 'babylon', fiyat: 300, vip: true }, { id: 'chichen', fiyat: 300, vip: true }, { id: 'gugong', fiyat: 300, vip: true }];
// v192 Adsessores (Taberna): aslanın görünümü. Sacerdos Iustitiae ücretsiz (varsayılan), Iudex = Lex Odak'ın cübbeli aslanı ◎200.
// v193 Liberator: Hukukun Ufku'nun Iurisconsultus giydirmesi + kırık zincir; satılmaz, Liberati'de 30 kişiyi kurtaran kazanır.
export const ADSESSORES = [{ id: 'sacerdos', fiyat: 0 }, { id: 'iudex', fiyat: 200 }, { id: 'liberator', fiyat: 0, kazan: 30 }];
export const kurtarilanSay = () => { let o = null; try { o = JSON.parse(localStorage.getItem('lexstack.liberti') || 'null'); } catch (_) { o = null; } return o && Number.isFinite(+o.i) ? +o.i : 0; };
export const temaFiyat = (k) => (TEMALAR.find((x) => x.id === k) || { fiyat: 0 }).fiyat;
// Ödüllü reklam: izleme başına +5, günde en çok 5 (AdMob Play'den sonra; şimdilik yalnız Deneme modunda sahte reklam)
export const REKLAM = 5, REKLAM_GUN = 5;
// v127 kanun yolları (yanınca sırayla, oyun başına): istinaf ve temyiz reklamla da alınır, yenileme yalnız aureus
export const HAKLAR = [{ id: 'istinaf', fiyat: 10, reklam: true }, { id: 'temyiz', fiyat: 20, reklam: true }, { id: 'yenileme', fiyat: 30, reklam: false }];
// Paketler (Play Faturalandırma gelince; TL fiyatı Play Console'da)
export const PAKETLER = [{ id: 'aureus_100', n: 100 }, { id: 'aureus_300', n: 300 }, { id: 'aureus_750', n: 750 }];
// Seviye (mekân) eşiği -> hediye. Eşiği ilk kez geçince verilir; rekor seviyesi saklanır.
const HEDIYE = { 2: 5, 4: 10, 6: 10, 8: 15 };
const SONRA = 10;                 // 8'den sonraki her yeni mekân

function read() {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { o = null; }
  const yeni = !o || typeof o !== 'object';
  if (yeni) o = { bal: HOSGELDIN, lv: 0, acik: [] };
  o.bal = Math.max(0, Math.floor(+o.bal) || 0);
  o.lv = Math.max(0, Math.floor(+o.lv) || 0);
  if (!Array.isArray(o.acik)) o.acik = [];
  o.acik = o.acik.filter((i) => Number.isInteger(i) && i >= 0);
  if (!Array.isArray(o.tema)) o.tema = [];
  o.tema = o.tema.filter((k) => typeof k === 'string').map((k) => (k === 'kis' ? 'yilbasi' : k));   // satın alınan menü temaları (00-android.js de okur)
  o.tema = [...new Set(o.tema)];
  if (!Array.isArray(o.yrd)) o.yrd = [];   // v192: satın alınan adsessorlar (00-android.js __lsAslan de okur)
  o.yrd = [...new Set(o.yrd.filter((k) => typeof k === 'string'))];
  if (!o.rk || typeof o.rk !== 'object') o.rk = { g: '', n: 0 };   // bugün izlenen ödüllü reklam
  if (yeni) write(o);
  return o;
}
function write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (_) { /* yoksay */ } }

export const bakiye = () => read().bal;
export const acikMi = (i) => read().acik.includes(i);

// Normal oyunda yeni seviyeye geçince çağrılır. Dönüş: verilen hediye (0 = yok)
export function seviye(lv) {
  const o = read();
  if (lv <= o.lv) return 0;
  let n = 0;
  for (let l = o.lv + 1; l <= lv; l++) n += HEDIYE[l] || (l > 8 ? SONRA : 0);
  o.lv = lv; o.bal += n;
  write(o);
  return n;
}

// Bir kapalı dosyayı aç. Dönüş: true = açıldı
export function ac(i, fiyat = FIYAT) {
  const o = read();
  if (o.acik.includes(i)) return true;
  if (o.bal < fiyat) return false;
  o.bal -= fiyat; o.acik.push(i);
  write(o);
  return true;
}

// Genel harcama (ekstra dava vb.). Dönüş: true = ödendi
export function harca(n) {
  const o = read();
  if (o.bal < n) return false;
  o.bal -= n; write(o);
  return true;
}
// Sıralı açma: yalnız kapalı dosyaların ilki açılabilir. cur = zincirdeki (sıradaki) kişinin indeksi
export function ilkKapali(cur, sayi) {
  const a = read().acik;
  for (let i = cur + 1; i < sayi; i++) if (!a.includes(i)) return i;
  return -1;
}
// Menü teması: sahip mi / satın al (tek seferlik). Dönüş: true = sahip
// v253: şimdilik bütün temalar ücretsiz seçilebilir; ileride aureus'a bağlanacak (o zaman: k === 'klasik' || read().tema.includes(k))
export const temaVar = (k) => TEMALAR.some((x) => x.id === k);
export function temaAl(k, n) {
  const o = read();
  if (o.tema.includes(k)) return true;
  if (o.bal < n) return false;
  o.bal -= n; o.tema.push(k); write(o);
  return true;
}
export const yrdFiyat = (k) => (ADSESSORES.find((x) => x.id === k) || { fiyat: 0 }).fiyat;
export const yrdVar = (k) => k === 'sacerdos' || (k === 'liberator' ? kurtarilanSay() >= 30 : read().yrd.includes(k));
export function yrdAl(k, n) {
  const o = read();
  if (o.yrd.includes(k)) return true;
  if (o.bal < n) return false;
  o.bal -= n; o.yrd.push(k); write(o);
  return true;
}
// Ödüllü reklam sayacı (yerel takvim günü)
const bugun = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
export function reklamKalan() { const o = read(); return o.rk.g === bugun() ? Math.max(0, REKLAM_GUN - o.rk.n) : REKLAM_GUN; }
export function reklamOdul() {
  const o = read(), g = bugun();
  if (o.rk.g !== g) o.rk = { g, n: 0 };
  if (o.rk.n >= REKLAM_GUN) return 0;
  o.rk.n++; o.bal += REKLAM; write(o);
  return REKLAM;
}
// Satın alma (paket) buradan ekler
export function ekle(n) { const o = read(); o.bal += Math.max(0, Math.floor(n) || 0); write(o); return o.bal; }

// ---- Test cüzdanı (Deneme modunda): açınca o anki denarius + Liberati kaydı yedeklenir ve 5000 denarius verilir;
// kapatınca ikisi de birebir geri yüklenir (harcamalar, açılan dosyalar, kurtarılan kişiler geri alınır).
const TEST_KEY = 'lexstack.testYedek', LIB_KEY = 'lexstack.liberti';
export const TEST_BAKIYE = 5000;
const lsGet = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) { /* yoksay */ } };
export const testAcik = () => lsGet(TEST_KEY) != null;
export function testAc() {
  if (testAcik()) return;
  lsSet(TEST_KEY, JSON.stringify({ den: lsGet(KEY), lib: lsGet(LIB_KEY) }));
  const o = read(); o.bal = TEST_BAKIYE; write(o);
}
export function testKapat() {
  const y = lsGet(TEST_KEY); if (y == null) return;
  let b = null; try { b = JSON.parse(y); } catch (_) { b = null; }
  if (b) { lsSet(KEY, b.den); lsSet(LIB_KEY, b.lib); }
  lsSet(TEST_KEY, null);
}

// Test/geliştirici
export function _sifirla() { try { localStorage.removeItem(KEY); } catch (_) { /* yoksay */ } }
