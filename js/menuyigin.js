// Lex Stack - ana menü "attract mode": oyunun gerçek parçaları gökten süzülür, dönüp hedef sütuna yönelir,
// plazadaki yığına oturur; dolan satır altın ışıkla silinir. Yığın önbellekte (statik tuval), düşen parça
// ayrı bir tuvalde kirli-dikdörtgenle çizilir; hareket yokken hiç çizim yapılmaz.
import './menucanli.js';
import { TYPES, cellsOf, sizeOf, hasCell, getSprite, activeSprite, cutSprite, getMarbleSprite } from './pieces.js';
// Menü bir vitrin: parçalar renkli kalır (mermer dönüşümü yalnız oyunda)
const MERMER = false;

const menu = document.getElementById('menu');
const mk = (cls) => { const e = document.createElement('canvas'); e.className = 'deco menu-yigin ' + cls; e.setAttribute('aria-hidden', 'true'); menu.appendChild(e); return e; };
const stCv = mk('menu-yigin-st'), fxCv = mk('menu-yigin-fx');
// v283: düşen blok ve iniş hayaleti kendi boylarında küçük tuvaller: bir kez çizilir, sonra yalnız konum/dönüş/saydamlık değişir (ekran kartında kayar).
// Eskiden uçuş boyunca büyük fx tuvali saniyede 60 kez yenileniyordu (menü işlemci yükünün ~üçte biri). Sıra: yığın < hayalet < gölge < hat < gövde < efektler
const kat = {}; for (const k of ['hay', 'gol', 'hat', 'gov']) { const e = mk('menu-yigin-uc'); menu.insertBefore(e, fxCv); kat[k] = { e, x: e.getContext('2d'), on: false }; }
let ucK = '', hayK = '', fxOn = true;
const boyla = (k, w, h) => { const q = kat[k]; q.e.width = w; q.e.height = h; q.e.style.width = w / DPR + 'px'; q.e.style.height = h / DPR + 'px'; };
const katKoy = (k, tr, a) => { const q = kat[k]; q.e.style.transform = tr; q.e.style.opacity = a; if (!q.on) { q.on = true; q.e.style.visibility = 'inherit'; } };
const katGizle = (...l) => { for (const k of l) if (kat[k].on) { kat[k].on = false; kat[k].e.style.visibility = 'hidden'; } };
const fxGor = (on) => { if (on !== fxOn) { fxOn = on; fxCv.style.visibility = on ? 'inherit' : 'hidden'; } };
const stc = stCv.getContext('2d'), c = fxCv.getContext('2d');
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
const AZ = !!window.__lsAzBellek;   // v110: düşük bellekli cihaz (00-android.js)
const COLS = 9, ROWS = 4, SURE_ROT = 0.22, OTUR = 0.17;   // v79: dönüş daha yumuşak; yere oturma (basılma + toz) süresi

let fx0 = 0, fy0 = 0, W = 0, H = 0, s = 28, DPR = 1, bx = 0, bw = 0, by = 0, zt = 0, sx0 = 0, sy0 = 0, sw0 = 0, sh0 = 0, ledge = 0, lionB = 0;
let grid = [], kirli = true, filtre = null, fly = null, clr = null, fade = null, bekle = 0.4, son = 0, gizliydi = false;
let lock = null, pid = 0;
let ui = [], uiT = 0, parts = [], dirty = [], up = null, tIdle = 0, hazir = false;

