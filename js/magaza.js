// Lex Stack - Hazine (aureus mağazası, v71): menüdeki sikkeye dokununca açılır.
// İki bölüm: "Aureus kazan" (ödüllü reklam, paketler, ücretsiz yollar) ve "Temalar" (satın almadan önce menüde 15 sn canlı önizleme).
// Ödüllü reklam ve paketler Play'den sonra bağlanacak: window.__lsReklam() -> Promise<boolean> (AdMob),
// window.__lsSatinAl(paketId) -> Promise<boolean> (Play Faturalandırma). Yokken düğmeler "Yakında" / web'de "Uygulamada" yazar.
// Deneme modunda reklam sahte bir geri sayımla denenebilir.
import * as den from './denarius.js';
import { t, getLang } from './i18n.js';
import { sfx } from './sfx.js';
import { haptic } from './haptic.js';
import { fmtNum } from './gunluk.js';

const $ = (id) => document.getElementById(id);
const f = (n) => fmtNum(n, getLang());
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const root = document.documentElement;
const uygulama = () => !!window.Capacitor;
const denemeAcik = () => root.classList.contains('deneme-on');
const TEMA_KEY = 'lexstack.tema';
const ONIZLEME = 30;   // sn (v204: 15 → 30, kullanıcı: "10–15 sn az")

let acan = null, sek = 'kazan', reklamSuruyor = false, odeKur = { id: '', tm: 0 };

// ---- Menüdeki bakiye ----
function menuBakiye(pop) {
  const m = $('menuDen'); if (m) m.textContent = f(den.bakiye());
  const b = $('mgBak'); if (b) b.textContent = f(den.bakiye());
  const v = $('vsBak'); if (v) v.textContent = f(den.bakiye());
  if (pop) for (const e of [$('mmDen'), $('mgBak'), $('vsBak')]) { if (!e) continue; e.classList.remove('dn-pop'); void e.offsetWidth; e.classList.add('dn-pop'); }
}
function kazanAni() { sfx.sikke(); haptic.sikke(); menuBakiye(true); }

