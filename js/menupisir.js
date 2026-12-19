// Lex Stack - menü görselini "pişir" (v82): günün saati renklendirmesi (CSS filter + soft-light/multiply katmanları) ve kenar maskesi
// bir kez tuvale uygulanır; menü artık her karede tam ekran filtre/karışım hesaplamaz. Tablet kaydında menü ~20-24 fps'te kalıyordu.
// Görünüm style.css'teki değerlerle birebir (SAAT tablosu oradan kopya; değiştirirsen ikisini birlikte değiştir).
// ctx.filter yoksa (eski Safari) hiçbir şey yapmaz, CSS yolu sürer. Saat/tema değişince yeniden pişirir.
const root = document.documentElement;
const img = document.querySelector('#menu .mm-img:not(.mm-nimg)');
const far = document.querySelector('#menu .mm-far:not(.mm-nfar)');
const destek = (() => { try { const c = document.createElement('canvas').getContext('2d'); return c && 'filter' in c; } catch (_) { return false; } })();

// style.css "Günün saati" ile aynı değerler: [img filtresi, soft-light rengi, multiply rengi, far filtresi]
const SAAT = {
  sabah: ['brightness(1.1) saturate(.88) hue-rotate(-4deg)', 'rgba(150,205,255,.5)', 'rgba(238,246,255,1)', 'brightness(.9) saturate(.9) hue-rotate(-4deg)'],
  gun: ['brightness(1.14) saturate(.9) hue-rotate(-8deg)', 'rgba(110,190,255,.6)', 'rgba(255,250,240,1)', 'brightness(.95) saturate(.92) hue-rotate(-8deg)'],
  aksam: ['none', null, null, 'brightness(.82) saturate(1.05)'],
  gece: ['brightness(1) saturate(.8) hue-rotate(2deg)', null, null, 'brightness(.66) saturate(.7) hue-rotate(8deg)'],   // gece: elle boyanmış gece görseli; CSS'te .mm-img gece filtresi ona da uygulanıyor (özgüllük)
};
// v282: decode() görseli ana iş parçacığının dışında çözer (yalnız onload beklemek çözmeyi ilk çizim anına bırakıyordu)
const yukle = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => { if (i.decode) i.decode().then(() => res(i), () => res(i)); else res(i); }; i.onerror = rej; i.src = src; });
const saatAl = () => (['sabah', 'gun', 'aksam', 'gece'].find((k) => root.classList.contains('saat-' + k)) || 'aksam');