const bosSatir = () => Array(COLS).fill(null);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => t * t * (3 - 2 * t);
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- Izgara mantığı ----------
function dolu(gy, gx) { return grid[gy][gx]; }
function carpar(cs, x, y) {
  return cs.some(([cx, cy]) => { const gx = x + cx, gy = y + cy; return gx < 0 || gx >= COLS || gy >= ROWS || (gy >= 0 && dolu(gy, gx)); });
}
const yukseklik = () => { for (let y = 0; y < ROWS; y++) if (grid[y].some(Boolean)) return ROWS - y; return 0; };
let sonTip = '';
const sayac = { satir: 0, sifir: 0, parca: 0 }; window.__menuYigin = sayac;   // geliştirici: silinen satır / sıfırlanma sayısı
function koy(t, r, g, x, y) {
  sayac.parca++;
  const id = ++pid;
  cellsOf(t, r).forEach(([cx, cy]) => { if (y + cy >= 0) grid[y + cy][x + cx] = { t, r, g, cx, cy, id }; });
}
// Aday konumların puanı: satır tamamlama +, delik/yükseklik -
function enIyi(types) {
  let en = null;
  for (const t of types) for (let r = 0; r < 4; r++) {
    const cs = cellsOf(t, r), { w } = sizeOf(t, r);
    for (let x = 0; x + w <= COLS; x++) {
      let y = -6; while (!carpar(cs, x, y + 1)) y++;
      if (carpar(cs, x, y) || cs.some(([, cy]) => y + cy < 0)) continue;
      const set = new Set(cs.map(([cx, cy]) => (x + cx) + ',' + (y + cy)));
      let delik = 0;
      for (const [cx, cy] of cs) {
        const gx = x + cx; if (set.has(gx + ',' + (y + cy + 1))) continue;
        for (let gy = y + cy + 1; gy < ROWS && !grid[gy][gx]; gy++) delik++;
      }
      let satir = 0;
      for (const gy of new Set(cs.map(([, cy]) => y + cy))) {
        let n = 0; for (let gx = 0; gx < COLS; gx++) if (grid[gy][gx] || set.has(gx + ',' + gy)) n++;
        if (n === COLS) satir++;
      }
      const ust = Math.min(...cs.map(([, cy]) => y + cy));
      if (ust < 1 && !satir) continue;   // v80: tepe satırına satır tamamlamadan çıkma (yığın 9x4; hemen dolup sıfırlanmasın)
      // pürüz: komşu sütun yükseklik farkları (düz yüzey = sonraki parçalara yer)
      const yuk = (gx) => { for (let gy = 0; gy < ROWS; gy++) if (grid[gy][gx] || set.has(gx + ',' + gy)) return ROWS - gy; return 0; };
      let puruz = 0; for (let gx = 0; gx < COLS - 1; gx++) puruz += Math.abs(yuk(gx) - yuk(gx + 1));
      const puan = satir * 30 - delik * 10 + ust * 1.5 - puruz * 1.2 + Math.random() * 1.2;
      if (!en || puan > en.puan) en = { t, r, x, y, puan };
    }
  }
  return en;
}
function tohum() {
  grid = Array.from({ length: ROWS }, bosSatir);
  for (let i = 0; i < 60; i++) {
    const n = grid.flat().filter(Boolean).length; if (n >= COLS * 1.6) break;
    const t = TYPES[(Math.random() * TYPES.length) | 0], p = enIyi([t]);
    if (!p || p.y < ROWS - 2) continue;
    const yedek = grid.map((r) => r.slice());
    koy(p.t, p.r, false, p.x, p.y);
    if (grid.some((r) => r.every(Boolean))) grid = yedek;   // v80: başlangıçta tam satır olmasın, ama parça da kırpılmasın
  }
  kirli = true;
}