// ---- Tema ----
export const temaSecili = () => { let v = null; try { v = localStorage.getItem(TEMA_KEY); } catch (_) { v = null; } if (v === 'kis' || v === 'mevsim') v = 'yilbasi'; return den.TEMALAR.some((x) => x.id === v) && den.temaVar(v) ? v : 'klasik'; };
function temaYenile() {
  if (window.__lsMevsim) window.__lsMevsim();
  if (window.__lsSaat) window.__lsSaat();
  dispatchEvent(new Event('lex-tema'));
}
// v150: VIP temalar (parça, çerçeve, arayüz, müzik) sayfa açılırken okunur: VIP'e geçiş/çıkışta sayfa yenilenir
const vipMi = (id) => !!(den.TEMALAR.find((x) => x.id === id) || {}).vip;
// v202: yenileme örtüsü (index.html #gecis; v294: bulanıklık yerine açılıştaki bordo zemin + yükleme çubuğu): aslan "Teman hazırlanıyor…" der; yeni sayfa aynı örtüyle açılır (açılış animasyonu yok),
// hazır olunca aslan söner, bulanıklık açılır. Taberna yeniden açılmaz (kullanıcı kararı); yalnız VIP önizleme bitince dükkâna dönülür (dukkan = true)
function uygula(sek = 'tema', yazi = 'vs.uyg', dukkan = false) {
  const y = t(yazi), g = $('gecis');
  try { sessionStorage.setItem('lexstack.gecis', JSON.stringify({ y, t: Date.now() })); if (dukkan) sessionStorage.setItem('lexstack.vsAc', sek); else sessionStorage.removeItem('lexstack.vsAc'); } catch (_) { /* yoksay */ }
  if (g) { g.querySelector('.gc-yazi').textContent = y; g.classList.remove('gidiyor'); g.hidden = false; g.classList.add('gelis'); }
  setTimeout(() => location.reload(), 650);
}
function gecisBitir() {
  const g = $('gecis');
  try { sessionStorage.removeItem('lexstack.gecis'); } catch (_) { /* yoksay */ }
  if (!g || g.hidden) return;
  const kapat = () => { g.classList.add('gidiyor'); for (const l of document.querySelectorAll('symbol .ls-lion')) l.classList.remove('dur'); setTimeout(() => { g.hidden = true; g.classList.remove('gidiyor', 'gelis'); root.classList.remove('gecis'); }, 800); };
  // v294: açılıştaki yükleme burada da çalışır (acilis.js); örtü hazırlık bitince açılır
  if (window.__lsGecisHazir) kapat(); else { let bitti = false; const bir = () => { if (bitti) return; bitti = true; kapat(); }; addEventListener('lex-gecis', bir, { once: true }); setTimeout(bir, 16000); }
}
function temaSec(id) {
  try { localStorage.setItem(TEMA_KEY, id); localStorage.removeItem('lexstack.vipTest'); } catch (_) { /* yoksay */ }
  if ((vipMi(id) ? id : '') !== (window.__lsVip || '')) { uygula(); return; }
  temaYenile();
}
// satın alınan VIP temanın görselleri arka planda iner (önbellek-önce): ilk açılışta beklenmesin
// Tema tablosu: VIP tema kodu -> menü görseli öneki (menupisir.js GORSEL ile aynı) + Vestiarium küçük resminin kırpımı
const VIP_GORSEL = {
  constantinopolis: { onek: 'ays', boyut: '150% auto', konum: '50% 45%' },   // küçük resimde kubbe + büyük kemer
  ephesus: { onek: 'efs', boyut: '170% auto', konum: '50% 50%' },   // Celsus cephesi
  atlantis: { onek: 'atl', boyut: '170% auto', konum: '50% 50%' },   // deniz kabuğu kapı
  petra: { onek: 'ptr', boyut: '170% auto', konum: '50% 46%' },   // dağa oyulmuş Manastır
  segovia: { onek: 'sgv', boyut: '170% auto', konum: '50% 44%' },   // iki katlı su kemeri
  stonehenge: { onek: 'sth', boyut: '170% auto', konum: '50% 46%' },   // v263: sarsen halkası, kuzeydoğudan
  alexandria: { onek: 'alx', boyut: '170% auto', konum: '50% 42%' },   // v301: Pharos feneri, Büyük Liman'dan
  colosseum: { onek: 'kol', boyut: '170% auto', konum: '50% 47%' },   // v305: Kolezyum, kısa eksendeki giriş
  babylon: { onek: 'bbl', boyut: '150% auto', konum: '50% 47%' },   // v306: İştar Kapısı
  chichen: { onek: 'chi', boyut: '130% auto', konum: '50% 49%' },   // v307: Kukulkan Piramidi, kuzey cephe
  gugong: { onek: 'gug', boyut: '128% auto', konum: '50% 50%' },   // v308: Yasak Şehir, Yüce Uyum Salonu
};
function onYukle(id) {
  const g = VIP_GORSEL[id], K = g ? ['', '-uzak', '-gece', '-gece-uzak'].map((e) => 'img/menu-' + g.onek + e + '.webp') : [];
  for (const u of K) try { fetch(u).catch(() => {}); } catch (_) { /* yoksay */ }
}
const temaAd = (id) => t('tema.' + id);
// Küçük resim: temanın menü görseli (üst kısım: gök + tapınak)
const KUCUK = { klasik: 'img/kucuk/tapinak.webp', yilbasi: 'img/kucuk/tapinak-kis.webp' };   // v301: gerçekten küçük (400 px); eskiden 9 tam boy menü görseli belleğe açılıyordu
for (const id in VIP_GORSEL) KUCUK[id] = 'img/kucuk/' + VIP_GORSEL[id].onek + '.webp';

// ---- Panel çizimi ----
function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function fiyatHtml(n) { return '<span class="dn-fiyat">' + den.SIKKE + f(n) + '</span>'; }
const ICON_REKLAM = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path class="ln" d="M10 9.2v5.6l4.8-2.8z"/></svg>';