let anahtar = '', cv = null, sira = 0, kaynak = null, kaynakK = '', sonK = '';
// v110: düşük bellekli cihaz (00-android.js): menü gizliyken (oyunda) pişmiş tuval bırakılır, menüye dönünce yeniden pişirilir
const AZ = !!window.__lsAzBellek;
// v89: uzak (bulanık yan) görsel + ana görsel + güneş ışıkları ekran boyutunda TEK tuvalde birleşir. Tablette menüde
// bir blok kıpırdayınca tüm katmanlar her karede yeniden birleştiriliyordu (gövde zemini, menü rengi, yanlar, görsel,
// ışık...): bunlar kapatılınca 35-50 → 55-60 fps. Işıkların yavaş nefesi bu yüzden sabit (ortalama parlaklık).
const bgEl = document.querySelector('#menu .mm-bg');
const menuEl = document.getElementById('menu');
const radial = (size, stops) => {
  const e = document.createElement('canvas'); e.width = e.height = size;
  const x = e.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) g.addColorStop(o, col);
  x.fillStyle = g; x.fillRect(0, 0, size, size); return e;
};
// menucanli.js ile aynı ışıklar (glowA/B yaz, glowC/D kış) ve ortalama alfa değerleri
const ISIK = {
  yaz: [radial(128, [[0, 'rgba(255,196,110,0.55)'], [0.4, 'rgba(255,170,90,0.22)'], [1, 'rgba(255,150,80,0)']]), 0.55 * 0.5,
        radial(128, [[0, 'rgba(255,214,150,0.45)'], [0.5, 'rgba(255,190,120,0.14)'], [1, 'rgba(255,180,110,0)']]), 0.5 * 0.32],
  kis: [radial(128, [[0, 'rgba(190,215,255,0.5)'], [0.45, 'rgba(160,195,245,0.18)'], [1, 'rgba(150,185,240,0)']]), 0.5 * 0.3,
        radial(128, [[0, 'rgba(225,238,255,0.45)'], [0.5, 'rgba(200,225,255,0.13)'], [1, 'rgba(190,215,255,0)']]), 0.45 * 0.2],
};
function birlestir() {
  if (!kaynak || !bgEl) return;
  const W = menuEl.clientWidth || innerWidth, H = menuEl.clientHeight || innerHeight;
  if (!W || !H) return;
  const k = kaynakK + '|' + W + 'x' + H;
  if (k === anahtar) return;
  const { c: anaC, d: uzakC, saat, kis } = kaynak;
  const iw = H * 1438 / 2576, ix = (W - iw) / 2;
  const z = Math.min(Math.min(devicePixelRatio || 1, 2), Math.max(1, anaC.width / iw));   // v279: en çok 2x   // ekran çözünürlüğü, ama görselin kendi çözünürlüğünden fazla değil
  const e = document.createElement('canvas'); e.width = Math.round(W * z); e.height = Math.round(H * z); e.className = 'mm-tek';
  const x = e.getContext('2d'); x.setTransform(z, 0, 0, z, 0, 0);
  x.fillStyle = '#173a58'; x.fillRect(0, 0, W, H);
  if (W / H > 0.558) {   // dar ekranda (style.css max-aspect-ratio 558/1000) uzak görsel yok
    const fx = -0.06 * W, fy = -0.06 * H, fw = 1.12 * W, fh = 1.12 * H, sc = Math.max(fw / uzakC.width, fh / uzakC.height);
    const dw = uzakC.width * sc, dh = uzakC.height * sc;
    x.drawImage(uzakC, fx + (fw - dw) / 2, fy + (fh - dh) / 2, dw, dh);
  }
  x.drawImage(anaC, ix, 0, iw, H);
  // ışıklar: kendi saydam katmanlarında 'lighter' ile toplanıp üste normal biner (menucanli'deki ayrı tuvalle aynı)
  const gm = saat === 'gece' ? 0.15 : 1, [gA, aA, gB, aB] = kis ? ISIK.kis : ISIK.yaz;
  const t = document.createElement('canvas'); t.width = Math.max(1, Math.round(W / 2)); t.height = Math.max(1, Math.round(H / 2));
  const tx = t.getContext('2d'); tx.setTransform(0.5, 0, 0, 0.5, 0, 0); tx.globalCompositeOperation = 'lighter';
  tx.globalAlpha = aA * gm; { const R = iw * 0.62; tx.drawImage(gA, ix + 0.02 * iw - R, 0.5 * H - R, 2 * R, 2 * R); }
  tx.globalAlpha = aB * gm; { const R = iw * 0.5; tx.drawImage(gB, ix + 0.5 * iw - R, 0.44 * H - R, 2 * R, 2 * R); }
  x.drawImage(t, 0, 0, W, H);
  if (cv) cv.remove();
  cv = e; bgEl.insertBefore(e, bgEl.firstChild);
  anahtar = k;
  root.classList.add('pis', 'pis2');
  dispatchEvent(new Event('lex-pis'));   // v302: menü denizi (menusu.js) dokusunu yeniler
  if (AZ) { kaynak = null; sonK = kaynakK; kaynakK = ''; }   // v110: tam boy ara görseller (~10 MB) tutulmaz; ekran boyu değişirse yeniden yüklenir
}
// Tema tablosu: VIP tema kodu -> menü görseli öneki (img/menu-<önek>*.webp). v151: Constantinopolis = Ayasofya'lı görseller (ays).
const GORSEL = { constantinopolis: 'ays', ephesus: 'efs', atlantis: 'atl', petra: 'ptr', segovia: 'sgv', stonehenge: 'sth', alexandria: 'alx', colosseum: 'kol', babylon: 'bbl', chichen: 'chi', gugong: 'gug' };   // ptr: Manastır (Ad-Deir), dağa oyulmuş, merdivenli (v181; v178'de Hazine'ydi); gece kese mumları   // atl: Neptün sarayı (deniz kabuğu kapı), su altı   // efs: Celsus Kütüphanesi, solda Ege, sağda Bülbül Dağı
async function pisir() {
  if (!destek || !img) return;
  const vip = GORSEL[window.__lsVip] || '';   // v132: VIP tema menü görseli (img/menu-<önek>[-gece][-uzak].webp)
  const saat = saatAl(), kis = !vip && root.classList.contains('kis'), k = saat + (kis ? '-kis' : '') + (vip ? '-' + vip : '');
  if (k === kaynakK) { birlestir(); return; }
  if (AZ && k === sonK && cv && anahtar.endsWith('|' + boyut())) return;   // v110: zaten bu saat/temada pişmiş
  if (AZ && menuEl.hidden) return;   // v110: oyundayken pişirme; menüye dönünce
  const no = ++sira;
  const ad = (vip ? 'img/menu-' + vip : 'img/menu-tapinak' + (kis ? '-kis' : '')) + (saat === 'gece' ? '-gece' : '');
  let a, b;
  try { [a, b] = await Promise.all([yukle(ad + '.webp'), yukle(ad + '-uzak.webp')]); } catch (_) { return; }
  if (no !== sira) return;
  const [fi, soft, mult, ff] = SAAT[vip && saat !== 'gece' ? 'aksam' : saat];   // v258: VIP temalarda gündüz renklendirmesi yok (ışık görsele boyalı)
  // ana görsel: filtre + iki renk katmanı (yalnız görselin olduğu yere: source-atop) + kenar maskesi (yanlarda %5 saydamlaşma)
  // CSS'te filtre .mm-img'in tamamına (renk katmanları dahil) uygulanır: önce katmanlar, sonra filtre
  const t = document.createElement('canvas'); t.width = a.naturalWidth; t.height = a.naturalHeight;
  const tx = t.getContext('2d'); tx.drawImage(a, 0, 0);
  if (soft) { tx.globalCompositeOperation = 'soft-light'; tx.fillStyle = soft; tx.fillRect(0, 0, t.width, t.height); }
  if (mult) { tx.globalCompositeOperation = 'multiply'; tx.fillStyle = mult; tx.fillRect(0, 0, t.width, t.height); }
  const c = document.createElement('canvas'); c.width = t.width; c.height = t.height; c.className = 'mm-pis';
  const x = c.getContext('2d');
  x.filter = fi; x.drawImage(t, 0, 0); x.filter = 'none';
  x.globalCompositeOperation = 'destination-in';
  const g = x.createLinearGradient(0, 0, c.width, 0);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.05, '#000'); g.addColorStop(0.95, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
  // yan bulanık zemin (küçük görsel; filtre pişmiş)
  const d = document.createElement('canvas'); d.width = b.naturalWidth; d.height = b.naturalHeight; d.className = 'mm-pis';
  const y = d.getContext('2d'); y.filter = ff; y.drawImage(b, 0, 0);
  if (no !== sira) return;
  kaynak = { c, d, saat, kis }; kaynakK = k;
  birlestir();
}
const boyut = () => (menuEl.clientWidth || innerWidth) + 'x' + (menuEl.clientHeight || innerHeight);
addEventListener('resize', () => { clearTimeout(birlestir.t); birlestir.t = setTimeout(() => { if (kaynak) birlestir(); else if (AZ) pisir(); }, 200); });
if (AZ && menuEl) {
  new MutationObserver(() => {
    if (menuEl.hidden) { if (cv) { cv.width = cv.height = 0; cv.remove(); cv = null; } anahtar = ''; sonK = ''; }
    else pisir();
  }).observe(menuEl, { attributes: true, attributeFilter: ['hidden'] });
}
// Saat/tema sınıfı değişince yeniden pişir (menucanli dakikada bir __lsSaat() çağırır)
let tm = 0;
let sonSinif = '';
new MutationObserver(() => { const k = (root.className.match(/(saat-\w+|kis\b|vip-\w+)/g) || []).join(); if (k === sonSinif) return; sonSinif = k; if (root.classList.contains('ac-yuk')) return; clearTimeout(tm); tm = setTimeout(pisir, 60); }).observe(root, { attributes: true, attributeFilter: ['class'] });
// İlk pişirme açılış animasyonunu takıltmasın: açılış bitince ya da boş anda
if (root.classList.contains('acilis')) { /* v289: yükleme ekranında main.js __lsHazirla çağırır */ }
else pisir();
window.__menuPisir = { pisir, get anahtar() { return anahtar; }, get tuval() { return cv; } };
