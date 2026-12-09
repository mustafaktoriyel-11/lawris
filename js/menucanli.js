// Lex Stack - ana menü "canlı tablo": resmin üstünde (arayüzün altında) çok hafif altın toz zerreleri,
// ara sıra uzaktan geçen kuş sürüsü ve ufuk ışığının çok yavaş nefes alışı. Tek hafif tuval, ~30 fps;
// menü gizliyken / sayfa arka plandayken döngü tamamen durur.
const menu = document.getElementById('menu');
const bg = menu && (menu.querySelector('.mm-bg') || menu);
const cv = document.createElement('canvas');
cv.className = 'deco mm-canli'; cv.setAttribute('aria-hidden', 'true');
bg.appendChild(cv);
const c = cv.getContext('2d');
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;

let W = 0, H = 0, DPR = 1, ix = 0, iw = 0, motes = [], flock = null, nextBird = 0, raf = 0, last = 0, acc = 0, T = 0, hazir = false;
let glowA = null, glowB = null, dotS = null;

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

// Resim koordinatı (0..1) -> ekran
const PX = (u) => ix + u * iw, PY = (v) => v * H;

function kur() {
  const r = menu.getBoundingClientRect();
  if (!r.width || !r.height) return false;
  W = r.width; H = r.height; DPR = Math.min(2, devicePixelRatio || 1);
  iw = H * 1438 / 2576; ix = (W - iw) / 2;   // görsel her zaman yüksekliğe sığar, ortalanır (style.css .mm-img)
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); cv.style.width = W + 'px'; cv.style.height = H + 'px';
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  const n = azHareket ? 4 : (W < 700 ? 14 : 18);
  const lo = Math.max(0, -ix / iw), hi = Math.min(1, (W - ix) / iw);   // yalnız görünen kısım
  motes = Array.from({ length: n }, () => ({
    u: rnd(lo, hi), v: Math.random() < 0.8 ? rnd(0.3, 0.62) : rnd(0.62, 0.76), r: rnd(1.1, 2.2), ph: rnd(0, TAU), sp: rnd(0.25, 0.6),
    vx: rnd(-0.004, 0.006), vy: rnd(-0.004, 0.0012), a: rnd(0.35, 0.8), dx: rnd(0, TAU), dy: rnd(0, TAU),
  }));
  hazir = true; return true;
}

function birds(n) {
  const sol = Math.random() < 0.5, k = n || 2 + ((Math.random() * 4) | 0), sure = rnd(9, 14), y0 = rnd(0.12, 0.25);
  flock = { dir: sol ? 1 : -1, t: 0, sure, y0, amp: rnd(0.008, 0.016), f: rnd(0.6, 1.1), ph: rnd(0, TAU), sz: rnd(0.9, 1.2),
    b: Array.from({ length: k }, (_, i) => ({ ox: -i * rnd(0.035, 0.06), oy: (i % 2 ? 1 : -1) * rnd(0.004, 0.02) * (i + 1) * 0.6 + rnd(-0.004, 0.004), s: rnd(0.75, 1.15), fph: rnd(0, TAU), ff: rnd(4.2, 6) })) };
}

function kus(x, y, s, flap) {
  // basit "M/V" kanat vuruşu: flap -1..1 kanat ucunun yüksekliği
  const w = 7 * s, h = 4.2 * s * flap;
  c.beginPath(); c.moveTo(x - w, y - h); c.quadraticCurveTo(x - w * 0.45, y - h * 0.9 - 1.2 * s, x, y);
  c.quadraticCurveTo(x + w * 0.45, y - h * 0.9 - 1.2 * s, x + w, y - h); c.stroke();
}

