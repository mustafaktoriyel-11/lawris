// Lex Stack - kilitli taşın mermer oyma pikselleri (v199). DOM'suz: hem ana iş parçacığında (yedek) hem işçide (js/mermer-is.js) çalışır.
// a: RGBA piksel dizisi (yerinde değiştirilir), V: tema ayarları (pieces.js VIP; yoksa null). pieces.js buildMarble'dan aynen taşındı.
export function oy(a, w, h, s, type, seed, V) {
  const VIP = V, N = w * h;
  const MRAMP = VIP ? VIP.ramp : [[0x84, 0x86, 0x84], [0xC4, 0xC8, 0xC6], [0xE6, 0xE9, 0xE8]];
  const mramp = (t, o, i) => { t = t < 0 ? 0 : t > 1 ? 1 : t; const k = t < 0.5 ? 0 : 1, f = t < 0.5 ? t * 2 : (t - 0.5) * 2, A = MRAMP[k], B = MRAMP[k + 1]; return A[i] + (B[i] - A[i]) * f; };
  const seeded = (n) => { let q = (n | 0) + 0x9E3779B9; return () => { q = (q + 0x6D2B79F5) | 0; let t = Math.imul(q ^ (q >>> 15), 1 | q); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const t = Math.max(1, s * 0.055), R = Math.ceil(t * 2) + 2;
  const op = (px, py) => px >= 0 && py >= 0 && px < w && py < h && a[(py * w + px) * 4 + 3] > 127;
  const dist = new Float32Array(N), lum = new Float32Array(N);
  const hist = new Uint32Array(256); let cnt = 0;
  // v198: saydam piksel sayısının toplam alan tablosu: penceresinde saydam piksel olmayan (kenardan uzak) pikselde tarama atlanır, sonuç aynı (d = R + 1)
  // komşular uzaklığa göre sıralı (dx, dy, uzaklık); eşit uzaklıkta hangisi önce gelirse gelsin d aynı
  const OFS = []; { const L0 = []; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const q = Math.sqrt(dx * dx + dy * dy); if (q < R + 1) L0.push([dx, dy, q]); } L0.sort((p, q) => p[2] - q[2]); for (const e of L0) OFS.push(e[0], e[1], e[2]); }
  const W1 = w + 1, sat = new Int32Array(W1 * (h + 1));
  for (let py = 0; py < h; py++) { let row = 0; for (let px = 0; px < w; px++) { row += a[(py * w + px) * 4 + 3] > 127 ? 0 : 1; sat[(py + 1) * W1 + px + 1] = sat[py * W1 + px + 1] + row; } }
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const i = py * w + px; if (a[i * 4 + 3] < 8) continue;
    let d = R + 1;
    const ic = px - R >= 0 && py - R >= 0 && px + R < w && py + R < h;
    if (ic && sat[(py + R + 1) * W1 + px + R + 1] - sat[(py - R) * W1 + px + R + 1] - sat[(py + R + 1) * W1 + px - R] + sat[(py - R) * W1 + px - R] === 0) d = R + 1;
    else for (let k = 0; k < OFS.length; k += 3) { if (!op(px + OFS[k], py + OFS[k + 1])) { d = OFS[k + 2]; break; } }   // yakından uzağa: ilk saydam = en kısa
    dist[i] = d;
    const L = 0.3 * a[i * 4] + 0.59 * a[i * 4 + 1] + 0.11 * a[i * 4 + 2]; lum[i] = L;
    if (d > t * 2 + 1) { hist[L | 0]++; cnt++; }
  }
  let base = 128, acc = 0; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= cnt / 2) { base = v; break; } }
  // oyma derinliği (0..1): taban tondan sapma (koyu ya da açık), hafif yumuşatılır
  const raw = new Float32Array(N), carve = new Float32Array(N);
  // v145: kalemde tüy parçanın neredeyse tamamını kaplıyor: oyma sığ tutulur (eskiden gövde diğer taşlardan koyu, tüy gri leke gibiydi)
  const derin = type === 'kalem' ? 0.62 : 1;
  // v146: VIP çinide (kobalt semboller ince çizgi) kalemin tüyü dolu gri-mavi leke gibi kalıyordu: tüy kenar çizgisi olarak oyulur (§ / kılıç gibi), içi çok hafif
  const cizgi = !!(VIP && VIP.oyma && VIP.oyma.kalemCizgi) && type === 'kalem';
  // v147: çinide LEX yazısı kalın ve dağınık çıkıyordu (koyu kobalt uç + kabartma gölgesi harfleri şişiriyordu): yazıda oyma ve kabartma hafif
  const lexH = !!(VIP && VIP.oyma && VIP.oyma.lexHafif) && type === 'kanun', KO = lexH ? 0.5 : 0.66, KE = lexH ? 0.25 : 0.75;
  const OY = (VIP && VIP.oyma) || {}, ALTIN = OY.altin !== false, KI = OY.kenarIsik || [0xF6, 0xF8, 0xF6];   // tema oyma ayarları
  const L = (x, y) => lum[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  for (let i = 0; i < N; i++) {
    if (a[i * 4 + 3] < 8) continue;
    if (dist[i] <= t * 1.6) { raw[i] = 0; continue; }
    if (cizgi) { const x = i % w, y = (i / w) | 0, kn = Math.abs(L(x + 1, y) - L(x - 1, y)) + Math.abs(L(x, y + 1) - L(x, y - 1)); raw[i] = Math.min(1, kn / 70 + Math.abs(lum[i] - base) / 90 * 0.18); }
    else raw[i] = Math.min(1, Math.abs(lum[i] - base) / 90) * derin;
  }
  // v145: kanunda (LEX) küçük yazı yumuşatmayla bulanıyordu: yumuşatma yok
  if (type === 'kanun') carve.set(raw);
  else for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    let sum = 0, wt = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const X = px + dx, Y = py + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const k = (dx || dy) ? 1 : 2; sum += raw[Y * w + X] * k; wt += k;
    }
    carve[py * w + px] = sum / wt;
  }
  const rnd = seeded(seed), ph1 = rnd() * 6, ph2 = rnd() * 6, f1 = 0.9 / s, f2 = 2.3 / s;
  const cg = (px, py) => carve[Math.max(0, Math.min(h - 1, py)) * w + Math.max(0, Math.min(w - 1, px))];
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const i = py * w + px, o = i * 4; if (a[o + 3] < 8) continue;
    const c0 = carve[i], e = cg(px - 1, py - 1) - cg(px + 1, py + 1);
    let T = 0.9 + 0.035 * Math.sin(px * f1 * 3 + py * f1 * 2 + ph1) + 0.025 * Math.sin(px * f2 - py * f2 * 1.3 + ph2);
    T -= KO * Math.min(1, c0 * 2.1) + KE * e;
    let r = mramp(T, 0, 0), g = mramp(T, 0, 1), b = mramp(T, 0, 2);
    const sr = a[o], sg = a[o + 1], sb = a[o + 2];
    // oluklarda çok ince altın; v145: kalemin tüyü de diğer sembollerdeki gibi sıcak (altın) oyma tonu alır
    if (ALTIN && ((c0 > 0.45 && sr > 150 && sr > sb * 1.5 && sg > sb * 1.2) || (type === 'kalem' && !cizgi && c0 > 0.28))) { const k = Math.min(0.35, Math.max(0, c0 - (type === 'kalem' ? 0.28 : 0.45)) * 0.9); r += (150 - r) * k; g += (118 - g) * k; b += (42 - b) * k; }
    const d = dist[i];
    if (d <= t) { if (VIP) { r = VIP.edge[0]; g = VIP.edge[1]; b = VIP.edge[2]; } else { r = 0x70; g = 0x74; b = 0x72; } }
    else if (d <= t + 1.2) { r = r * 0.55 + KI[0] * 0.45; g = g * 0.55 + KI[1] * 0.45; b = b * 0.55 + KI[2] * 0.45; }
    else if (d <= t + 2.4) { r *= 0.96; g *= 0.96; b *= 0.96; }
    a[o] = r; a[o + 1] = g; a[o + 2] = b;
  }
}
