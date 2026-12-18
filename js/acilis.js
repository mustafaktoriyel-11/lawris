// Lex Stack - açılış animasyonu (v77). Görünüm style.css "#acilis"te; animasyon html.ac-basla gelene dek ilk karede bekler.
// Sıra: (1) Android açılış ekranı kalkar ve logo katmanları yüklenir -> (2) taş belirir, A düşer, yuvaya çarpar (tok ses + sarsıntı),
// "eksik taş" duruşuna seker -> (3) menü hazır olunca logo bordo zeminde menüdeki yerine çıkar -> (4) zemin söner, menü soluk ve
// bulanık hâlden netleşir. Ekrana dokunmak atlar (atlama düğmesi yok, kullanıcı kararı).
// Bitince <html class="acilis"> kalkar ve 'lex-acilis' olayı yayınlanır (menusoz.js bunu bekler).
import { sfx } from './sfx.js';
import { haptic } from './haptic.js';

const root = document.documentElement;
// v289 yükleme ekranı: bütün hazırlık (sesler, taşlar, tahta, menü görseli, ilk mekân) bordo perdede ince altın çubukla biter, SONRA logo animasyonu ve menü oynar.
// Arkada iş kalmadığı için düşüş ve menü takılmaz. En çok YUK_EN_COK bekler (kullanıcı onayı: "gerekiyorsa 10 saniye"); işleri main.js __lsHazirla verir.
const YUK_EN_COK = 10000;
const ov = document.getElementById('acilis');
// v197: hareket azaltma açık olsa da düşüş oynar (J8'de 'animasyonları kaldır' açıkken A hiç düşmüyordu; kısa, tek seferlik bir düşüş)
const az = false;
const CARPMA = 800, A_SON = 1300, BEKLE = 250, CIK = 650, NET = window.__lsAzBellek ? 420 : 700, EN_COK = 6500;   // ms

function kapat() {
  root.classList.remove('acilis', 'ac-net', 'ac-hazir', 'ac-on', 'ac-yuk');
  if (ov) ov.classList.add('bitti');
  dispatchEvent(new Event('lex-acilis'));
}

