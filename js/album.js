// Lex Stack - Liberti arayüzü: kodla çizilen zincir, mağdur kartı, sonuç kartı bloğu, albüm
import * as lib from './liberti.js';
import { t, getLang, fmtDate } from './i18n.js';
import { fmtNum } from './gunluk.js';
import * as den from './denarius.js';
import { sfx } from './sfx.js';
import { haptic } from './haptic.js';

const $ = (id) => document.getElementById(id);
const f = (n) => fmtNum(n, getLang());
const keyDate = (k) => (k ? fmtDate(new Date(Math.floor(k / 10000), Math.floor(k / 100) % 100 - 1, k % 100, 12).toISOString()) : '');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---- Zincir (SVG, 100×100 görünüm kutusu; portrenin alt üçte birinden geçer) ----
// Sarkan bir eğri üzerinde sırayla yatay halka (oval) ve yandan görünen halka (ince çubuk); ortada asma kilit.
// İki yarı ayrı gruplarda: kırılınca sol yarı sol ucundan, sağ yarı sağ ucundan aşağı döner, kilit düşer.
function halkalar(t0, t1) {
  const P = (u) => { const x = -6 + 112 * u, y = 60 + 15 * 4 * u * (1 - u); return [x, y]; };
  const n = 18;
  let s = '';
  for (let k = 0; k <= n; k++) {
    const u = t0 + (t1 - t0) * (k / n);
    const [x, y] = P(u), [x2, y2] = P(Math.min(1, u + 0.01));
    const a = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI;
    if (k % 2 === 0) s += `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(1)})"><ellipse rx="4.1" ry="2.6" fill="none" stroke="#231c18" stroke-width="2.2"/><ellipse rx="4.1" ry="2.6" fill="none" stroke="#8d8178" stroke-width="1"/><path d="M-2.6 -1.6Q0 -2.7 2.6 -1.6" fill="none" stroke="#d8cfc4" stroke-width=".55" opacity=".85"/></g>`;
    else s += `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(1)})"><rect x="-4" y="-1.25" width="8" height="2.5" rx="1.25" fill="#5d534c" stroke="#231c18" stroke-width=".9"/><path d="M-3 -.4H3" stroke="#bdb2a6" stroke-width=".55"/></g>`;
  }
  return s;
}
const KILIT = '<g class="zk"><path d="M46.4 73.5v-3.2a3.6 3.6 0 017.2 0v3.2" fill="none" stroke="#231c18" stroke-width="2.2"/><path d="M46.4 73.5v-3.2a3.6 3.6 0 017.2 0v3.2" fill="none" stroke="#8d8178" stroke-width="1"/><rect x="44.2" y="73" width="11.6" height="9.4" rx="1.6" fill="#6b5a3a" stroke="#231c18" stroke-width="1"/><rect x="45.2" y="74" width="9.6" height="2" rx="1" fill="#a8916a" opacity=".7"/><circle cx="50" cy="78" r="1.3" fill="#231c18"/><path d="M50 78.6v2" stroke="#231c18" stroke-width="1"/></g>';
export function zincirSvg() {
  return `<svg class="zincir" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g class="zl">${halkalar(0, 0.47)}</g><g class="zr">${halkalar(0.53, 1)}</g>${KILIT}</svg>`;
}

// Portre: img + (özgür değilse) zincir. Yüklenmezse mekânın küçük resmi.
export function portre(i, durum, cls = '') {
  const fig = document.createElement('figure');
  fig.className = 'lb-portre ' + cls + (durum === 'ozgur' ? ' ozgur' : '');
  const img = new Image();
  img.alt = ''; img.decoding = 'async';
  img.onerror = () => { if (!img.dataset.yedek) { img.dataset.yedek = '1'; img.src = lib.yedekUrl(i); } };
  img.src = lib.portreUrl(i);
  fig.appendChild(img);
  if (durum !== 'ozgur') fig.insertAdjacentHTML('beforeend', zincirSvg());
  return fig;
}
// Zinciri kır (kurtuluş anı)
export function kir(fig) {
  if (!fig) return;
  fig.classList.remove('kirik'); void fig.offsetWidth; fig.classList.add('kirik');
}

// Çevrimdışı açılışta mevcut kişinin portresi hazır olsun: menüde bir kez indirilir (sw.js önbellek-önce saklar)
export function onYukle(key) {
  const b = lib.bugun(key);
  if (!b) return;
  const img = new Image(); img.src = lib.portreUrl(b.idx);
}