// ---------- Yerleşim ----------
function kur() {
  const r = menu.getBoundingClientRect();
  W = r.width; H = r.height;
  if (!W || !H) return false;
  DPR = Math.min(2, devicePixelRatio || 1);
  // görsel yüksekliğe sığar ve ortalanır (style.css .mm-img); zemin = tribünün üst yüzeyi, yan sınır = iki heykel kaide arası
  const IW = 1438, IH = 2576, ik = H / IH, iw = H * IW / IH, ix0 = (W - iw) / 2;
  const FLOOR = 1893, PL = 250, PR = 1187, TOPMAX = 1535;   // görsel pikseli: yüzey ön kenarı, kaide iç kenarları (+pay), kapı altı sınırı
  const sFit = Math.min((PR - PL) * ik / COLS, (FLOOR - TOPMAX) * ik / ROWS);
  s = Math.max(10, Math.floor(sFit * DPR) / DPR);
  bw = COLS * s; bx = Math.round((ix0 + ((PL + PR) / 2) * ik - bw / 2) * DPR) / DPR;
  ledge = 0;
  by = Math.round(FLOOR * ik * DPR) / DPR;
  lionB = 689 * ik + 6; zt = by - ROWS * s;   // v183: düşüş başlangıcı eski aslanın ayak hizası (klasik alınlığın tepesi); aslan artık kürsünün önünde
  const pad = 18;
  sx0 = bx - pad; sw0 = bw + pad * 2; sy0 = zt - Math.round(s * 0.9); sh0 = by + pad - sy0;
  stCv.width = Math.round(sw0 * DPR); stCv.height = Math.round(sh0 * DPR);
  stCv.style.left = sx0 + 'px'; stCv.style.top = sy0 + 'px'; stCv.style.width = sw0 + 'px'; stCv.style.height = sh0 + 'px';
  // v85: hareket tuvali tam ekran değil, yalnız uçuş bandı (aslanın altından plazaya, tribün genişliği + pay).
  // Tablette tam ekran saydam tuval GPU doluluğunu artırıyordu (menü ~24 fps, JS 2 ms).
  const mx = s * 2.5 + 24;
  fx0 = Math.max(0, Math.floor(bx - mx)); fy0 = Math.max(0, Math.floor(Math.min(lionB, zt) - s * 2));
  const fx1 = Math.min(W, Math.ceil(bx + bw + mx)), fy1 = Math.min(H, Math.ceil(by + 48));
  fxCv.width = Math.round((fx1 - fx0) * DPR); fxCv.height = Math.round((fy1 - fy0) * DPR);
  fxCv.style.left = fx0 + 'px'; fxCv.style.top = fy0 + 'px'; fxCv.style.width = (fx1 - fx0) + 'px'; fxCv.style.height = (fy1 - fy0) + 'px';
  stc.setTransform(DPR, 0, 0, DPR, -sx0 * DPR, -sy0 * DPR);
  c.setTransform(DPR, 0, 0, DPR, -fx0 * DPR, -fy0 * DPR);   // çizim koordinatları menüye göre kalır
  ucK = hayK = ''; katGizle('hay', 'gol', 'hat', 'gov');
  fly = null; lock = null; clr = null; up = null; dirty = []; parts = []; golgeler.clear();
  stCv.style.opacity = 1; fade = null;
  measureUI(); kirli = true; hazir = true;
  return true;
}
function measureUI() {
  const r = menu.getBoundingClientRect();
  ui = [...menu.querySelectorAll('.mm-title, .mm-stat, .mm-gear, .mm-coin, .mm-plate, .mm-play')].map((e) => e.getBoundingClientRect())
    .filter((q) => q.width > 0 && q.height > 0).map((q) => [q.left - r.left - 8, q.top - r.top - 8, q.right - r.left + 8, q.bottom - r.top + 8]);
  uiT = 0;
}
const uiKesisir = (x, y, R) => ui.some(([a, b, cc, d]) => x + R > a && x - R < cc && y + R > b && y - R < d);