function kazanCiz() {
  const p = $('mgKazan'); p.textContent = '';
  // Ödüllü reklam: tek tek, günde 5
  const kalan = den.reklamKalan();
  const k = el('div', 'mg-kart mg-reklam');
  k.appendChild(el('span', 'mg-ik')).innerHTML = ICON_REKLAM;
  const tx = el('div', 'mg-tx');
  tx.appendChild(el('b', null, t('mg.reklam')));
  tx.appendChild(el('span', null, t('mg.reklamAlt', { n: den.REKLAM, k: kalan, m: den.REKLAM_GUN })));
  k.appendChild(tx);
  const b = el('button', 'mini mg-btn'); b.type = 'button';
  const saglayici = window.__lsReklam || (denemeAcik() ? sahteReklam : null);
  if (!kalan) { b.textContent = t('mg.yarin'); b.disabled = true; }
  else if (!saglayici) { b.textContent = t(uygulama() ? 'mg.yakinda' : 'mg.uygulamada'); b.disabled = true; }
  else { b.textContent = t('mg.izle'); b.addEventListener('click', () => reklamIzle(b, saglayici)); }
  k.appendChild(b);
  p.appendChild(k);
  // Paketler
  p.appendChild(el('h3', 'mg-h', t('mg.paketler')));
  const g = el('div', 'mg-paketler');
  den.PAKETLER.forEach((pk, i) => {
    const c = el('div', 'mg-paket');
    const yig = el('span', 'mg-yigin'); yig.setAttribute('aria-hidden', 'true');
    yig.innerHTML = den.SIKKE.repeat(i + 1);
    c.appendChild(yig);
    c.appendChild(el('b', null, t('mg.paket', { n: f(pk.n) })));
    const pb = el('button', 'mini mg-btn'); pb.type = 'button';
    if (window.__lsSatinAl) { pb.textContent = t('mg.al'); pb.addEventListener('click', () => paketAl(pk, pb)); }
    else { pb.textContent = t(uygulama() ? 'mg.yakinda' : 'mg.uygulamada'); pb.disabled = true; }
    c.appendChild(pb);
    g.appendChild(c);
  });
  p.appendChild(g);
  p.appendChild(el('p', 'mg-not', t('mg.ucretsiz')));
}

function temaCiz() {
  const p = $('mgTema'); p.textContent = '';
  const secili = temaSecili();
  for (const th of den.TEMALAR) {
    const sahip = den.temaVar(th.id);
    const c = el('div', 'mg-tema' + (secili === th.id ? ' secili' : ''));
    const r = el('span', 'mg-tema-resim'); r.style.backgroundImage = 'url("' + KUCUK[th.id] + '")'; r.setAttribute('aria-hidden', 'true');
    if (th.id === 'yilbasi') r.appendChild(el('i', 'mg-tema-yil', 'MMXXVII'));
    const vg = VIP_GORSEL[th.id]; if (vg) { r.style.backgroundSize = vg.boyut; r.style.backgroundPosition = vg.konum; }
    c.appendChild(r);
    const tx = el('div', 'mg-tx');
    tx.appendChild(el('b', null, temaAd(th.id)));
    tx.appendChild(el('span', null, t('mg.tema.' + th.id)));
    c.appendChild(tx);
    const dg = el('div', 'mg-tema-dg');
    tx.appendChild(dg);
    if (sahip) {
      const b = el('button', secili === th.id ? 'alt mg-secili' : 'mini mg-btn'); b.type = 'button';
      b.textContent = t(secili === th.id ? 'mg.secili' : 'mg.sec');
      b.disabled = secili === th.id;
      b.addEventListener('click', () => { temaSec(th.id); sfx.ui && sfx.ui(); temaCiz(); });
      dg.appendChild(b);
    } else {
      const d = el('button', 'alt mg-dene'); d.type = 'button'; d.textContent = t('mg.dene');
      d.addEventListener('click', () => dene(th.id));
      const a = el('button', 'mini mg-btn dn-al'); a.type = 'button';
      a.innerHTML = esc(t(odeKur.id === th.id ? 'mg.ode' : 'mg.al')) + ' ' + fiyatHtml(th.fiyat);
      if (odeKur.id === th.id) a.classList.add('kur');
      a.addEventListener('click', () => temaSatinAl(th.id, a));
      dg.appendChild(d); dg.appendChild(a);
    }
    p.appendChild(c);
  }
  const n = el('p', 'mg-not', ''); n.id = 'mgTemaNot'; p.appendChild(n);
}