if (!ov || ov.classList.contains('bitti')) kapat();
else {
  const logo = ov.querySelector('.ac-logo'), a = ov.querySelector('.ac-a');
  const imgs = [...ov.querySelectorAll('img')];
  let basladi = false, bitiyor = false, t0 = 0, sesTm = 0;
  const gecen = () => (basladi ? performance.now() - t0 : 0);

  const yukle = (src) => new Promise((res) => { const i = new Image(); i.onload = i.onerror = () => res(); i.src = src; });
  const gorsel = () => {
    const el = document.querySelector('#menu .mm-img');
    const m = el && /url\(["']?([^"')]+)/.exec(getComputedStyle(el).backgroundImage);
    return m ? yukle(m[1]) : Promise.resolve();
  };
  const sinir = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(r, ms))]);

  // (2) Başlat: açılış ekranı kalktı + logo katmanları çözüldü
  const carp = () => {
    logo.classList.add('sars');
    try { sfx.hardDrop('kanun', 6); } catch (_) { /* ses hazır değil */ }
    try { haptic.lock(); } catch (_) { /* yoksay */ }
  };
  const basla = () => {
    if (basladi || bitiyor) return;
    basladi = true; t0 = performance.now();
    root.classList.remove('ac-yuk'); root.classList.add('ac-basla');
    dispatchEvent(new Event('lex-basla'));   // müzik şimdi başlar (main.js)
    setTimeout(() => bitir(true), EN_COK);   // her ihtimale karşı
    if (!az) sesTm = setTimeout(carp, CARPMA);
    // v197: v130'daki 'takılırsa baştan başlat' kaldırıldı: düşüş ekran kartında (compositor) oynar, ana iş parçacığının takılması
    // animasyonu durdurmaz; geri sarma J8'de düzgün oynayan düşüşü ortasından başa alıyordu.
    // (3) menü hazır ve animasyon bitmiş olunca
    sinir(Promise.all([gorsel(), yukle((document.querySelector('.mm-title img') || {}).src || 'img/logo-lexstack.svg'), document.fonts ? document.fonts.ready : null]), 3000)
      .then(() => setTimeout(() => bitir(false), az ? 200 : Math.max(0, A_SON + BEKLE - gecen())));
  };
  // Sayfa açılırken ana iş parçacığı meşgul (modüller, ses, sprite'lar): perde + logolar hazır olunca bir de boş anı bekle ki ilk kareler takılmasın
  const bos = () => new Promise((r) => { const ri = window.requestIdleCallback; if (ri) ri(() => r(), { timeout: 450 }); else setTimeout(r, 120); });
  const kare = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
  // v130: üst üste 3 akıcı kare (< 50 ms) görmeden başlama (en çok 1,5 sn bekler): yavaş telefonda açılış işleri sürerken düşüş kaçmasın
  const akici = () => new Promise((r) => {
    const bas = performance.now(); let son = bas, iyi = 0;
    const f = () => { const now = performance.now(); iyi = now - son < 50 ? iyi + 1 : 0; son = now; if (iyi >= 3 || now - bas > 1500) r(); else requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
  // v289: önce hazırlık. Modül (main.js) hazır olunca işleri ister; çubuk oranı gösterir
  const cubuk = ov.querySelector('.ac-cubuk i'), ilerle = (k) => { if (cubuk) cubuk.style.transform = 'scaleX(' + Math.max(0.03, Math.min(1, k)).toFixed(3) + ')'; };
  const modul = new Promise((r) => { if (window.__lsHazirla) r(); else addEventListener('lex-modul', r, { once: true }); });
  const hazirlik = () => sinir(modul.then(() => window.__lsHazirla(ilerle, YUK_EN_COK - 600)).catch(() => {}), YUK_EN_COK);
  sinir(Promise.all([window.__lsSplash || null, ...imgs.map((i) => (i.decode ? i.decode().catch(() => {}) : null))]), 2500)
    .then(hazirlik).then(() => { ilerle(1); return new Promise((r) => setTimeout(r, 180)); }).then(bos).then(kare).then(akici).then(basla);

  // (3) logo yerine çıkar (zemin bordo kalır) -> (4) zemin söner, menü netleşir
  const bitir = (hizli) => {
    if (bitiyor) return; bitiyor = true;
    clearTimeout(sesTm);
    // v222: menü, logo yerine çıkarken (ekran kartında oynayan hareket) bordo perdenin arkasında ilk kez çizilir;
    // eskiden perde açıldığı anda çiziliyordu (A35'te bile menü açılışında kısa takılma)
    root.classList.add('ac-basla', 'ac-hazir');
    for (const an of logo.getAnimations ? logo.getAnimations({ subtree: true }) : []) try { an.finish(); } catch (_) { /* yoksay */ }   // #acilis'in kendi yedek kapanışı değil, yalnız logo
    const cik = az ? 0 : hizli ? 360 : CIK, net = az ? 250 : hizli ? 380 : NET;
    const sonra = () => {
      ov.style.setProperty('--ac-sure', net + 'ms'); root.style.setProperty('--ac-net', net + 'ms');
      ov.classList.add('gidiyor'); root.classList.add('ac-net');
      setTimeout(kapat, net + 30);
    };
    const hedef = document.querySelector('#menu .mm-title');
    const s = logo.getBoundingClientRect(), h = hedef ? hedef.getBoundingClientRect() : null;
    if (cik && h && h.width && logo.animate) {
      const an = logo.animate([{ transform: 'none' }, { transform: `translate(${h.left - s.left}px, ${h.top - s.top}px) scale(${h.width / s.width})` }],
        { duration: cik, easing: 'cubic-bezier(.55,0,.25,1)', fill: 'forwards' });
      an.onfinish = sonra;
    } else sonra();
  };
  ov.addEventListener('pointerdown', () => { if (basladi) bitir(true); });   // v289: yükleme bitmeden atlanmaz
}
