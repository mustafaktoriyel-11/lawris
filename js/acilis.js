// Lex Stack - açılış animasyonu (v77). Görünüm style.css "#acilis"te; animasyon html.ac-basla gelene dek ilk karede bekler.
// Sıra: (1) Android açılış ekranı kalkar ve logo katmanları yüklenir -> (2) taş belirir, A düşer, yuvaya çarpar (tok ses + sarsıntı),
// "eksik taş" duruşuna seker -> (3) menü hazır olunca logo bordo zeminde menüdeki yerine çıkar -> (4) zemin söner, menü soluk ve
// bulanık hâlden netleşir. Ekrana dokunmak atlar (atlama düğmesi yok, kullanıcı kararı).
// Bitince <html class="acilis"> kalkar ve 'lex-acilis' olayı yayınlanır (menusoz.js bunu bekler).
import { sfx } from './sfx.js';
import { music } from './music.js';
import { haptic } from './haptic.js';

const root = document.documentElement;
// v289/v291 yükleme ekranı: bütün hazırlık (sesler, taşlar, tahta, menü görseli, ilk mekân) logo düştükten sonra, duran logonun altında biter; menüye arkada iş kalmadan geçilir. En çok YUK_EN_COK bekler (kullanıcı onayı: "gerekiyorsa 10 saniye"); işleri main.js __lsHazirla verir.
const YUK_EN_COK = 10000;
const ov = document.getElementById('acilis');
// v197: hareket azaltma açık olsa da düşüş oynar (J8'de 'animasyonları kaldır' açıkken A hiç düşmüyordu; kısa, tek seferlik bir düşüş)
const az = false;
const CARPMA = 800, A_SON = 1300, BEKLE = 250, CIK = 650, NET = window.__lsAzBellek ? 420 : 700, EN_COK = 6500;   // ms

function kapat() {
  root.classList.remove('acilis', 'ac-net', 'ac-hazir', 'ac-on', 'ac-yuk', 'ac-bar');
  if (ov) ov.classList.add('bitti');
  dispatchEvent(new Event('lex-acilis'));
}

if (root.classList.contains('gecis')) {
  // v294: tema/aslan değişimi: yeni sayfa da aynı hazırlığı #gecis örtüsünün altın çubuğuyla yapar; bitince örtü açılır (magaza.js gecisBitir 'lex-gecis' bekler)
  window.__lsYukle = true;
  const i = document.querySelector('#gecis .gc-cubuk i'), ilerle = (k) => { if (i) i.style.transform = 'scaleX(' + Math.max(0.03, Math.min(1, k)).toFixed(3) + ')'; };
  const bek = (ms) => new Promise((r) => setTimeout(r, ms));
  const modul = new Promise((r) => { if (window.__lsHazirla) r(); else addEventListener('lex-modul', r, { once: true }); });
  Promise.race([modul.then(() => window.__lsHazirla(ilerle, YUK_EN_COK - 600)).catch(() => {}), bek(YUK_EN_COK)])
    .then(() => { ilerle(1); return bek(350); }).then(() => { root.classList.remove('ac-yuk'); kapat(); dispatchEvent(new Event('lex-basla')); return bek(250); })   // menü örtünün altında başlar
    .then(() => { window.__lsGecisHazir = true; dispatchEvent(new Event('lex-gecis')); });
} else if (!ov || ov.classList.contains('bitti')) kapat();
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
  // v292: ses, görüntüyle aynı anda duyulsun: hardDrop'ta tok vuruş hışırtıdan ~104 ms sonra gelir, üstüne telefonun ses çıkış gecikmesi eklenir; ses o kadar erken istenir
  const sesOnce = () => { let g = 0.1; try { const k = music.core(), c = k && k.ctx; if (c) g = c.outputLatency > 0 ? c.outputLatency : (c.baseLatency || 0.03) * 3; } catch (_) { /* yoksay */ } return 104 + Math.max(20, Math.min(400, g * 1000)); };
  const vurus = () => { try { sfx.hardDrop('kanun', 6); } catch (_) { /* ses hazır değil */ } };
  const carp = () => {
    logo.classList.add('sars');
    try { haptic.lock(); } catch (_) { /* yoksay */ }
  };
  // v291 (kullanıcı fikri): logo hemen düşer (o sırada hiçbir iş çalışmaz), sonra duran logonun altında altın çubukla yüklenir, bitince logo menüdeki yerine çıkar
  const basla = () => {
    if (basladi || bitiyor) return;
    basladi = true; t0 = performance.now();
    root.classList.add('ac-basla');
    sesTm = setTimeout(carp, CARPMA); setTimeout(vurus, Math.max(0, CARPMA - sesOnce()));
    setTimeout(yukleme, A_SON + BEKLE);
  };
  const cubuk = ov.querySelector('.ac-cubuk i'), ilerle = (k) => { if (cubuk) cubuk.style.transform = 'scaleX(' + Math.max(0.03, Math.min(1, k)).toFixed(3) + ')'; };
  let yuklendi = false;
  const yukleme = () => {
    window.__lsYukle = true; root.classList.add('ac-bar');
    sinir(modul.then(() => window.__lsHazirla(ilerle, YUK_EN_COK - 600)).catch(() => {}), YUK_EN_COK)
      .then(() => sinir(Promise.all([gorsel(), yukle((document.querySelector('.mm-title img') || {}).src || 'img/logo-lexstack.svg'), document.fonts ? document.fonts.ready : null]), 3000))
      .then(() => { ilerle(1); return new Promise((r) => setTimeout(r, 380)); })   // çubuk dolduğu görülsün
      .then(() => { root.classList.remove('ac-bar'); return new Promise((r) => setTimeout(r, 200)); }).then(bos).then(kare).then(akici)
      .then(() => { yuklendi = true; root.classList.remove('ac-yuk'); dispatchEvent(new Event('lex-basla')); bitir(false); });   // müzik şimdi başlar (main.js)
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
  // Modül (main.js) hazır + yalnız düşüş sesi yüklü olunca düş (sesler en çok 1,2 sn beklenir)
  const modul = new Promise((r) => { if (window.__lsHazirla) r(); else addEventListener('lex-modul', r, { once: true }); });
  sinir(Promise.all([window.__lsSplash || null, ...imgs.map((i) => (i.decode ? i.decode().catch(() => {}) : null))]), 2500)
    .then(() => sinir(modul.then(() => sinir(window.__lsDususSesi && window.__lsDususSesi(), 1200)).catch(() => {}), 8000)).then(bos).then(kare).then(akici).then(basla);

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
  ov.addEventListener('pointerdown', () => { if (yuklendi) bitir(true); });   // yükleme bitmeden atlanmaz
}