function sekGoster(s) {
  sek = s;
  for (const b of document.querySelectorAll('#magaza .mg-sek button')) b.setAttribute('aria-selected', String(b.dataset.sek === s));
  $('mgKazan').hidden = false;
  kazanCiz();
}

// ---- Ödüllü reklam ----
// Deneme modunda sahte reklam: 3 sn geri sayım (AdMob gelince window.__lsReklam bunun yerini alır)
function sahteReklam(b) {
  return new Promise((res) => {
    let n = 3; b.textContent = t('mg.izleniyor', { n });
    const iv = setInterval(() => { n--; if (n > 0) b.textContent = t('mg.izleniyor', { n }); else { clearInterval(iv); res(true); } }, 1000);
  });
}
async function reklamIzle(b, saglayici) {
  if (reklamSuruyor) return;
  reklamSuruyor = true; b.disabled = true;
  let ok = false;
  try { ok = await saglayici(b); } catch (_) { ok = false; }
  reklamSuruyor = false;
  const n = ok ? den.reklamOdul() : 0;
  if (n) { kazanAni(); }
  if (!$('magaza').hidden && sek === 'kazan') {
    kazanCiz();
    if (n) { const m = el('p', 'mg-kazandin', t('mg.kazandin', { n })); $('mgKazan').prepend(m); }
  }
}
async function paketAl(pk, b) {
  b.disabled = true;
  let ok = false;
  try { ok = await window.__lsSatinAl(pk.id); } catch (_) { ok = false; }
  if (ok) { den.ekle(pk.n); kazanAni(); }
  if (!$('magaza').hidden) kazanCiz();
}