// İlerleme çubuğu (ödenen / borç)
function cubuk(oran) {
  const d = document.createElement('div'); d.className = 'lb-bar';
  const i = document.createElement('i'); i.style.width = (Math.max(0, Math.min(1, oran)) * 100).toFixed(1) + '%';
  d.appendChild(i); return d;
}
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// ---- Mağdur kartı (Günlük Dava'dan önce) ----
export function magKart(b, caseNo, sceneName) {
  const box = $('magBody');
  box.textContent = '';
  const m = lib.metin(b.idx, getLang()), k = lib.kisi(b.idx);
  box.appendChild(el('p', 'lb-ust', t('daily.btn', { n: caseNo })));
  box.appendChild(portre(b.idx, b.freedToday ? 'ozgur' : 'zincir', 'buyuk'));
  box.appendChild(el('h2', 'lb-ad', m.unvan));
  box.appendChild(el('p', 'lb-hikaye', m.hikaye));
  if (b.freedToday) {
    box.appendChild(el('p', 'lb-ozgur', t('lib.freed') + ' ' + t('lib.comp', { n: f(b.comp) })));
    box.appendChild(el('p', 'lb-not', t('lib.freedToday', { name: k.ad })));
    ekstraDugme(box);
  } else {
    box.appendChild(el('p', 'lb-borc', t('lib.left', { n: f(b.kalan) })));
    box.appendChild(cubuk(1 - b.kalan / b.borc));
    box.appendChild(el('p', 'lb-not', sceneName));
  }
}

// ---- Azat anı (oyun durur): zincir kırılır, kutlama, devam ya da bitir ----
export function azatKart(idx, comp) {
  const box = $('azatBody'), m = lib.metin(idx, getLang()), k = lib.kisi(idx);
  box.textContent = '';
  const fig = portre(idx, 'zincir', 'buyuk');
  box.appendChild(fig);
  box.appendChild(el('h2', 'lb-ozgur lb-baslik', t('lib.justFreed', { name: k.ad })));
  box.appendChild(el('p', 'lb-ad', m.unvan));
  box.appendChild(el('p', 'lb-sonra', m.sonra));
  box.appendChild(el('p', 'lb-comp', comp > 0 ? t('lib.azatComp', { n: f(comp) }) : ''));
  box.appendChild(el('p', 'lb-not', t('lib.azatDevam', { name: k.ad })));
  if (idx === lib.SAYI - 1) box.appendChild(el('p', 'lb-liberator', t('yrd.kazandin')));   // v193: 30. kişi → Liberator kazanıldı
  setTimeout(() => kir(fig), 500);
}

// ---- Sonuç kartı bloğu ----
// r: lib.uygula() sonucu
export function sonucBlok(r) {
  const box = $('libEnd');
  box.textContent = '';
  if (!r) { box.appendChild(el('p', 'lb-not', t('lib.allFree'))); box.hidden = false; return; }
  const k = lib.kisi(r.idx), m = lib.metin(r.idx, getLang());
  const fig = portre(r.idx, r.justFreed ? 'zincir' : r.freedToday ? 'ozgur' : 'zincir', 'kucuk');
  const sag = el('div', 'lb-sag');
  sag.appendChild(el('b', 'lb-ad2', m.unvan));
  if (r.justFreed) {
    sag.appendChild(el('span', 'lb-ozgur', t('lib.justFreed', { name: k.ad })));
    sag.appendChild(el('span', 'lb-comp', t('lib.compWon', { name: k.ad, n: f(r.comp) })));
  } else if (r.freedToday) {
    sag.appendChild(el('span', 'lb-ozgur', t('lib.freed')));
    sag.appendChild(el('span', 'lb-comp', t('lib.comp', { n: f(r.comp) }) + (r.gain ? ' (+' + f(r.gain) + ')' : '')));
  } else {
    sag.appendChild(el('span', '', r.gain ? t('lib.paid', { n: f(r.gain) }) : t('lib.noGain')));
    sag.appendChild(el('span', 'lb-borc', t('lib.left', { n: f(r.kalan) })));
    sag.appendChild(cubuk(1 - r.kalan / lib.borcOf(r.idx)));
  }
  const ust = el('div', 'lb-sonuc'); ust.appendChild(fig); ust.appendChild(sag);
  box.appendChild(ust);
  if (r.freedToday) box.appendChild(el('p', 'lb-sonra', m.sonra));
  if (r.justFreed) box.appendChild(el('p', 'lb-not', lib.kurtarilan() >= lib.SAYI ? t('lib.allFree') : t('lib.tomorrow')));
  if (r.freedToday) ekstraDugme(box);
  box.hidden = false;
  if (r.justFreed) setTimeout(() => kir(fig), 450);
}

