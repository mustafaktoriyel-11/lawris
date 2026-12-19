// Lex Stack - boyalı mekân arka planları (img/sahne/*.webp, 1080x1920 dikey)
// Tembel yükleme: yalnız şimdiki ve sıradaki mekân; çözülmüş görsel bir kez ofscreen tuvale "cover" olarak çizilir ve önbelleğe alınır.
// Oyun sırasında kare başına filtre yok: sönük sürüm tuvale bir kez pişirilir (altta hafif koyu geçiş); renkli sürüm ışık geçişinde kullanılır.
const FILES = ['1-forum', '2-bazilika', '3-rostra', '4-tabularium', '5-curia', '6-vesta', '7-palatium', '8-pantheon'];
export const SCENE_COUNT = FILES.length;
// Ek sahneler: normal oyunun 8'li döngüsüne girmez, yalnız açıkça istenince (id >= 100). gece: gece görseli varsa dosya adı
// 100 = Satürn Tapınağı (Liberati'nin mekânı); gece saatlerinde (html saat-gece, __lsSaat) gece sürümü kullanılır
export const SATURN = 100;
// 101 = Concilium Deorum (tanrıların divanı): Pantheon'dan sonraki gizli mekân; sonsuz modun tamamı burada geçer
export const CONCILIUM = 101;
const EXTRA = { [SATURN]: { file: '10-saturn', gece: '10-saturn-gece', thumb: 't10' }, [CONCILIUM]: { file: '11-concilium', thumb: 't11' } };
// Normal döngüde sıradaki mekân (önceden yükleme / ön pişirme): Pantheon'dan sonra Concilium; ek sahnelerin sıradakisi yok
export const nextOf = (lv) => (EXTRA[lv] ? -1 : mod(lv) === SCENE_COUNT - 1 ? CONCILIUM : mod(lv) + 1);
// v309: Concilium sabah sisiyle değil, doğrudan öğle ışığıyla (görselin kendi rengi) açılır, sonra ikindi altınına döner: zirve girildiği anda görünsün (27 aşama ölçümü: giriş renkleri Forum I ile %95 aynıydı)
export const asamaTaban = (lv) => (lv === CONCILIUM ? 1 : 0);
const geceMi = () => { try { return (window.__lsSaat ? window.__lsSaat() : '') === 'gece'; } catch (_) { return false; } };
const extraFile = (x) => (x.gece && geceMi() ? x.gece : x.file);
export const isNight = (lv) => { const x = EXTRA[lv]; return !!(x && x.gece && geceMi()); };
export const sceneUrl = (lv) => 'img/sahne/' + (EXTRA[lv] ? extraFile(EXTRA[lv]) : FILES[mod(lv)]) + '.webp';
export const thumbUrl = (lv) => 'img/sahne/' + (EXTRA[lv] ? EXTRA[lv].thumb : 't' + (mod(lv) + 1)) + '.webp';
function mod(lv) { return EXTRA[lv] ? lv : ((Math.floor(lv) % SCENE_COUNT) + SCENE_COUNT) % SCENE_COUNT; }

const st = {};   // lv -> { s: 'load' | 'ok' | 'err', img }
const cache = {};   // lv -> { key, col, mut }

