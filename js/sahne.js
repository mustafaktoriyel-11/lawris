// Lex Stack - boyalı mekân arka planları (img/sahne/*.webp, 1080x1920 dikey)
// Tembel yükleme: yalnız şimdiki ve sıradaki mekân; çözülmüş görsel bir kez ofscreen tuvale "cover" olarak çizilir ve önbelleğe alınır.
// Oyun sırasında kare başına filtre yok: sönük sürüm tuvale bir kez pişirilir (altta hafif koyu geçiş); renkli sürüm ışık geçişinde kullanılır.
const FILES = ['1-forum', '2-bazilika', '3-rostra', '4-tabularium', '5-curia', '6-capitolium', '7-palatium', '8-pantheon'];
export const SCENE_COUNT = FILES.length;
export const sceneUrl = (lv) => 'img/sahne/' + FILES[mod(lv)] + '.webp';
export const thumbUrl = (lv) => 'img/sahne/t' + (mod(lv) + 1) + '.webp';
function mod(lv) { return ((Math.floor(lv) % SCENE_COUNT) + SCENE_COUNT) % SCENE_COUNT; }

const st = {};   // lv -> { s: 'load' | 'ok' | 'err', img }
const cache = {};   // lv -> { key, col, mut }

export function load(lv) {
  lv = mod(lv);
  let e = st[lv];
  if (e) return e;
  e = st[lv] = { s: 'load', img: new Image() };
  e.img.decoding = 'async';
  e.img.onload = () => { const done = () => { e.s = 'ok'; }; if (e.img.decode) e.img.decode().then(done, done); else done(); };
  e.img.onerror = () => { e.s = 'err'; };
  e.img.src = sceneUrl(lv);
  return e;
}
// 'load' | 'ok' | 'err'
export function status(lv) { return load(lv).s; }
// Şimdiki ve sıradaki mekânı hazırla; diğerlerinin belleğini bırak
export function want(lv, keep) {
  lv = mod(lv);
  load(lv); load(lv + 1);
  const keepSet = new Set([lv, mod(lv + 1), ...(keep || []).map(mod)]);
  for (const k in cache) if (!keepSet.has(+k)) delete cache[k];
  for (const k in st) if (!keepSet.has(+k) && st[k].s === 'ok') delete st[k];
}
function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
// "cover" yerleşim: yatay ortalı, dikeyde yapı (orta) görünür kalacak şekilde ay = 0.4
function cover(c, img, w, h) {
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.drawImage(img, (w - iw) / 2, (h - ih) * 0.4, iw, ih);
}
// { col: tam renkli, mut: oyun sırasındaki okunaklı sürüm } ya da hazır değilse null
export function variants(lv, w, h) {
  lv = mod(lv);
  const e = load(lv);
  if (e.s !== 'ok') return null;
  const key = w + 'x' + h;
  let v = cache[lv];
  if (v && v.key === key) return v;
  const col = mk(w, h); cover(col.getContext('2d'), e.img, col.width, col.height);
  const mut = mk(w, h), c = mut.getContext('2d');
  c.drawImage(col, 0, 0);
  // yığının oturduğu alt bölgede hafif koyulaşma + üstte çok hafif: parçalar ve ızgara her zeminde okunur
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(6,12,34,0.10)'); g.addColorStop(0.45, 'rgba(6,12,34,0.04)'); g.addColorStop(0.72, 'rgba(6,12,34,0.22)'); g.addColorStop(1, 'rgba(6,12,34,0.38)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  return (cache[lv] = { key, col, mut });
}
export function dropCache() { for (const k in cache) delete cache[k]; }