// ---------- Statik yığın (önbellek) ----------
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
function kesik(ctx, X, Y, d) {
  // kısmen silinmiş parçanın düz kesik kenarı (oyundaki cutEdge ile aynı)
  const t = Math.max(1, s * 0.055);
  const strip = (o, th) => {
    if (d === 0) ctx.fillRect(X, Y + o, s, th); else if (d === 2) ctx.fillRect(X, Y + s - o - th, s, th);
    else if (d === 3) ctx.fillRect(X + o, Y, th, s); else ctx.fillRect(X + s - o - th, Y, th, s);
  };
  ctx.save(); ctx.beginPath(); ctx.rect(X, Y, s, s); ctx.clip();
  ctx.fillStyle = 'rgba(250,247,238,0.5)'; strip(t, 1.2); ctx.fillStyle = '#7A7263'; strip(0, t);
  ctx.restore();
}
// v298: parçanın ızgarada kalan bölümleri; silinen satırın üstü ve altı ayrı bölüm (aralarındaki kesik de normal çizgiyle ayrılır)
function bolumler(f) {
  const m = new Map();
  for (let y = 0; y < ROWS; y++) if (!f || f(y)) for (let x = 0; x < COLS; x++) {
    const q = grid[y][x]; if (!q) continue;
    const k = q.id + '|' + (y - q.cy); let e = m.get(k); if (!e) m.set(k, e = { q, x: x - q.cx, y: y - q.cy, cs: [] }); e.cs.push([q.cx, q.cy]);
  }
  return m.values();
}
function hucreler(ctx, f) {
  const S = Math.round(s * DPR), L = [];
  for (const e of bolumler(f)) {
    const { t, r, g } = e.q, tam = e.cs.length === cellsOf(t, r).length;
    L.push([e, MERMER ? null : tam ? activeSprite(t, r, g, S) : cutSprite(t, r, g, S, e.cs)]);
  }
  // önce bütün dış hatlar, sonra gövdeler
  for (const [e, a] of L) if (a) { const pd = a.pad / DPR; ctx.drawImage(a.ring, bx + e.x * s - pd, zt + e.y * s - pd, a.ring.width / DPR, a.ring.height / DPR); }
  for (const [e, a] of L) {
    const spr = a ? a.body : getMarbleSprite(e.q.t, e.q.r, S);
    for (const [cx, cy] of e.cs) {
      const X = bx + (e.x + cx) * s, Y = zt + (e.y + cy) * s;
      ctx.drawImage(spr, cx * S, cy * S, S, S, X, Y, s, s);
      if (!a) for (let d = 0; d < 4; d++) { const [dx, dy] = DIRS[d]; if (hasCell(e.q.t, e.q.r, cx + dx, cy + dy) && !e.cs.some((q) => q[0] === cx + dx && q[1] === cy + dy)) kesik(ctx, X, Y, d); }
    }
  }
}
function golge(x, f) {
  // çerçeve yok: yalnız taşlara yumuşak, zemine düşen gölge (gölge ofseti dönüşümden etkilenmez: DPR ile çarpılır)
  const O = 5000;
  x.save(); x.shadowColor = 'rgba(40,20,8,0.5)'; x.shadowBlur = 10 * DPR; x.shadowOffsetX = O * DPR; x.shadowOffsetY = Math.max(3, s * 0.12) * DPR; x.fillStyle = '#000';
  // v90: tüm taşlar tek yolda, tek dolgu = tek bulanıklaştırma (eskiden taş başına bir shadowBlur: yere oturmada tek karede ~36)
  x.beginPath();
  for (let y = 0; y < ROWS; y++) if (!f || f(y)) for (let gx = 0; gx < COLS; gx++) if (grid[y][gx]) x.rect(bx + gx * s - O, zt + y * s, s, s);
  x.fill();
  x.restore();
}
function statikCiz() {
  olay('yigin');
  stc.clearRect(sx0, sy0, sw0, sh0);
  golge(stc, filtre); hucreler(stc, filtre);
  kirli = false;
}