export function load(lv) {
  lv = mod(lv);
  let e = st[lv];
  const url = sceneUrl(lv);
  if (e && e.url === url) return e;
  if (e) delete cache[lv];   // saat değişti (gündüz <-> gece): yeni görsel
  e = st[lv] = { s: 'load', img: new Image(), url };
  e.img.decoding = 'async';
  e.img.onload = () => { const done = () => { e.s = 'ok'; olcekle(e); }; if (e.img.decode) e.img.decode().then(done, done); else done(); };
  e.img.onerror = () => { e.s = 'err'; };
  e.img.src = url;
  return e;
}
// 'load' | 'ok' | 'err'
export function status(lv) { return load(lv).s; }
// Şimdiki ve sıradaki mekânı hazırla; diğerlerinin belleğini bırak
export function want(lv, keep) {
  lv = mod(lv);
  const nx = nextOf(lv);
  load(lv); if (nx >= 0) load(nx);
  const keepSet = new Set([lv, nx >= 0 ? nx : lv, ...(keep || []).map(mod)]);
  for (const k in cache) if (!keepSet.has(+k)) delete cache[k];
  for (const k in st) if (!keepSet.has(+k) && st[k].s === 'ok') { if (st[k].bm && st[k].bm.close) st[k].bm.close(); delete st[k]; }
}
// v199: mekân görseli tahta boyuna tarayıcının arka plan iş parçacığında ölçeklenir (createImageBitmap); ana iş parçacığında yalnız kopya.
// J8: yeni mekânda 'önPişirme'/'sahneRengi' 150–300 ms (büyük görseli ana iş parçacığında küçültmek). Boy ilk variants çağrısında öğrenilir.
let hedef = null;
function olcekle(e) {
  if (!hedef || !window.createImageBitmap || e.s !== 'ok') return;
  const W = Math.max(1, Math.round(hedef.w)), H = Math.max(1, Math.round(hedef.h)), key = W + 'x' + H;
  if (e.bmKey === key || e.bmYap === key) return;
  const nw = e.img.naturalWidth, nh = e.img.naturalHeight, k = Math.max(W / nw, H / nh);
  const sx = -((W - nw * k) / 2) / k, sy = -((H - nh * k) * 0.4) / k;
  e.bmYap = key;
  // v203: kaynak <img> değil blob: <img>'den createImageBitmap Chrome'da ana iş parçacığında çözüp küçültüyor (J8 benzetimi: 169 ms, mekân değişimine denk);
  // blob kaynağında çözme + küçültme arka planda. Blob alınamazsa ölçekleme yapılmaz, variants eski yolla (cover) çizer.
  const blob = e.blob ? Promise.resolve(e.blob) : fetch(e.url).then((r) => (r.ok ? r.blob() : Promise.reject(new Error('blob')))).then((b) => (e.blob = b));
  blob.then((b) => createImageBitmap(b, sx, sy, W / k, H / k, { resizeWidth: W, resizeHeight: H, resizeQuality: 'high' }))
    .then((bm) => { if (e.bmYap !== key) { bm.close && bm.close(); return; } if (e.bm && e.bm.close) e.bm.close(); e.bm = bm; e.bmKey = key; e.bmYap = null; },
      () => { e.bmYap = null; });
}
export function hedefAyarla(w, h) { if (hedef && hedef.w === w && hedef.h === h) return; hedef = { w, h }; for (const k in st) olcekle(st[k]); }
function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
// "cover" yerleşim: yatay ortalı, dikeyde yapı (orta) görünür kalacak şekilde ay = 0.4
function cover(c, img, w, h) {
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.drawImage(img, (w - iw) / 2, (h - ih) * 0.4, iw, ih);
}
// Gün ışığı: aşama başına bir kez pişirilen renk derecesi (0 sabah, 1 öğle = görselin kendi rengi, 2 ikindi). Kare başına filtre yok.
function grade(c, w, h, stage) {
  const fill = (op, style, a) => { c.globalCompositeOperation = op; c.globalAlpha = a; c.fillStyle = style; c.fillRect(0, 0, w, h); };
  c.save();
  if (stage === 0) {   // sabah: ferah, soluk soğuk ışık; biraz düşük kontrast, camgöbeği/lavanta gölge kaldırma
    fill('saturation', 'rgb(128,128,128)', 0.2);
    fill('source-over', 'rgb(150,168,196)', 0.1);   // kontrastı hafif düşür
    fill('soft-light', 'rgb(150,200,255)', 0.55);
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(200,205,255,0.26)'); g.addColorStop(0.6, 'rgba(170,225,245,0.18)'); g.addColorStop(1, 'rgba(120,190,215,0.2)');
    fill('screen', g, 1);
    fill('screen', 'rgb(255,255,255)', 0.1);
  } else if (stage === 2) {   // ikindi: altın/kehribar, biraz daha kontrast; gökte şeftali, taşta krem
    c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 0.25; c.drawImage(c.canvas, 0, 0);
    fill('soft-light', 'rgb(255,162,60)', 0.58);
    fill('multiply', 'rgb(255,236,214)', 0.2);
    const g = c.createLinearGradient(0, h * 0.5, 0, 0); g.addColorStop(0, 'rgba(255,196,130,0.08)'); g.addColorStop(1, 'rgba(255,170,120,0.26)');
    fill('screen', g, 1);   // gökte şeftali
    const g1 = c.createLinearGradient(w, h * 0.35, w * 0.1, h * 0.55); g1.addColorStop(0, 'rgba(255,175,70,0.7)'); g1.addColorStop(1, 'rgba(255,150,50,0)');
    fill('soft-light', g1, 1);
    const g2 = c.createLinearGradient(0, h * 0.25, 0, h * 0.65); g2.addColorStop(0, 'rgba(255,190,100,0)'); g2.addColorStop(0.5, 'rgba(255,180,90,0.2)'); g2.addColorStop(1, 'rgba(255,180,90,0)');
    fill('screen', g2, 1);
  }
  c.restore();
}
// { col: tam renkli, mut: oyun sırasındaki okunaklı sürüm } (aşamaya göre derecelenmiş) ya da hazır değilse null
// keep: bu çağrıda ayrıca bellekte tutulacak aşamalar (örn. solmakta olan eski aşama); yalnız şimdiki + sıradaki dereceler saklanır
// bekle: önceden hazırlama çağrısı: taban henüz yoksa ve arka plan bitmap'i hazır değilse eşzamanlı kurma, null dön (v208)
export function variants(lv, w, h, stage, keep, bekle) {
  lv = mod(lv); stage = stage === 0 || stage === 2 ? stage : 1;
  if (stage < asamaTaban(lv)) stage = asamaTaban(lv);
  if (isNight(lv)) stage = 1;   // gece görseli kendi ışığıyla: sabah/ikindi derecesi uygulanmaz
  // v133: Orta grafikte (J8 gibi telefonlarda Otomatik) sabah/ikindi derecesi pişirilmez: her pişirme J8'de 100–200 ms takılmaydı (Deneme raporu önPişirme x8)
  try { if (window.__lsGrafikDusuk) stage = 1; } catch (_) { /* yoksay */ }
  const e = load(lv);
  if (e.s !== 'ok') return null;
  const key = w + 'x' + h;
  let v = cache[lv];
  if ((!v || v.key !== key) && bekle && !(e.bm && e.bmKey === Math.max(1, Math.round(w)) + 'x' + Math.max(1, Math.round(h)))) {
    if (!hedef || hedef.w !== w || hedef.h !== h) hedef = { w, h };
    olcekle(e); return null;
  }
  if (!v || v.key !== key) {
    if (!hedef || hedef.w !== w || hedef.h !== h) { hedef = { w, h }; for (const k in st) olcekle(st[k]); }
    const tb = performance.now(); const base = mk(w, h), bc = base.getContext('2d');
    const bmVar = !!(e.bm && e.bmKey === base.width + 'x' + base.height);
    if (bmVar) bc.drawImage(e.bm, 0, 0); else cover(bc, e.img, base.width, base.height);
    if (window.__lsOlay) window.__lsOlay('sahneTaban' + (bmVar ? 'B' : 'K') + Math.round(performance.now() - tb));   // v208 tanı: B arka plan, K eşzamanlı
    v = cache[lv] = { key, base, g: {} };
  }
  // sıradaki aşama da saklanır; son aşamada sıradaki mekân yoksa (Concilium: sonsuz turlar aynı sahnede) yeni turun sabahı
  const keepSet = new Set([stage, stage < 2 ? stage + 1 : nextOf(lv) < 0 ? asamaTaban(lv) : 2, ...(keep || [])]);
  for (const k in v.g) if (!keepSet.has(+k)) delete v.g[k];
  let r = v.g[stage];
  if (r) return r;
  const t0 = performance.now();   // v111: ?fps=1 donma günlüğü (sahne rengi pişirme)
  let col = v.base;
  if (stage !== 1) { col = mk(w, h); const cx = col.getContext('2d'); cx.drawImage(v.base, 0, 0); grade(cx, col.width, col.height, stage); }
  // v199: Orta grafikte ayrı 'mut' tuvali yok: gölge degradesi doğrudan taban tuvaline (tam boy tuval + kopya J8'de 'sahneRengi' 300 ms);
  // silme parlamasının açtığı renk de bu yüzden alt kısımda hafif koyu (fark çok az)
  let dusuk = false; try { dusuk = !!window.__lsGrafikDusuk; } catch (_) { /* yoksay */ }
  if (!dusuk && v.grad) { delete cache[lv]; return variants(lv, w, h, stage, keep, bekle); }   // Yüksek'e geçildi: degradeli taban yeniden kurulur
  const ust = dusuk && stage === 1, mut = ust ? col : mk(w, h), c = mut.getContext('2d');
  if (mut !== col) c.drawImage(col, 0, 0);
  if (ust && v.grad) return (v.g[stage] = { col, mut });   // degrade zaten tabanda: ikinci kez binmesin
  if (ust) v.grad = true;
  // yığının oturduğu alt bölgede hafif koyulaşma + üstte çok hafif: parçalar ve ızgara her zeminde okunur
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(6,12,34,0.10)'); g.addColorStop(0.45, 'rgba(6,12,34,0.04)'); g.addColorStop(0.72, 'rgba(6,12,34,0.22)'); g.addColorStop(1, 'rgba(6,12,34,0.38)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  { const d = performance.now() - t0; if (window.__lsOlay && d >= 20) window.__lsOlay('sahneRengi' + Math.round(d)); }   // v208: kısaysa taban işareti görünsün
  return (v.g[stage] = { col, mut });
}
export function dropCache() { for (const k in cache) delete cache[k]; }