// ---- Tema satın alma (mağazadan doğrudan: iki dokunuş) ----
function temaSatinAl(id, btn) {
  const fiyat = den.temaFiyat(id);
  if (den.bakiye() < fiyat) { yetersiz(); return; }
  if (odeKur.id !== id) {
    clearTimeout(odeKur.tm);
    odeKur = { id, tm: setTimeout(() => { odeKur = { id: '', tm: 0 }; if (!$('vestiarium').hidden) temaCiz(); }, 3000) };
    temaCiz(); return;
  }
  clearTimeout(odeKur.tm); odeKur = { id: '', tm: 0 };
  if (!den.temaAl(id, fiyat)) { yetersiz(); return; }
  kazanAni(); onYukle(id); temaSec(id); temaCiz();
  const n = $('mgTemaNot'); if (n) n.textContent = t('mg.senin', { ad: temaAd(id) });
}
// ---- v192 Adsessores: aslanın görünümü (satın al, seç; seçimde sayfa yenilenir, katmanlı menü aslanı yeniden kurulur) ----
const YRD_KEY = 'lexstack.adsessor', YRD_SEMBOL = { sacerdos: 'mf-aslan-sacerdos', iudex: 'mf-aslan-cubbe', liberator: 'mf-aslan-liberator' };
export const yrdSecili = () => { let v = null; try { v = localStorage.getItem(YRD_KEY); } catch (_) { v = null; } return den.ADSESSORES.some((x) => x.id === v) && den.yrdVar(v) ? v : 'sacerdos'; };
function yrdSec(id) {
  if (id === yrdSecili()) return;
  try { localStorage.setItem(YRD_KEY, id); } catch (_) { /* yoksay */ }
  uygula('yrd', 'yrd.uyg');
}
function yrdCiz() {
  if (window.__lsAslan) window.__lsAslan();
  const p = $('vsYrd'); p.textContent = '';
  const secili = yrdSecili();
  for (const y of den.ADSESSORES) {
    const sahip = den.yrdVar(y.id);
    const c = el('div', 'mg-tema mg-yrd' + (secili === y.id ? ' secili' : ''));
    const r = el('span', 'mg-tema-resim mg-yrd-resim'); r.setAttribute('aria-hidden', 'true');
    r.innerHTML = '<svg viewBox="0 0 240 240"><use href="#' + YRD_SEMBOL[y.id] + '"/></svg>';
    c.appendChild(r);
    const tx = el('div', 'mg-tx');
    tx.appendChild(el('b', null, t('yrd.' + y.id)));
    tx.appendChild(el('span', null, t('mg.yrd.' + y.id)));
    c.appendChild(tx);
    const dg = el('div', 'mg-tema-dg'); tx.appendChild(dg);
    if (sahip) {
      const b = el('button', secili === y.id ? 'alt mg-secili' : 'mini mg-btn'); b.type = 'button';
      b.textContent = t(secili === y.id ? 'mg.secili' : 'mg.sec'); b.disabled = secili === y.id;
      b.addEventListener('click', () => { sfx.ui && sfx.ui(); yrdSec(y.id); });
      dg.appendChild(b);
    } else if (y.kazan) {   // v193: satılmaz; ilerleme
      c.classList.add('kilitli');
      dg.appendChild(el('span', 'mg-kazan-not', t('yrd.kilit', { n: Math.min(den.kurtarilanSay(), y.kazan), top: y.kazan })));
    } else {
      const a = el('button', 'mini mg-btn dn-al'); a.type = 'button';
      a.innerHTML = esc(t(odeKur.id === y.id ? 'mg.ode' : 'mg.al')) + ' ' + fiyatHtml(y.fiyat);
      if (odeKur.id === y.id) a.classList.add('kur');
      a.addEventListener('click', () => yrdSatinAl(y.id));
      dg.appendChild(a);
    }
    p.appendChild(c);
  }
  const n = el('p', 'mg-not', ''); n.id = 'mgYrdNot'; p.appendChild(n);
}
function yrdSatinAl(id) {
  const fiyat = den.yrdFiyat(id);
  if (den.bakiye() < fiyat) { yetersiz(); return; }
  if (odeKur.id !== id) {   // iki dokunuş: önce "Öde" onayı (temalarla aynı)
    clearTimeout(odeKur.tm);
    odeKur = { id, tm: setTimeout(() => { odeKur = { id: '', tm: 0 }; if (!$('vestiarium').hidden && vsS === 'yrd') yrdCiz(); }, 3000) };
    yrdCiz(); return;
  }
  clearTimeout(odeKur.tm); odeKur = { id: '', tm: 0 };
  if (!den.yrdAl(id, fiyat)) { yetersiz(); return; }
  kazanAni(); yrdCiz();
  const n = $('mgYrdNot'); if (n) n.textContent = t('mg.senin', { ad: t('yrd.' + id) });
  setTimeout(() => yrdSec(id), 900);
}
function yetersiz() {
  vsKapat(true); magazaAc('kazan');
  const m = el('p', 'mg-uyari', t('mg.az'));
  $('mgKazan').prepend(m);
}