// ---------- Parça uçuşu ----------
const olay = (a) => { if (window.__lsOlay) window.__lsOlay(a); };   // v91: ?fps=1 ölçeri için olay işaretleri
function uret() {
  olay('yeni');
  const altin = false;   // v80: menü altın parça kurallarını (sütun boşluk doldurur, kanun 2 satır siler) uygulamadığı için altın parça yok
  let types;
  if (altin) types = [Math.random() < 0.5 ? 'sutun' : 'kanun'];
  else { types = []; while (types.length < 3) { const t = TYPES[(Math.random() * TYPES.length) | 0]; if (!types.includes(t) && t !== sonTip) types.push(t); } }   // v80: 3 aday, bir önceki tip hariç (çeşitlilik)
  const p = enIyi(types);
  if (!p) { basla_fade(); return; }
  sonTip = p.t;
  const { w, h } = sizeOf(p.t, p.r);
  const nrot = p.t === 'kanun' ? 0 : [0, 1, 1, 1, 2, 2][(Math.random() * 6) | 0];
  const xs = clamp(p.x + Math.round(rnd(-3, 3)), 0, COLS - w);
  const hm = Math.max(w, h) * s, cy0 = lionB + hm / 2, cyT = zt + (p.y + h / 2) * s, total = cyT - cy0;
  const cyEnd = zt - 6 - hm / 2, fEnd = clamp((cyEnd - cy0) / total, 0.3, 0.95);
  const S = Math.round(s * DPR); for (let k = 0; k < 4; k++) { getSprite(p.t, k, altin, S); activeSprite(p.t, k, altin, S); }
  if (MERMER) getMarbleSprite(p.t, p.r, S);
  fly = { t: p.t, g: altin, r: p.r, x: p.x, y: p.y, w, h, nrot, r0: (p.r - nrot) & 3, rotK: 0, rotT: -1, cx0: bx + (xs + w / 2) * s, cxT: bx + (p.x + w / 2) * s,
    cy0, cyT, total, u: 0, fEnd, hm, alpha: 0, fin: 0, ph: Math.random() * 6, cx: 0, cy: cy0,
    tt: 0, T: clamp(total / Math.max(200, H / 2.5), 1.5, 2.6), ot: -1 };   // v79: süreye bağlı, hızlanarak düşüş
}
// v79 (kullanıcı: "takip etmekte zorlanıyorum"): blok hızlanarak düşer; dönüş ve yana kayma düşüşün ilk yarısında biter,
// son kısımda yalnız düz iner; yere değince kısa bir basılma + kenarlardan ince taş tozu, sonra yığına oturur.
function adim(dt) {
  const f = fly;
  if (f.ot >= 0) { f.ot += dt; if (f.ot >= OTUR) indi(f); return; }
  f.tt += dt;
  const tf = clamp(f.tt / f.T, 0, 1);
  f.u = f.total * (0.3 * tf + 0.7 * tf * tf);
  if (tf >= 1) { f.u = f.total; f.cx = f.cxT; f.cy = f.cyT; f.ot = 0; toz(f); return; }
  if (f.rotT < 0 && f.rotK < f.nrot && tf >= 0.1 + 0.13 * f.rotK) { f.rotT = 0; olay('don'); }
  if (f.rotT >= 0) { f.rotT += dt; if (f.rotT >= SURE_ROT) { f.rotK++; f.rotT = -1; } }
  // yana hareket oyundaki gibi sütun sütun: her adım kısa bir kayma, adımlar düşüşün %8-%45'ine yayılır
  const n = Math.round(Math.abs(f.cxT - f.cx0) / s), yon = Math.sign(f.cxT - f.cx0);
  let k = 0;
  if (n) { const slot = 0.37 / n, sure = Math.min(slot, 0.09 / f.T); for (let i = 0; i < n; i++) k += ease(clamp((tf - 0.08 - i * slot) / sure, 0, 1)); }
  f.cx = f.cx0 + yon * k * s; f.cy = f.cy0 + f.u;
  f.fin = clamp(f.u / (s * 1.6), 0, 1);   // aslanın hemen altında görünmezden belirir
  const hedef = (uiKesisir(f.cx, f.cy, f.hm / 2) ? 0.35 : 1) * f.fin;
  f.alpha += (hedef - f.alpha) * Math.min(1, dt * 9);
}
function toz(f) {
  if (azHareket) return;
  const y = zt + (f.y + f.h) * s - 2, x0 = bx + f.x * s, x1 = bx + (f.x + f.w) * s;
  for (let i = 0; i < 10; i++) { const sag = i % 2, x = sag ? x1 : x0;
    parts.push({ x: x + rnd(-3, 3), y: y + rnd(-2, 1), vx: (sag ? 1 : -1) * rnd(25, 70), vy: rnd(-45, -10), t: 0, L: rnd(0.35, 0.6), col: '232,220,196', r: rnd(1.6, 2.8) }); }
}
function indi(f) {
  olay('otur');
  koy(f.t, f.r, f.g, f.x, f.y); kirli = true; fly = null; bekle = 0.35;
  if (MERMER && !azHareket) lock = { t: f.t, r: f.r, g: f.g, x: f.x, y: f.y, w: f.w, h: f.h, a: 0 };
  if (f.g) for (let i = 0; i < 14; i++) parts.push({ x: bx + (f.x + rnd(0, f.w)) * s, y: zt + (f.y + rnd(0, f.h)) * s, vx: rnd(-60, 60), vy: rnd(-110, -20), t: 0, L: rnd(0.45, 0.8) });
  dirty.push([sx0 - 4, sy0 - 4, sw0 + 8, sh0 + 8]);
  sonraki();
}
function sonraki() {
  let y = -1;
  const th = yukseklik();
  for (let i = ROWS - 1; i >= 0; i--) { const n = grid[i].filter(Boolean).length; if (n === COLS) { y = i; break; } }   // v80: oyun kuralı, yalnız tam dolu satır silinir
  if (y >= 0) { sayac.satir++; clr = { y, t: 0, k: 0 }; olay('satir'); return; }
  if (th >= ROWS) basla_fade();
}
function basla_fade() { olay('sonme'); sayac.sifir++; fade = { t: 0 }; stCv.style.opacity = 0; }

