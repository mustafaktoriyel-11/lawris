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
let glowA = null, glowB = null, dotS = null, glowC = null, glowD = null, flakeS = [], flakes = [], kisMi = false;
let saat = 'aksam', geceA = 0, geceH = 0, stars = [], moonS = null, starS = null, doorS = null, fireG = null, fireS = null, fires = [{ u: 0.205, v: 0.718, c: 1, t: 0, nt: 0 }, { u: 0.795, v: 0.718, c: 1, t: 1, nt: 0.1 }];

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

// Kış: soğuk, çok soluk ufuk ışığı + 3 boy kar tanesi sprite'ı (büyüğü hafif bulanık)
glowC = radial(128, [[0, 'rgba(190,215,255,0.5)'], [0.45, 'rgba(160,195,245,0.18)'], [1, 'rgba(150,185,240,0)']]);
glowD = radial(128, [[0, 'rgba(225,238,255,0.45)'], [0.5, 'rgba(200,225,255,0.13)'], [1, 'rgba(190,215,255,0)']]);
flakeS = [
  radial(24, [[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(250,252,255,0.85)'], [1, 'rgba(245,250,255,0)']]),
  radial(32, [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(250,252,255,0.75)'], [1, 'rgba(245,250,255,0)']]),
  radial(64, [[0, 'rgba(255,255,255,0.95)'], [0.3, 'rgba(250,252,255,0.6)'], [0.7, 'rgba(245,250,255,0.18)'], [1, 'rgba(245,250,255,0)']]),
];
// Gece: ay (yumuşak hale + disk), yıldız ve kapı ışığı sprite'ları
moonS = (() => { const e = document.createElement('canvas'); e.width = e.height = 256; const x = e.getContext('2d');
  let g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [o, col] of [[0, 'rgba(215,230,255,0.55)'], [0.18, 'rgba(190,212,255,0.32)'], [0.45, 'rgba(160,190,255,0.1)'], [1, 'rgba(150,180,255,0)']]) g.addColorStop(o, col);
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  g = x.createRadialGradient(122, 122, 0, 128, 128, 22); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#dbe6fb');
  x.fillStyle = g; x.beginPath(); x.arc(128, 128, 20, 0, TAU); x.fill();
  x.fillStyle = 'rgba(160,180,220,0.22)'; for (const [dx, dy, r] of [[-6, -4, 5], [5, 6, 4], [4, -8, 3]]) { x.beginPath(); x.arc(128 + dx, 128 + dy, r, 0, TAU); x.fill(); }
  return e; })();
starS = radial(32, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(225,235,255,0.7)'], [1, 'rgba(200,220,255,0)']]);
// Ateş: sıcak ışık halesi + küçük mangal (kâse + alev) sprite'ı
fireG = radial(128, [[0, 'rgba(255,196,110,0.75)'], [0.25, 'rgba(255,150,70,0.34)'], [0.6, 'rgba(255,120,50,0.09)'], [1, 'rgba(255,110,40,0)']]);
fireS = (() => { const e = document.createElement('canvas'); e.width = 40; e.height = 56; const x = e.getContext('2d');
  x.fillStyle = '#3a2a22'; x.beginPath(); x.moveTo(8, 38); x.lineTo(32, 38); x.lineTo(27, 50); x.lineTo(13, 50); x.closePath(); x.fill();
  x.fillStyle = '#8a6a3c'; x.fillRect(7, 36, 26, 3);
  const g = x.createRadialGradient(20, 30, 1, 20, 28, 15); g.addColorStop(0, 'rgba(255,248,200,1)'); g.addColorStop(0.35, 'rgba(255,190,80,0.95)'); g.addColorStop(1, 'rgba(255,100,30,0)');
  x.fillStyle = g; x.beginPath(); x.moveTo(20, 4); x.quadraticCurveTo(32, 22, 30, 34); x.lineTo(10, 34); x.quadraticCurveTo(8, 22, 20, 4); x.fill();
  return e; })();
doorS = radial(128, [[0, 'rgba(255,190,100,0.5)'], [0.4, 'rgba(255,160,80,0.16)'], [1, 'rgba(255,150,70,0)']]);
const FR = [1.3, 2.0, 3.4], FV = [13, 20, 30], FA = [[0.5, 0.75], [0.6, 0.85], [0.6, 0.9]];   // yarıçap px, düşme px/sn, alfa aralığı
const yeniFlake = (y) => { const k = Math.random() < 0.5 ? 0 : Math.random() < 0.65 ? 1 : 2, q = H / 915;
  return { k, x: rnd(-10, W + 10), y, r: FR[k] * Math.max(0.8, Math.min(1.6, W / 412)), vy: FV[k] * q * rnd(0.8, 1.2), ph: rnd(0, TAU), sf: rnd(0.4, 0.9), sa: rnd(5, 14) * (0.6 + k * 0.4), a: rnd(...FA[k]) }; };

// Resim koordinatı (0..1) -> ekran
const PX = (u) => ix + u * iw, PY = (v) => v * H;

// Elle boyanmış gece görseli var mı? (yaz gecesi: evet; kış gecesi resmi gelince burası true olur)
const boyaliGece = () => true;   // yaz ve kış gecesi elle boyanmış görsel
const AY = { u: 0.765, v: 0.158, r: 0.075 };   // resimdeki boyalı ay: merkez (u,v), yarıçap (resim genişliği oranı)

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
  motes.forEach((m, i) => { m.ff = i < 4; });   // ilk 4 zerre gece 'ateş böceği' olarak kalır
  if (kisMi) {
    const n = azHareket ? 10 : Math.max(35, Math.min(60, Math.round(45 * W * H / (412 * 915))));
    flakes = Array.from({ length: n }, () => yeniFlake(rnd(0, H)));
  }
  const ns = boyaliGece() ? (azHareket ? 12 : (W < 700 ? 16 : 24)) : azHareket ? 34 : (W < 700 ? 40 : 60); stars = [];
  while (stars.length < ns) {
    const u = rnd(lo, hi), v = Math.pow(Math.random(), 1.3) * 0.26 + 0.015;
    if (boyaliGece()) {   // boyalı gece: yalnız üst gökyüzü, ay diskinden (+ pay) uzak
      if (v > 0.19) continue;
      const dx = (u - AY.u) * iw, dy = (v - AY.v) * H;
      if (Math.hypot(dx, dy) < AY.r * iw * 2.1) continue;
    } else if (u < 0.5 && v > 0.17) continue;   // soldaki bulut bölgesi
    stars.push({ u, v, r: rnd(1.2, 2.6) * (Math.random() < 0.12 ? 1.6 : 1), a: rnd(0.45, 1), ph: rnd(0, TAU), sp: rnd(0.5, 1.5) });
  }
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

let lastDt = 0;
function gokyuzu() {
  // ay + seyrek, hafif parlayan yıldızlar + kapı ışığı (geceA: 0..1 geçiş)
  if (geceA < 0.01) return;
  const q = Math.max(0.8, Math.min(1.5, iw / 460));
  if (!boyaliGece()) { c.globalAlpha = geceA * (azHareket ? 0.8 : 0.72 + 0.12 * Math.sin(T * TAU / 9)); const R = iw * 0.2; c.drawImage(moonS, PX(0.8) - R, PY(0.158) - R, 2 * R, 2 * R); }
  const pb = boyaliGece();
  for (const s of stars) {
    const tw = azHareket ? 0.8 : 0.55 + 0.45 * Math.sin(T * s.sp + s.ph), R = s.r * 2.6 * q;
    c.globalAlpha = geceA * s.a * (0.35 + 0.65 * tw) * (pb ? 0.7 : 1); c.drawImage(starS, PX(s.u) - R, PY(s.v) - R, 2 * R, 2 * R);
  }
  c.globalAlpha = geceA * (azHareket ? 0.5 : 0.4 + 0.1 * Math.sin(T * TAU / 7)) * (pb ? 0.55 : 1); { const R = iw * 0.16; c.drawImage(doorS, PX(0.5) - R, PY(0.5) - R, 2 * R, 2 * R); }
  ates(lastDt);
}

function ates(dt) {
  if (geceA < 0.01) return;
  const q = iw / 460;
  for (const f of fires) {
    if (!azHareket) { f.nt -= dt; if (f.nt <= 0) { f.t = rnd(0.62, 1.12); f.nt = rnd(0.1, 0.3); } f.c += (f.t - f.c) * Math.min(1, dt * 12); } else f.c = 0.85;
    const x = PX(f.u), y = PY(f.v), R = iw * 0.2, k = f.c;
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = geceA * (0.55 + 0.4 * k) * (kisMi ? 0.8 : boyaliGece() ? 0.55 : 0.7); c.drawImage(fireG, x - R, y - R * 0.9, 2 * R, 2 * R * 0.9);
    c.globalAlpha = geceA * 0.5; { const r2 = iw * 0.07; c.drawImage(fireG, x - r2, y - r2 - 14 * q, 2 * r2, 2 * r2); }
    c.globalCompositeOperation = 'source-over';
    const w = 20 * q * (0.92 + 0.12 * k), h = 28 * q * (0.85 + 0.3 * k);
    c.globalAlpha = geceA; c.drawImage(fireS, x - w, y - h * 1.78 + 14 * q, 2 * w, 2 * h);
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'lighter';
}

function ciz(dt) {
  T += dt; lastDt = dt;
  if (geceA !== geceH) geceA = azHareket ? geceH : geceA < geceH ? Math.min(geceH, geceA + dt / 2) : Math.max(geceH, geceA - dt / 2);
  const gm = 1 - 0.85 * geceA, gd = 1 - geceA;
  c.clearRect(0, 0, W, H);
  // Güneş ışığı nefesi: ~10 sn döngü, küçük genlik
  const br = 0.5 + 0.5 * Math.sin(T * TAU / 10.5), br2 = 0.5 + 0.5 * Math.sin(T * TAU / 8.3 + 1.7);
  c.globalCompositeOperation = 'lighter';
  if (kisMi) return ciz_kis(dt, br, br2, gm);
  const a1 = azHareket ? 0.55 : 0.4 + 0.3 * br, a2 = azHareket ? 0.5 : 0.35 + 0.3 * br2;
  c.globalAlpha = a1 * 0.5 * gm; { const R = iw * 0.62; c.drawImage(glowA, PX(0.02) - R, PY(0.5) - R, 2 * R, 2 * R); }
  c.globalAlpha = a2 * 0.32 * gm; { const R = iw * 0.5; c.drawImage(glowB, PX(0.5) - R, PY(0.44) - R, 2 * R, 2 * R); }
  gokyuzu();
  if (azHareket) { c.globalAlpha = 1; for (const m of motes) { c.globalAlpha = 0.25 * (m.ff ? Math.max(gd, geceA * 0.6) : gd); const R = m.r * 4; c.drawImage(dotS, PX(m.u) - R, PY(m.v) - R, 2 * R, 2 * R); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; return; }
  // Işık zerreleri
  for (const m of motes) {
    const ff = m.ff ? Math.max(gd, geceA * (boyaliGece() ? 0.45 : 0.7)) : gd; if (ff < 0.02) continue;
    m.u += (m.vx + Math.sin(T * 0.23 + m.dx) * 0.0025) * dt; m.v += (m.vy + Math.cos(T * 0.19 + m.dy) * 0.0018) * dt;
    if (m.v < 0.26) { m.v = 0.76; m.u = rnd(0, 1); } else if (m.v > 0.78) m.v = 0.3;
    if (m.u < -0.05) m.u = 1.05; else if (m.u > 1.05) m.u = -0.05;
    const tw = 0.5 + 0.5 * Math.sin(T * m.sp + m.ph), R = m.r * 4;
    c.globalAlpha = ff * m.a * (0.12 + 0.34 * tw) * (m.v < 0.34 ? (m.v - 0.26) / 0.08 : 1);
    // heykellerin (sol/sağ) yüz-gövde bölgesinde zerre sönük kalsın
    const hk = Math.min(1, Math.max(Math.abs(m.u - 0.11), Math.abs(m.u - 0.885)) < 1 ? Math.min(Math.abs(m.u - 0.11), Math.abs(m.u - 0.885)) / 0.09 : 1) ;
    if (m.v > 0.55 && m.v < 0.72 && hk < 1) c.globalAlpha *= hk * hk;
    c.drawImage(dotS, PX(m.u) - R, PY(m.v) - R, 2 * R, 2 * R);
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  // Kuşlar
  if (!flock && geceH) nextBird = Math.max(nextBird, 3);
  if (!flock && !geceH) { nextBird -= dt; if (nextBird <= 0) birds(); }
  if (flock) {
    const f = flock; f.t += dt; const p = f.t / f.sure;
    if (p > 1.15) { flock = null; nextBird = rnd(15, 35); return; }
    c.lineWidth = Math.max(1, iw * 0.0028); c.lineCap = 'round'; c.strokeStyle = 'rgba(58,42,40,0.62)';
    for (const b of f.b) {
      const pp = (f.dir > 0 ? p * 1.1 - 0.05 + b.ox : 1 - (p * 1.1 - 0.05) - b.ox);
      if (pp < -0.05 || pp > 1.05) continue;
      const u = pp, v = f.y0 + b.oy + Math.sin(p * TAU * f.f + f.ph) * f.amp;
      const fl = Math.sin(T * b.ff + b.fph), edge = Math.min(1, (1.05 - pp) * 12, (pp + 0.05) * 12);
      c.globalAlpha = Math.max(0, edge) * gd; kus(PX(u), PY(v), f.sz * b.s * (iw / 290), fl * 0.8 + 0.1);
    }
    c.globalAlpha = 1;
  }
}

function ciz_kis(dt, br, br2, gm) {
  const a1 = azHareket ? 0.5 : 0.35 + 0.3 * br, a2 = azHareket ? 0.45 : 0.3 + 0.3 * br2;
  c.globalAlpha = a1 * 0.3 * gm; { const R = iw * 0.62; c.drawImage(glowC, PX(0.02) - R, PY(0.5) - R, 2 * R, 2 * R); }
  c.globalAlpha = a2 * 0.2 * gm; { const R = iw * 0.5; c.drawImage(glowD, PX(0.5) - R, PY(0.44) - R, 2 * R, 2 * R); }
  gokyuzu();
  c.globalCompositeOperation = 'source-over';
  const wind = Math.sin(T * 0.11) * 5 + Math.sin(T * 0.037 + 1) * 4 + 3;   // yavaş değişen hafif rüzgar (px/sn)
  for (const f of flakes) {
    if (!azHareket) {
      const par = 0.5 + f.k * 0.35;   // parallax: büyük = yakın = daha hızlı
      f.y += f.vy * dt; f.x += (wind * par + Math.cos(T * f.sf + f.ph) * f.sa * f.sf) * dt;
      if (f.y > H + 8) { Object.assign(f, yeniFlake(-8)); } else if (f.x > W + 12) f.x = -10; else if (f.x < -12) f.x = W + 10;
    }
    const R = f.r * 2, fade = f.y < 30 ? Math.max(0, (f.y + 8) / 38) : 1;
    c.globalAlpha = f.a * fade; c.drawImage(flakeS[f.k], f.x - R, f.y - R, 2 * R, 2 * R);
  }
  c.globalAlpha = 1;
}

function dongu(now) {
  raf = requestAnimationFrame(dongu);
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; acc += dt;
  if (acc < 1 / 30 - 0.002) return;
  const d = acc; acc = 0; ciz(d);
}
const gorunur = () => !menu.hidden && !document.hidden;
function saatBak() {
  const k = window.__lsSaat ? window.__lsSaat() : 'aksam';   // html.saat-* sınıfını da günceller
  if (k !== saat) { saat = k; geceH = k === 'gece' ? 1 : 0; if (azHareket) { geceA = geceH; if (hazir && gorunur()) ciz(0); } }
}
function guncelle() {
  saatBak();
  if (gorunur()) {
    const k = window.__lsMevsim ? window.__lsMevsim() : false;   // tarih değiştiyse menüye dönüşte yeniden karar ver
    if (k !== kisMi) { kisMi = k; hazir = false; flock = null; }
    if (!hazir || Math.abs(menu.clientWidth - W) > 1 || Math.abs(menu.clientHeight - H) > 1) { if (!kur()) return; }
    if (azHareket) { cancelAnimationFrame(raf); raf = 0; ciz(0); return; }
    if (!raf) { last = 0; acc = 1; raf = requestAnimationFrame(dongu); }
  } else if (raf) { cancelAnimationFrame(raf); raf = 0; }
}
nextBird = rnd(4, 9);
saat = window.__lsSaat ? window.__lsSaat() : 'aksam'; geceH = geceA = saat === 'gece' ? 1 : 0;
setInterval(() => { if (gorunur()) guncelle(); else saatBak(); }, 60000);
kisMi = window.__lsMevsim ? window.__lsMevsim() : false;
new MutationObserver(guncelle).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
document.addEventListener('visibilitychange', guncelle);
addEventListener('resize', () => { clearTimeout(guncelle.t); guncelle.t = setTimeout(() => { hazir = false; guncelle(); }, 150); });
// geliştirme kancası: gizli ve oyunu etkilemez
window.__menuCanli = { birds: (n) => { birds(n); }, loop: () => !!raf, saat: () => saat };
guncelle();