// ---- Canlı önizleme: menü 15 sn o temada görünür, altta Satın al / Vazgeç ----
let dn = { id: '', kalan: 0, iv: 0 };
function dene(id) {
  if (vipMi(id) || window.__lsVip) {   // v150: VIP önizleme sayfayı o temayla yeniden açar (15 sn), bitince geri döner
    try { sessionStorage.setItem('lexstack.vipDene', JSON.stringify({ id, t: Date.now() })); } catch (_) { /* yoksay */ }
    uygula(); return;
  }
  vsKapat(true);
  dn = { id, kalan: ONIZLEME, iv: 0 };
  window.__lsDene = id; temaYenile();
  root.classList.add('dene');
  $('deneAd').textContent = temaAd(id);
  $('deneNot').hidden = true;
  deneAlYaz();
  $('deneBar').hidden = false;
  deneSn();
  dn.iv = setInterval(() => { dn.kalan--; if (dn.kalan <= 0) deneBitir(true); else deneSn(); }, 1000);
  $('deneAl').focus({ preventScroll: true });
}
function deneSn() { $('deneSn').textContent = t('mg.onizleme', { n: dn.kalan }); }
function deneAlYaz() { $('deneAl').innerHTML = esc(t('mg.al')) + ' ' + fiyatHtml(den.temaFiyat(dn.id)); }
export function deneBitir(dukkanaDon) {
  if (!dn.id) return;
  if (dn.vip) {   // VIP önizleme: oturum kaydı silinir, sayfa önceki temayla yeniden açılır (Vestiarium açık gelir)
    clearInterval(dn.iv); dn = { id: '', kalan: 0, iv: 0 };
    try { sessionStorage.removeItem('lexstack.vipDene'); } catch (_) { /* yoksay */ }
    if (dukkanaDon) uygula('tema', 'vs.uyg', true); else { try { sessionStorage.removeItem('lexstack.vsAc'); } catch (_) { /* yoksay */ } location.reload(); }
    return;
  }
  clearInterval(dn.iv);
  dn = { id: '', kalan: 0, iv: 0 };
  window.__lsDene = null; temaYenile();
  root.classList.remove('dene');
  $('deneBar').hidden = true;
  if (dukkanaDon) vsAc('tema');
}
function deneSatinAl() {
  const id = dn.id; if (!id) return;
  if (!den.temaAl(id, den.temaFiyat(id))) {   // yetersiz: önizleme kapanır, Hazine'nin kazanma bölümü açılır
    if (dn.vip) { deneBitir(false); return; }
    deneBitir(false); yetersiz(); return;
  }
  if (dn.vip) {   // VIP: sayfa zaten bu temada; seçim kaydedilir, önizleme kaydı silinir
    clearInterval(dn.iv); kazanAni(); onYukle(id);
    try { localStorage.setItem(TEMA_KEY, id); localStorage.removeItem('lexstack.vipTest'); sessionStorage.removeItem('lexstack.vipDene'); } catch (_) { /* yoksay */ }
    $('deneSn').textContent = ''; $('deneNot').textContent = t('mg.senin', { ad: temaAd(id) }); $('deneNot').hidden = false;
    $('deneAl').hidden = true; $('deneVaz').hidden = true; dn = { id: '', kalan: 0, iv: 0 };
    setTimeout(() => { root.classList.remove('dene'); $('deneBar').hidden = true; $('deneAl').hidden = false; $('deneVaz').hidden = false; }, 1800);
    return;
  }
  clearInterval(dn.iv);
  kazanAni();
  try { localStorage.setItem(TEMA_KEY, id); } catch (_) { /* yoksay */ }
  window.__lsDene = null; temaYenile();
  $('deneSn').textContent = '';
  $('deneNot').textContent = t('mg.senin', { ad: temaAd(id) }); $('deneNot').hidden = false;
  $('deneAl').hidden = true; $('deneVaz').hidden = true;
  dn = { id: '', kalan: 0, iv: 0 };
  setTimeout(() => { root.classList.remove('dene'); $('deneBar').hidden = true; $('deneAl').hidden = false; $('deneVaz').hidden = false; }, 1800);
}