// ---------- Çizim ----------
// v87: parça gölgesi önceden pişirilir. Her karede canvas shadowBlur tablette GPU'yu boğuyordu (bloklar kapalıyken menü 60 fps).
// Gölge yalnız bulanık siluet; çizerken dönmeden önce aşağı kaydırılır, yani eski cihaz-uzayı gölgesiyle aynı yöne düşer.
const golgeler = new Map();
function golgeSprite(key, ring) {
  let g = golgeler.get(key);
  if (g) return g;
  const blur = s * 0.2 * DPR, P = Math.ceil(blur * 1.6) + 2, OFF = ring.width + 2 * P + 16;
  const e = document.createElement('canvas'); e.width = ring.width + 2 * P; e.height = ring.height + 2 * P;
  const x = e.getContext('2d');
  x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = blur; x.shadowOffsetX = OFF; x.drawImage(ring, P - OFF, P);
  g = { cv: e, P };
  if (golgeler.size > 80) golgeler.clear();
  golgeler.set(key, g);
  return g;
}
function parcaCiz(f) {
  const S = Math.round(s * DPR), kr = (f.r0 + f.rotK) & 3, key = f.t + kr + '|' + S;
  if (ucK !== key) {
    ucK = key; const act = activeSprite(f.t, kr, f.g, S), g = golgeSprite(f.t + kr + S, act.ring);
    for (const [k, im] of [['gol', g.cv], ['hat', act.ring], ['gov', act.body]]) { boyla(k, im.width, im.height); kat[k].x.drawImage(im, 0, 0); }
  }
  const ang = f.rotT >= 0 ? ease(f.rotT / SURE_ROT) * Math.PI / 2 : 0;
  let o = `translate(${f.cx}px,${f.cy}px)`;
  if (f.ot >= 0) { const k = Math.sin(clamp(f.ot / OTUR, 0, 1) * Math.PI) * 0.035, hh = f.h * s / 2; o += ` translate(0,${hh}px) scale(${1 + k * 0.5},${1 - k}) translate(0,${-hh}px)`; }   // oturma basılması (alt kenar sabit)
  const son = (ang ? ` rotate(${ang}rad)` : '') + ' translate(-50%,-50%)';
  katKoy('gol', o + ` translate(0,${s * 0.06}px)` + son, f.alpha); katKoy('hat', o + son, f.alpha); katKoy('gov', o + son, f.alpha);
}
function hayalet(f, now) {
  // iniş hayaleti: hedef şeklin soluk dış hatları
  const a = clamp((f.u / f.total - f.fEnd * 0.3) / (f.fEnd * 0.25), 0, 1) * (0.55 + 0.2 * Math.sin(now / 260)) * (f.alpha > 0.5 ? 1 : 0.6);
  const P = 4, ox = bx + f.x * s - P, oy = zt + f.y * s - P, key = f.t + f.r + '|' + s;
  if (hayK !== key) { hayK = key; hayaletCiz(f, P); }
  katKoy('hay', `translate(${ox}px,${oy}px)`, a);
}
function hayaletCiz(f, P) {
  const cs = cellsOf(f.t, f.r), set = new Set(cs.map((q) => q[0] + ',' + q[1])), ox = P, oy = P, c = kat.hay.x;
  boyla('hay', Math.ceil((f.w * s + 2 * P) * DPR), Math.ceil((f.h * s + 2 * P) * DPR));
  c.save(); c.scale(DPR, DPR);
  c.fillStyle = 'rgba(255,244,214,0.3)'; for (const [qx, qy] of cs) c.fillRect(ox + qx * s, oy + qy * s, s, s);
  c.beginPath();
  for (const [qx, qy] of cs) {
    const X = ox + qx * s, Y = oy + qy * s;
    if (!set.has(qx + ',' + (qy - 1))) { c.moveTo(X, Y); c.lineTo(X + s, Y); }
    if (!set.has(qx + ',' + (qy + 1))) { c.moveTo(X, Y + s); c.lineTo(X + s, Y + s); }
    if (!set.has((qx - 1) + ',' + qy)) { c.moveTo(X, Y); c.lineTo(X, Y + s); }
    if (!set.has((qx + 1) + ',' + qy)) { c.moveTo(X + s, Y); c.lineTo(X + s, Y + s); }
  }
  c.lineJoin = 'round'; c.strokeStyle = 'rgba(70,35,20,0.5)'; c.lineWidth = 3.2; c.stroke();
  c.strokeStyle = 'rgba(255,250,232,0.95)'; c.lineWidth = 1.8; c.stroke();
  c.restore();
}
function satirEfekt(dt) {
  const k = clr; k.t += dt;
  const y = zt + k.y * s, T = k.t;
  // kesilecek parçaların yeni dış hatları parıltı sürerken hazırlanır (karede bir tane), silinme karesine yığılmasın
  if (!k.is) k.is = MERMER ? [] : [...bolumler((r) => r !== k.y)].filter((e) => e.cs.length < cellsOf(e.q.t, e.q.r).length);
  else if (k.is.length) { const e = k.is.pop(); cutSprite(e.q.t, e.q.r, e.q.g, Math.round(s * DPR), e.cs); }
  if (T >= 0.2 && k.k === 0) { // satırı gizle, üstünü ayrı tuvale al
    k.k = 1; lock = null; grid[k.y] = bosSatir();
    up = document.createElement('canvas'); up.width = stCv.width; up.height = stCv.height;
    const u = up.getContext('2d'); u.setTransform(DPR, 0, 0, DPR, -sx0 * DPR, -sy0 * DPR);
    hucreler(u, (r) => r < k.y); filtre = (r) => r > k.y; kirli = true;
  }
  if (T >= 0.5) { // bitti: gerçek kaydırma
    grid.splice(k.y, 1); grid.unshift(bosSatir()); filtre = null; up = null; kirli = true; clr = null; bekle = 0.3;
    dirty.push([sx0 - 4, sy0 - 4, sw0 + 8, sh0 + 8]); sonraki(); return;
  }
  // altın süpürme + renk parlaması
  const sp = clamp(T / 0.42, 0, 1), X = bx - s * 2 + (bw + s * 4) * sp, fl = Math.max(0, 1 - T / 0.4);
  c.save(); c.beginPath(); c.rect(bx, y - 2, bw, s + 4); c.clip();
  c.fillStyle = `rgba(255,236,160,${0.6 * fl})`; c.fillRect(bx, y, bw, s);
  const g = c.createLinearGradient(X - s * 2, 0, X + s * 2, 0);
  g.addColorStop(0, 'rgba(255,214,120,0)'); g.addColorStop(0.5, 'rgba(255,246,200,0.95)'); g.addColorStop(1, 'rgba(255,214,120,0)');
  c.fillStyle = g; c.fillRect(X - s * 2, y - 2, s * 4, s + 4);
  c.restore();
  if (T >= 0.2 && T < 0.5) { const o = ease(clamp((T - 0.26) / 0.22, 0, 1)) * s; c.drawImage(up, 0, 0, up.width, up.height, sx0, sy0 + o, sw0, sh0); }
  dirty.push([sx0 - 4, sy0 - 4, sw0 + 8, sh0 + 8]);
}
function kareCiz(dt, now) {
  if (fly) olay('ucus'); if (parts.length) olay('toz'); if (clr) olay('silme');
  for (const d of dirty) c.clearRect(d[0], d[1], d[2], d[3]);
  dirty.length = 0;
  if (fly) { hayalet(fly, now); parcaCiz(fly); } else katGizle('hay', 'gol', 'hat', 'gov');
  if (lock) {
    const L = lock; L.a += dt; const k = Math.min(1, L.a / 0.25);
    if (k >= 1) { lock = null; dirty.push([bx + L.x * s - 4, zt + L.y * s - 4, L.w * s + 8, L.h * s + 8]); }
    else {
      const S = Math.round(s * DPR), spr = getSprite(L.t, L.r, L.g, S), cs = cellsOf(L.t, L.r);
      c.save(); c.globalAlpha = 1 - ease(k);
      for (const [qx, qy] of cs) c.drawImage(spr, qx * S, qy * S, S, S, bx + (L.x + qx) * s, zt + (L.y + qy) * s, s, s);
      c.restore();
      dirty.push([bx + L.x * s - 4, zt + L.y * s - 4, L.w * s + 8, L.h * s + 8]);
    }
  }
  if (clr) satirEfekt(dt);
  if (parts.length) {
    parts = parts.filter((p) => (p.t += dt) < p.L);
    for (const p of parts) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; const a = 1 - p.t / p.L;
      const r = p.r || 1.5; c.fillStyle = `rgba(${p.col || '255,226,120'},${p.col ? a * 0.75 : a})`; c.fillRect(p.x - r, p.y - r, 2 * r, 2 * r); dirty.push([p.x - r - 3, p.y - r - 3, 2 * r + 6, 2 * r + 6]);
    }
  }
}