// ---- Albüm ----
let acan = null;
// Denarius sikkesi (küçük satır içi simge)
const SIKKE = den.SIKKE;
// Menüdeki bakiye levhası (main.js dailyMenu da yazar)
function menuBakiye(pop) {
  const m = $('menuDen'); if (!m) return;
  m.textContent = f(den.bakiye());
  if (pop) { const b = $('mmDen'); b.classList.remove('dn-pop'); void b.offsetWidth; b.classList.add('dn-pop'); }
}
function odemeAni() { sfx.sikke(); haptic.sikke(); menuBakiye(true); }
// 'Bugün bir dava daha': kurtarılan günde sıradaki kişinin duruşmasını denarius'la aç (main.js 'lex-ekstra' olayını dinler)
function ekstraDugme(box) {
  const key = window.__lexstack && window.__lexstack.gunluk ? window.__lexstack.gunluk.dayKey() : 0;
  if (!key || !lib.ekstraOlur(key)) return;
  const yeter = den.bakiye() >= den.EKSTRA;
  const w = el('div', 'dn-ekstra');
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'mini dn-ekstra-btn';
  btn.innerHTML = esc(t('den.ekstra')) + ' <span class="dn-fiyat">' + SIKKE + f(den.EKSTRA) + '</span>';
  btn.disabled = !yeter;
  btn.addEventListener('click', () => {
    if (!den.harca(den.EKSTRA)) return;
    if (!lib.ekstraAc(key)) { den.ekle(den.EKSTRA); return; }
    odemeAni();
    window.dispatchEvent(new CustomEvent('lex-ekstra'));
  });
  w.appendChild(btn);
  w.appendChild(el('span', 'lb-not', '')).innerHTML = bakiyeHtml();
  box.appendChild(w);
}
function bakiyeHtml() { return SIKKE + '<b>' + f(den.bakiye()) + '</b> ' + esc(t('den.ad')); }
function subYaz() { $('albumSub').innerHTML = esc(t('lib.albumSub', { n: lib.kurtarilan(), m: lib.SAYI })) + ' <span class="dn-bak">' + bakiyeHtml() + '</span>'; }
function izgara() {
  menuBakiye();
  const a = lib.album(), g = $('albumGrid');
  subYaz();
  g.textContent = '';
  a.forEach((e) => {
    const b = document.createElement('button');
    b.type = 'button';
    if (e.durum === 'kilit' && den.acikMi(e.idx)) e = { ...e, durum: 'acik' };
    b.className = 'lb-hucre ' + e.durum;
    if (e.durum === 'kilit') {
      // Kapalı: portre soluk görünür; dokununca denarius ile açma
      const sil = el('span', 'lb-sil'); sil.setAttribute('aria-hidden', 'true');
      const img = new Image(); img.alt = ''; img.decoding = 'async'; img.loading = 'lazy';
      img.onerror = () => img.remove();
      img.src = lib.portreUrl(e.idx);
      sil.appendChild(img); b.appendChild(sil);
      b.appendChild(el('span', 'lb-no', String(e.idx + 1)));
      b.setAttribute('aria-label', t('lib.locked') + ' · ' + (e.idx + 1));
      b.addEventListener('click', () => kilitDetay(e));
    } else {
      b.appendChild(portre(e.idx, e.durum === 'acik' ? 'zincir' : e.durum, 'kare'));
      b.appendChild(el('span', 'lb-isim', lib.kisi(e.idx).ad));
      b.addEventListener('click', () => detay(e));
    }
    g.appendChild(b);
  });
  $('albumGrid').hidden = false; $('albumDetay').hidden = true; $('albumGeri').hidden = true;
}
function detayGoster(d) { $('albumGrid').hidden = true; d.hidden = false; $('albumGeri').hidden = false; d.scrollTop = 0; }
// Kapalı dosya: soluk portre. Sırayla açılır; ilk kapalı dosyada iki adım: önce öde (sikke + portre netleşir), sonra "Dosyayı aç"
function kilitDetay(e) {
  const d = $('albumDetay');
  d.textContent = '';
  const fig = portre(e.idx, 'zincir', 'buyuk'); fig.classList.add('soluk');
  d.appendChild(fig);
  d.appendChild(el('h3', 'lb-ad', t('den.dosya', { n: e.idx + 1 })));
  const cur = lib.album().findIndex((x) => x.durum === 'zincir');
  const ilk = den.ilkKapali(cur, lib.SAYI);
  if (ilk !== e.idx) {
    d.appendChild(el('p', 'lb-hikaye dn-aciklama', t('den.once', { n: ilk + 1 })));
    const git = document.createElement('button');
    git.type = 'button'; git.className = 'mini';
    git.textContent = t('den.git', { n: ilk + 1 });
    git.addEventListener('click', () => kilitDetay({ idx: ilk, durum: 'kilit' }));
    d.appendChild(git);
    detayGoster(d);
    return;
  }
  d.appendChild(el('p', 'lb-hikaye dn-aciklama', t('den.aciklama')));
  // Açık ama henüz kurtarılmamış dosyalar (zincirdeki kişi dahil, aureusla açıldıysa)
  const bekleyen = lib.album().filter((x) => x.durum !== 'ozgur' && den.acikMi(x.idx)).length;
  const fiyat = den.acmaFiyati(bekleyen);
  const yeter = den.bakiye() >= fiyat;
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'big dn-ac';
  btn.innerHTML = esc(t('den.ode')) + ' <span class="dn-fiyat">' + SIKKE + f(fiyat) + '</span>';
  btn.disabled = !yeter;
  const not = el('p', 'lb-not', yeter ? '' : t('den.az'));
  if (bekleyen) d.appendChild(el('p', 'lb-not dn-bekleyen', t('den.bekleyen', { n: bekleyen })));
  btn.addEventListener('click', () => {
    if (!den.ac(e.idx, fiyat)) return;
    odemeAni(); subYaz();
    fig.classList.add('netles'); fig.classList.remove('soluk');
    btn.classList.add('dn-acildi');
    btn.textContent = t('den.ac');
    btn.onclick = () => detay({ ...e, durum: 'acik' });
    not.textContent = '';
    btn.focus({ preventScroll: true });
  }, { once: true });
  d.appendChild(btn);
  d.appendChild(not);
  detayGoster(d);
  if (yeter) btn.focus({ preventScroll: true });
}
function detay(e) {
  const d = $('albumDetay'), m = lib.metin(e.idx, getLang()), k = lib.kisi(e.idx);
  d.textContent = '';
  const fig = portre(e.idx, e.durum === 'acik' ? 'zincir' : e.durum, 'buyuk');
  d.appendChild(fig);
  d.appendChild(el('h3', 'lb-ad', m.unvan));
  d.appendChild(el('p', 'lb-hikaye', m.hikaye));
  const yer = t('court.' + lib.MEKAN + '.full');
  if (e.durum === 'ozgur') {
    d.appendChild(el('p', 'lb-sonra', m.sonra));
    d.appendChild(el('p', 'lb-not', [e.key ? t('lib.when', { date: keyDate(e.key) }) : '', yer].filter(Boolean).join(' · ')));
    d.appendChild(el('p', 'lb-not', t('lib.stats', { d: e.gunler || k.gun, r: e.denemeler || e.gunler || k.gun }) + ' · ' + t('lib.comp', { n: f(e.comp || 0) })));
  } else if (e.durum === 'acik') {
    d.appendChild(el('p', 'lb-borc', t('lib.left', { n: f(lib.borcOf(e.idx)) })));
    d.appendChild(el('p', 'lb-not', t('den.sira', { n: e.idx + 1 })));
  } else {
    d.appendChild(el('p', 'lb-borc', t('lib.left', { n: f(e.kalan) })));
    d.appendChild(cubuk(1 - e.kalan / lib.borcOf(e.idx)));
    d.appendChild(el('p', 'lb-not', yer));
  }
  detayGoster(d);
}
// Atrium Libertatis arka planı (azat anı ve albüm)
export function atrium(on) { const b = $('libBg'); if (b) { if (on) b.classList.add('yuklu'); b.classList.toggle('acik', !!on); } }   // v279: görsel ilk açılışta yüklenir
export function albumAc(opener) {
  acan = opener || null;
  atrium(true);
  izgara();
  $('album').hidden = false;
  $('albumKapat').focus({ preventScroll: true });
}
export function albumKapat() {
  $('album').hidden = true;
  if ($('azat').hidden) atrium(false);
  if (acan && !acan.closest('[hidden]')) acan.focus({ preventScroll: true });
  acan = null;
}
export function albumYenile() { if (!$('album').hidden) izgara(); }
export function initAlbum() {
  $('albumKapat').addEventListener('click', albumKapat);
  $('albumGeri').addEventListener('click', izgara);
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || $('album').hidden) return;
    if (!$('albumDetay').hidden) izgara(); else albumKapat();
  });
}