function ciz(dt) {
  T += dt;
  c.clearRect(0, 0, W, H);
  // Güneş ışığı nefesi: ~10 sn döngü, küçük genlik
  const br = 0.5 + 0.5 * Math.sin(T * TAU / 10.5), br2 = 0.5 + 0.5 * Math.sin(T * TAU / 8.3 + 1.7);
  c.globalCompositeOperation = 'lighter';
  const a1 = azHareket ? 0.55 : 0.4 + 0.3 * br, a2 = azHareket ? 0.5 : 0.35 + 0.3 * br2;
  c.globalAlpha = a1 * 0.5; { const R = iw * 0.62; c.drawImage(glowA, PX(0.02) - R, PY(0.5) - R, 2 * R, 2 * R); }
  c.globalAlpha = a2 * 0.32; { const R = iw * 0.5; c.drawImage(glowB, PX(0.5) - R, PY(0.44) - R, 2 * R, 2 * R); }
  if (azHareket) { c.globalAlpha = 1; for (const m of motes) { c.globalAlpha = 0.25; const R = m.r * 4; c.drawImage(dotS, PX(m.u) - R, PY(m.v) - R, 2 * R, 2 * R); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; return; }
  // Işık zerreleri
  for (const m of motes) {
    m.u += (m.vx + Math.sin(T * 0.23 + m.dx) * 0.0025) * dt; m.v += (m.vy + Math.cos(T * 0.19 + m.dy) * 0.0018) * dt;
    if (m.v < 0.26) { m.v = 0.76; m.u = rnd(0, 1); } else if (m.v > 0.78) m.v = 0.3;
    if (m.u < -0.05) m.u = 1.05; else if (m.u > 1.05) m.u = -0.05;
    const tw = 0.5 + 0.5 * Math.sin(T * m.sp + m.ph), R = m.r * 4;
    c.globalAlpha = m.a * (0.12 + 0.34 * tw) * (m.v < 0.34 ? (m.v - 0.26) / 0.08 : 1);
    // heykellerin (sol/sağ) yüz-gövde bölgesinde zerre sönük kalsın
    const hk = Math.min(1, Math.max(Math.abs(m.u - 0.11), Math.abs(m.u - 0.885)) < 1 ? Math.min(Math.abs(m.u - 0.11), Math.abs(m.u - 0.885)) / 0.09 : 1) ;
    if (m.v > 0.55 && m.v < 0.72 && hk < 1) c.globalAlpha *= hk * hk;
    c.drawImage(dotS, PX(m.u) - R, PY(m.v) - R, 2 * R, 2 * R);
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  // Kuşlar
  if (!flock) { nextBird -= dt; if (nextBird <= 0) birds(); }
  if (flock) {
    const f = flock; f.t += dt; const p = f.t / f.sure;
    if (p > 1.15) { flock = null; nextBird = rnd(15, 35); return; }
    c.lineWidth = Math.max(1, iw * 0.0028); c.lineCap = 'round'; c.strokeStyle = 'rgba(58,42,40,0.62)';
    for (const b of f.b) {
      const pp = (f.dir > 0 ? p * 1.1 - 0.05 + b.ox : 1 - (p * 1.1 - 0.05) - b.ox);
      if (pp < -0.05 || pp > 1.05) continue;
      const u = pp, v = f.y0 + b.oy + Math.sin(p * TAU * f.f + f.ph) * f.amp;
      const fl = Math.sin(T * b.ff + b.fph), edge = Math.min(1, (1.05 - pp) * 12, (pp + 0.05) * 12);
      c.globalAlpha = Math.max(0, edge); kus(PX(u), PY(v), f.sz * b.s * (iw / 290), fl * 0.8 + 0.1);
    }
    c.globalAlpha = 1;
  }
}

function dongu(now) {
  raf = requestAnimationFrame(dongu);
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; acc += dt;
  if (acc < 1 / 30 - 0.002) return;
  const d = acc; acc = 0; ciz(d);
}
const gorunur = () => !menu.hidden && !document.hidden;
function guncelle() {
  if (gorunur()) {
    if (!hazir || Math.abs(menu.clientWidth - W) > 1 || Math.abs(menu.clientHeight - H) > 1) { if (!kur()) return; }
    if (azHareket) { cancelAnimationFrame(raf); raf = 0; ciz(0); return; }
    if (!raf) { last = 0; acc = 1; raf = requestAnimationFrame(dongu); }
  } else if (raf) { cancelAnimationFrame(raf); raf = 0; }
}
nextBird = rnd(4, 9);
new MutationObserver(guncelle).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
document.addEventListener('visibilitychange', guncelle);
addEventListener('resize', () => { clearTimeout(guncelle.t); guncelle.t = setTimeout(() => { hazir = false; guncelle(); }, 150); });
// geliştirme kancası: gizli ve oyunu etkilemez
window.__menuCanli = { birds: (n) => { birds(n); }, loop: () => !!raf };
guncelle();