// Açılış animasyonu sürerken (menü perde arkasında) hiçbir şey çizilmez; ilk kareler takılmasın (v78)
const perde = () => { const c = document.documentElement.classList; return c.contains('acilis') && !c.contains('ac-net') && !c.contains('ac-hazir'); };
let ry = 0, yBasladi = false;   // v279: tek döngü; menü gizliyken kare istenmez
function kare(now) {
  ry = 0;
  if (menu.hidden || document.hidden) {   // v279: gizliyken döngü durur, menü görününce yBak yeniden başlatır
    son = 0; gizliydi = true;
    if (AZ && menu.hidden && stCv.width) { stCv.width = stCv.height = fxCv.width = fxCv.height = 0; hazir = false; }
    return;
  }
  ry = requestAnimationFrame(kare);
  if (document.documentElement.classList.contains('gor-acik')) { son = 0; return; }
  if (perde()) {
    son = 0; gizliydi = true;
    if (AZ && menu.hidden && stCv.width) { stCv.width = stCv.height = fxCv.width = fxCv.height = 0; hazir = false; }   // v110: oyunda menü tuvallerini bırak
    return;
  }
  if (gizliydi) { gizliydi = false; if (!hazir || Math.abs(menu.clientWidth - W) > 1 || Math.abs(menu.clientHeight - H) > 1) kur(); else measureUI(); }
  if (!hazir) return;
  const dt = son ? Math.min(0.05, (now - son) / 1000) : 0; son = now;
  if (azHareket) { if (kirli) statikCiz(); return; }
  uiT += dt;
  if (uiT > 0.5 && (Math.abs(menu.clientWidth - W) > 1 || Math.abs(menu.clientHeight - H) > 1)) { kur(); statikCiz(); return; }
  if (uiT > 2 && fly) measureUI();
  if (fade) { fade.t += dt; if (fade.t >= 0.65) { tohum(); stCv.style.opacity = 1; fade = null; bekle = 0.5; } }
  else if (!clr && !fly) { bekle -= dt; if (bekle <= 0) uret(); }
  if (fly) adim(dt);
  const aktif = fly || clr || lock || parts.length || dirty.length || kat.gov.on;
  fxGor(!!(clr || lock || parts.length || dirty.length));
  if (kirli) statikCiz();
  if (aktif) kareCiz(dt, now);
}