// ---- Aç / kapat ----
// v125 Temyiz: oyun sonu kartından da ödüllü reklam (aureus vermez, günlük sınıra sayılmaz). null = reklam yok
export function reklamSaglayici() { return window.__lsReklam || (denemeAcik() ? sahteReklam : null); }
export const reklamYokMetni = () => t(uygulama() ? 'mg.yakinda' : 'mg.uygulamada');
export function magazaAc(s, opener) {
  if (dn.id) deneBitir(false);
  if (opener) acan = opener;
  $('mgBakIc').innerHTML = den.SIKKE;
  menuBakiye();
  $('magaza').hidden = false;
  sekGoster(s || 'kazan');
  $('magazaKapat').focus({ preventScroll: true });
}
// ---- Vestiarium (v150): temalar + (yakında) karakterler ----
let vsAcan = null, vsS = 'tema';
export function vsAc(s, opener) {
  if (dn.id && !dn.vip) deneBitir(false);
  if (opener) vsAcan = opener;
  $('vsBakIc').innerHTML = den.SIKKE; menuBakiye();
  $('vestiarium').hidden = false; vsSek(s || vsS, true);
  $('vsKapat').focus({ preventScroll: true });
}
function vsSek(s, basa) {
  vsS = s;
  for (const b of document.querySelectorAll('#vestiarium .mg-sek button')) b.setAttribute('aria-selected', String(b.dataset.vs === s));
  $('mgTema').hidden = s !== 'tema'; $('vsYrd').hidden = s !== 'yrd'; $('vsKar').hidden = s !== 'kar';
  if (s === 'tema') temaCiz(); else if (s === 'yrd') yrdCiz();
  if (basa) for (const id of ['mgTema', 'vsYrd', 'vsKar']) $(id).scrollTop = 0;   // v196: pencere/sekme açılınca liste baştan (yenilemede yerinde kalır)
}
export function vsKapat(sessiz) {
  $('vestiarium').hidden = true;
  clearTimeout(odeKur.tm); odeKur = { id: '', tm: 0 };
  if (!sessiz && vsAcan && !vsAcan.closest('[hidden]')) vsAcan.focus({ preventScroll: true });
  if (!sessiz) vsAcan = null;
}
export function magazaKapat(sessiz) {
  $('magaza').hidden = true;
  clearTimeout(odeKur.tm); odeKur = { id: '', tm: 0 };
  if (!sessiz && acan && !acan.closest('[hidden]')) acan.focus({ preventScroll: true });
  if (!sessiz) acan = null;
}
export function magazaYenile() { menuBakiye(); if (!$('magaza').hidden) sekGoster(sek); if (!$('vestiarium').hidden) vsSek(vsS); if (dn.id) { $('deneAd').textContent = temaAd(dn.id); deneSn(); deneAlYaz(); } }
export function initMagaza() {
  $('magazaKapat').addEventListener('click', () => magazaKapat());
  for (const b of document.querySelectorAll('#magaza .mg-sek button')) b.addEventListener('click', () => sekGoster(b.dataset.sek));
  $('vsKapat').addEventListener('click', () => vsKapat());
  for (const b of document.querySelectorAll('#vestiarium .mg-sek button')) b.addEventListener('click', () => vsSek(b.dataset.vs, true));
  $('deneAl').addEventListener('click', deneSatinAl);
  $('deneVaz').addEventListener('click', () => deneBitir(true));
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('magaza').hidden) magazaKapat(); else if (!$('vestiarium').hidden) vsKapat(); else if (dn.id) deneBitir(true);
  });
  gecisBitir();
  // v150: sayfa yenilendikten sonra: VIP önizleme sürüyorsa alt şerit + geri sayım; tema uygulandıysa Vestiarium yeniden açılır
  let vd = null; try { vd = JSON.parse(sessionStorage.getItem('lexstack.vipDene') || 'null'); } catch (_) { vd = null; }
  if (vd && vd.id && window.__lsVip === vd.id) {
    try { sessionStorage.removeItem('lexstack.vsAc'); } catch (_) { /* yoksay */ }
    dn = { id: vd.id, kalan: ONIZLEME, iv: 0, vip: true };
    root.classList.add('dene'); $('deneAd').textContent = temaAd(vd.id); $('deneNot').hidden = true; deneAlYaz(); $('deneBar').hidden = false; deneSn();
    // oyun açıksa (menü gizli) süre işlemez: önizleme oyunun ortasında sayfayı yenilemesin
    dn.iv = setInterval(() => { const m = $('menu'); if (m && m.hidden) return; dn.kalan--; if (dn.kalan <= 0) deneBitir(true); else deneSn(); }, 1000);
  } else {
    if (vd) try { sessionStorage.removeItem('lexstack.vipDene'); } catch (_) { /* yoksay */ }
    let ac = ''; try { ac = sessionStorage.getItem('lexstack.vsAc') || ''; sessionStorage.removeItem('lexstack.vsAc'); } catch (_) { ac = ''; }
    if (ac) setTimeout(() => vsAc(ac === 'yrd' ? 'yrd' : 'tema'), 400);
  }
  // Deneme modu açılıp kapanınca reklam düğmesi değişir
  let dm = denemeAcik();
  new MutationObserver(() => { if (denemeAcik() === dm) return; dm = denemeAcik(); if (!$('magaza').hidden && sek === 'kazan') kazanCiz(); })
    .observe(root, { attributes: true, attributeFilter: ['class'] });
}