function basla() {
  if (!kur()) return requestAnimationFrame(basla);
  tohum(); statikCiz();
  // sprite'ları boşta ısıt (ilk düşüşte takılma olmasın)
  const S = Math.round(s * DPR), isit = []; for (const t of TYPES) for (let k = 0; k < 4; k++) isit.push([t, k, false]);
  isit.push(['sutun', 0, true], ['sutun', 1, true], ['kanun', 0, true]);
  if (MERMER) for (const t of TYPES) for (let k = 0; k < 4; k++) isit.push([t, k, 'm']);
  // v289: yükleme ekranında hepsi birden (main.js __lsHazirla); açılış yoksa (tema değişimi) eskisi gibi boş anlarda
  window.__lsMenuIsleri = () => isit.splice(0).map((q) => () => { if (q[2] === 'm') getMarbleSprite(q[0], q[1], S); else { getSprite(q[0], q[1], q[2], S); activeSprite(q[0], q[1], q[2], S); } });
  const adimIsit = () => { const q = isit.shift(); if (q) { if (q[2] === 'm') getMarbleSprite(q[0], q[1], S); else { getSprite(q[0], q[1], q[2], S); activeSprite(q[0], q[1], q[2], S); } setTimeout(adimIsit, 16); } };
  if (document.documentElement.classList.contains('acilis')) addEventListener('lex-acilis', () => setTimeout(adimIsit, 600), { once: true });
  else setTimeout(adimIsit, 200);
  yBasladi = true; if (!ry) ry = requestAnimationFrame(kare);
}
// v279: menü yeniden görününce / sekme açılınca döngüyü (çift olmadan) başlat
function yBak() { if (yBasladi && !ry && !menu.hidden && !document.hidden) ry = requestAnimationFrame(kare); }
// v83 performans testi (?kapat=yigin): tuvaller gizli, döngü hiç başlamaz
if (document.documentElement.classList.contains('k-yigin')) { stCv.style.display = fxCv.style.display = 'none'; katGizle('hay', 'gol', 'hat', 'gov'); }
else {
addEventListener('resize', () => { clearTimeout(kur.t); kur.t = setTimeout(() => { if (kur()) { statikCiz(); } }, 150); });
basla();
new MutationObserver(yBak).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
document.addEventListener('visibilitychange', yBak);
}

